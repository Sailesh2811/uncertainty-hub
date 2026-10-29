"""
Code execution endpoint — dispatches user Python/Qiskit code to the persistent
worker pool. Plot capture and base64 encoding happen inside the worker.
"""

import asyncio
import tempfile
import os
import re
import glob
import time
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from app.auth import get_authenticated_user
from app.services.worker_pool import get_pool, RunCancelled
from app.services import sandbox_policy
from app.services.rate_limit import RateLimiter, ConcurrencyLimiter
from app.services import billing
from starlette.concurrency import run_in_threadpool

router = APIRouter()

# This endpoint runs user-supplied Python on our hardware, so it is the most
# expensive thing the API exposes and the easiest to abuse. Two independent
# bounds, both keyed on the authenticated user id:
#   - a token bucket over time, so a script cannot grind the pool indefinitely;
#   - a concurrency cap, so one account cannot occupy every worker at once.
# Both are tunable at deploy time. See rate_limit.py on multi-replica caveats.
EXECUTE_RATE_LIMIT = int(os.environ.get("EXECUTE_RATE_LIMIT", "30"))
EXECUTE_RATE_WINDOW = float(os.environ.get("EXECUTE_RATE_WINDOW", "60"))
EXECUTE_MAX_CONCURRENT = int(os.environ.get("EXECUTE_MAX_CONCURRENT", "2"))

_rate_limiter = RateLimiter(capacity=EXECUTE_RATE_LIMIT, window_seconds=EXECUTE_RATE_WINDOW)
_concurrency_limiter = ConcurrencyLimiter(max_concurrent=EXECUTE_MAX_CONCURRENT)

# This is a fast, best-effort pre-filter only — it exists to reject obviously
# hostile submissions before they consume a worker slot, and to give a nicer
# "Blocked: ..." message than a raw traceback. It is NOT the security
# boundary: it's a regex over source text, so any of these are bypassable by
# construction (string concatenation, getattr, etc). The real boundary is the
# import allowlist + restricted builtins the worker execs code under — see
# _guarded_import and _build_safe_builtins in executor_worker.py. Because that
# boundary is authoritative, this list only needs the handful of patterns
# blunt enough to catch copy-pasted malicious snippets; it must not duplicate
# the worker's allowlist or it starts rejecting legitimate library code (a
# past version blocked bare `open(` and `signal.`, breaking valid lessons).
BLOCKED_PATTERNS = [
    r'\bos\.system\b',
    r'\bos\.popen\b',
    r'\bshutil\.',
    r'\bsubprocess\.',
]

MAX_OUTPUT_SIZE = 50_000
TIMEOUT_SECONDS = 30
TRUNCATION_MARKER = "\n\n... [OUTPUT TRUNCATED: exceeded 50KB limit, showing the start and the end]\n\n"

# Runs that can still be stopped, by the id the browser chose for them. One
# API process serves every request (see the Dockerfile on --workers 1), so an
# in-memory map is the whole registry. Each entry is owned by a uid: a cancel
# names a run, and only its owner may stop it.
_runs: dict[str, tuple[str, asyncio.Event]] = {}


# Every run is metered. The surface is the browser's word, so it only picks
# which meter, never whether: a project's code track and an assessment's code
# question count against coursework-run (0016), whose daily allowance is far
# above what coursework uses, and so does a lesson's code exercise (the QTM 05
# Programming labs, 2026-10-29); anything else, including a surface we do not
# know, counts against code-run. A client that lies about the surface gains at
# most the coursework allowance, then pays like everyone else.
COURSEWORK_SURFACES = {"project", "assessment", "lesson"}


def meter_for(surface: str) -> str:
    return billing.COURSEWORK_RUN if surface in COURSEWORK_SURFACES else billing.CODE_RUN


class CodeRequest(BaseModel):
    code: str
    surface: str = "compiler"
    # Optional: a run with an id can be stopped through /execute/cancel.
    run_id: Optional[str] = Field(default=None, max_length=64)


class CancelRequest(BaseModel):
    run_id: str = Field(max_length=64)


class CodeResponse(BaseModel):
    stdout: str
    stderr: str
    success: bool
    images: list[str]
    duration_ms: int = 0
    queued_ms: int = 0
    # show_counts() calls, in order: [{title, counts}].
    counts: list[dict] = []
    # OpenQASM 2 of the last small QuantumCircuit, for "Open in Sandbox".
    circuit_qasm: Optional[str] = None
    # True when stdout is what the run printed before it was stopped.
    partial: bool = False
    stopped: Optional[str] = None  # "timeout" | "cancelled"


def check_safety(code: str) -> Optional[str]:
    for pattern in BLOCKED_PATTERNS:
        if re.search(pattern, code):
            return f"Blocked: code contains a restricted operation. Remove usage matching '{pattern}' and try again."
    return None


def truncate(text: str, limit: int = MAX_OUTPUT_SIZE) -> str:
    # Keep the head and the tail: the end of a long run is usually the answer,
    # and the start is where it says what it was doing.
    if len(text) > limit:
        half = limit // 2
        return text[:half] + TRUNCATION_MARKER + text[-half:]
    return text


def read_partial_stdout(plot_dir: str) -> str:
    """What a run printed before it was stopped, mirrored by the worker."""
    path = os.path.join(plot_dir, sandbox_policy.PARTIAL_STDOUT_NAME)
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read(MAX_OUTPUT_SIZE)
    except OSError:
        return ""


def add_runtime_hint(stderr: str) -> str:
    if "ModuleNotFoundError" not in stderr:
        return stderr

    hints = {
        "cirq": "Cirq is not installed in the backend environment. Run: pip install -r backend/requirements.txt",
        "pennylane": "PennyLane is not installed in the backend environment. Run: pip install -r backend/requirements.txt",
        "qiskit": "Qiskit is not installed in the backend environment. Run: pip install -r backend/requirements.txt",
        "qiskit_aer": "Qiskit Aer is not installed in the backend environment. Run: pip install -r backend/requirements.txt",
    }

    for module, hint in hints.items():
        if f"No module named '{module}'" in stderr or f'No module named "{module}"' in stderr:
            return f"{stderr.rstrip()}\n\n{hint}"
    return stderr


@router.post("/execute", response_model=CodeResponse)
async def execute_code(request: Request, req: CodeRequest):
    # Authentication is the boundary, not the "Sign in to use the Compiler"
    # screen in the SPA — that only decides what the UI draws. Without this,
    # arbitrary Python execution is reachable by anyone who can send a POST.
    # Not awaited: token verification is a local signature check now, with no
    # I/O to block the loop on. This handler stays async because the pool and
    # the limiters below genuinely are.
    user = get_authenticated_user(request)
    limit_key = str(getattr(user, "id", None) or getattr(user, "email", "anonymous"))

    allowed, retry_after = await _rate_limiter.take(limit_key)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many executions. Wait a moment and try again.",
            headers={"Retry-After": str(max(1, int(retry_after) + 1))},
        )

    # Only trailing whitespace is trimmed: blank lines at the top are part of
    # the program, and removing them moved every traceback line number up.
    code = req.code.rstrip()

    if not code.strip():
        raise HTTPException(status_code=400, detail="No code provided")

    if len(code) > 100_000:
        raise HTTPException(status_code=400, detail="Code too large (max 100KB)")

    safety_error = check_safety(code)
    if safety_error:
        return CodeResponse(stdout="", stderr=safety_error, success=False, images=[], duration_ms=0)

    if not await _concurrency_limiter.acquire(limit_key):
        raise HTTPException(
            status_code=429,
            detail=f"You already have {EXECUTE_MAX_CONCURRENT} runs in flight. Wait for one to finish.",
            headers={"Retry-After": "5"},
        )

    try:
        await run_in_threadpool(billing.meter, user, meter_for(req.surface))
    except BaseException:
        await _concurrency_limiter.release(limit_key)
        raise

    plot_dir = tempfile.mkdtemp(prefix="qc_plot_")
    started_at = time.perf_counter()

    run_id = req.run_id
    cancel_event = None
    if run_id:
        cancel_event = asyncio.Event()
        _runs[run_id] = (limit_key, cancel_event)

    try:
        pool = get_pool()
        if cancel_event is not None:
            result = await pool.execute(code, plot_dir, timeout=TIMEOUT_SECONDS, cancel_event=cancel_event)
        else:
            result = await pool.execute(code, plot_dir, timeout=TIMEOUT_SECONDS)
        queued_ms = int(result.get("queued_ms", 0) or 0)
        # Run time excludes the wait for a free worker, which is reported on
        # its own: "2.4 s" that was 2 s of queueing blamed the program.
        duration_ms = max(0, int((time.perf_counter() - started_at) * 1000) - queued_ms)

        stdout = truncate(result.get("stdout", ""))
        stderr = truncate(add_runtime_hint(result.get("stderr", "")))
        success = result.get("success", False)
        images = result.get("images", [])

        return CodeResponse(
            stdout=stdout,
            stderr=stderr,
            success=success,
            images=images,
            duration_ms=duration_ms,
            queued_ms=queued_ms,
            counts=result.get("counts") or [],
            circuit_qasm=result.get("circuit_qasm"),
        )

    except TimeoutError:
        duration_ms = int((time.perf_counter() - started_at) * 1000)
        return CodeResponse(
            stdout=truncate(read_partial_stdout(plot_dir)),
            stderr=(
                f"The run was stopped after {TIMEOUT_SECONDS} seconds. "
                "Anything it printed before then is shown above."
            ),
            success=False,
            images=[],
            duration_ms=duration_ms,
            partial=True,
            stopped="timeout",
        )
    except RunCancelled:
        duration_ms = int((time.perf_counter() - started_at) * 1000)
        return CodeResponse(
            stdout=truncate(read_partial_stdout(plot_dir)),
            stderr="You stopped this run. Anything it printed before then is shown above.",
            success=False,
            images=[],
            duration_ms=duration_ms,
            partial=True,
            stopped="cancelled",
        )
    except Exception as e:
        return CodeResponse(
            stdout="",
            stderr=f"Execution error: {str(e)}",
            success=False,
            images=[],
            duration_ms=0,
        )
    finally:
        if run_id and _runs.get(run_id, (None,))[0] == limit_key:
            _runs.pop(run_id, None)
        await _concurrency_limiter.release(limit_key)
        # Clean up — safe deletion, skip symlinks
        try:
            for f in glob.glob(os.path.join(plot_dir, "*")):
                if not os.path.islink(f):
                    os.unlink(f)
            os.rmdir(plot_dir)
        except Exception:
            pass


@router.post("/execute/cancel")
async def cancel_execution(request: Request, req: CancelRequest):
    """Stop one of the caller's own runs. Stopping a run that already ended,
    or someone else's, is the same quiet no-op: the id reveals nothing."""
    user = get_authenticated_user(request)
    limit_key = str(getattr(user, "id", None) or getattr(user, "email", "anonymous"))
    entry = _runs.get(req.run_id)
    if entry and entry[0] == limit_key:
        entry[1].set()
        return {"stopped": True}
    return {"stopped": False}


@router.get("/execute/limits")
async def execution_limits():
    """What the sandbox allows, built from the constants that enforce it, so
    the Runtime panel cannot drift from the server the way hand copy did."""
    return {
        "timeout_seconds": TIMEOUT_SECONDS,
        "max_concurrent": EXECUTE_MAX_CONCURRENT,
        "rate_limit": EXECUTE_RATE_LIMIT,
        "rate_window_seconds": EXECUTE_RATE_WINDOW,
        "max_output_bytes": MAX_OUTPUT_SIZE,
        "max_code_bytes": 100_000,
        "allowed_imports": sorted(sandbox_policy.ALLOWED_IMPORT_ROOTS),
        "blocked_builtins": sorted(sandbox_policy.BLOCKED_BUILTIN_NAMES),
        "helpers": ["show_counts"],
    }
