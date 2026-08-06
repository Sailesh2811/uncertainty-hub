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
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.worker_pool import get_pool

router = APIRouter()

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
TRUNCATION_MARKER = "\n\n... [OUTPUT TRUNCATED — exceeded 50KB limit]"


class CodeRequest(BaseModel):
    code: str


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
async def execute_code(request: CodeRequest):
    code = request.code.strip()

    if not code:
        raise HTTPException(status_code=400, detail="No code provided")

    if len(code) > 100_000:
        raise HTTPException(status_code=400, detail="Code too large (max 100KB)")

    safety_error = check_safety(code)
    if safety_error:
        return CodeResponse(stdout="", stderr=safety_error, success=False, images=[], duration_ms=0)

    plot_dir = tempfile.mkdtemp(prefix="qc_plot_")

    try:
        started_at = time.perf_counter()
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
        # Clean up — safe deletion, skip symlinks
        try:
            for f in glob.glob(os.path.join(plot_dir, "*")):
                if not os.path.islink(f):
                    os.unlink(f)
            os.rmdir(plot_dir)
        except Exception:
            pass
