"""
Code execution endpoint — dispatches user Python/Qiskit code to the persistent
worker pool. Plot capture and base64 encoding happen inside the worker.
"""

import tempfile
import os
import re
import glob
import time
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.auth import get_authenticated_user
from app.services.worker_pool import get_pool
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
TRUNCATION_MARKER = "\n\n... [OUTPUT TRUNCATED: exceeded 50KB limit]"


# Every run is metered. The surface is the browser's word, so it only picks
# which meter, never whether: a project's code track and an assessment's code
# question count against coursework-run (0016), whose daily allowance is far
# above what coursework uses; anything else, including a surface we do not
# know, counts against code-run. A client that lies about the surface gains at
# most the coursework allowance, then pays like everyone else.
COURSEWORK_SURFACES = {"project", "assessment"}


def meter_for(surface: str) -> str:
    return billing.COURSEWORK_RUN if surface in COURSEWORK_SURFACES else billing.CODE_RUN


class CodeRequest(BaseModel):
    code: str
    surface: str = "compiler"


class CodeResponse(BaseModel):
    stdout: str
    stderr: str
    success: bool
    images: list[str]
    duration_ms: int = 0


def check_safety(code: str) -> Optional[str]:
    for pattern in BLOCKED_PATTERNS:
        if re.search(pattern, code):
            return f"Blocked: code contains a restricted operation. Remove usage matching '{pattern}' and try again."
    return None


def truncate(text: str, limit: int = MAX_OUTPUT_SIZE) -> str:
    if len(text) > limit:
        return text[:limit] + TRUNCATION_MARKER
    return text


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

    code = req.code.strip()

    if not code:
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

    try:
        pool = get_pool()
        result = await pool.execute(code, plot_dir, timeout=TIMEOUT_SECONDS)
        duration_ms = int((time.perf_counter() - started_at) * 1000)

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
        )

    except TimeoutError as e:
        duration_ms = int((time.perf_counter() - started_at) * 1000)
        return CodeResponse(
            stdout="",
            stderr=str(e),
            success=False,
            images=[],
            duration_ms=duration_ms,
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
        await _concurrency_limiter.release(limit_key)
        # Clean up — safe deletion, skip symlinks
        try:
            for f in glob.glob(os.path.join(plot_dir, "*")):
                if not os.path.islink(f):
                    os.unlink(f)
            os.rmdir(plot_dir)
        except Exception:
            pass
