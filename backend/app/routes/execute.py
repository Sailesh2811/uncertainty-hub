"""
Code execution endpoint — runs user Python/Qiskit code in a sandboxed subprocess.
Supports matplotlib image capture via base64.
"""

import subprocess
import tempfile
import os
import re
import glob
import base64
import sys
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

BLOCKED_PATTERNS = [
    r'\bos\.system\b',
    r'\bos\.popen\b',
    r'\bos\.exec\b',
    r'\bos\.remove\b',
    r'\bos\.rmdir\b',
    r'\bos\.unlink\b',
    r'\bos\.rename\b',
    r'\bos\.makedirs\b',
    r'\bos\.mkdir\b',
    r'\bshutil\.',
    r'\bsubprocess\.',
    r'\b__import__\b',
    r'\bimportlib\.',
    r'\bgetattr\s*\(\s*__builtins__',
    r'\bcompile\s*\(',
    r'\beval\s*\(',
    r'\bexec\s*\(',
    r'\bopen\s*\(',
    r'\bpathlib\.Path\b.*\.write',
    r'\bpathlib\.Path\b.*\.unlink',
    r'\bpathlib\.Path\b.*\.rmdir',
    r'\bcodecs\.open\b',
    r'\bio\.open\b',
    r'\bsocket\.',
    r'\brequests\.',
    r'\burllib\.',
    r'\bhttp\.',
    r'\bctypes\.',
    r'\bsignal\.',
]

MAX_OUTPUT_SIZE = 50_000
TIMEOUT_SECONDS = 30
TRUNCATION_MARKER = "\n\n... [OUTPUT TRUNCATED — exceeded 50KB limit]"

PLOT_HOOK = '''
import matplotlib as _mpl
_mpl.use("Agg")
import matplotlib.pyplot as _plt
import atexit as _atexit
import os as _os

_PLOT_DIR = _os.environ.get("_PLOT_DIR", ".")

def _save_all_plots():
    figs = [_plt.figure(n) for n in _plt.get_fignums()]
    for i, fig in enumerate(figs):
        fig.savefig(_os.path.join(_PLOT_DIR, f"_plot_{i}.png"), dpi=120, bbox_inches="tight",
                    facecolor="white", edgecolor="none")
    _plt.close("all")

_atexit.register(_save_all_plots)
_plt.show = lambda *a, **kw: None
'''

# Only pass safe env vars to the subprocess
SAFE_ENV_KEYS = {'PATH', 'HOME', 'USERPROFILE', 'SYSTEMROOT', 'TEMP', 'TMP', 'COMSPEC'}


class CodeRequest(BaseModel):
    code: str


class CodeResponse(BaseModel):
    stdout: str
    stderr: str
    success: bool
    images: list[str]


def check_safety(code: str) -> Optional[str]:
    for pattern in BLOCKED_PATTERNS:
        if re.search(pattern, code):
            return f"Blocked: code contains a restricted operation. Remove usage matching '{pattern}' and try again."
    return None


def truncate(text: str, limit: int = MAX_OUTPUT_SIZE) -> str:
    if len(text) > limit:
        return text[:limit] + TRUNCATION_MARKER
    return text


@router.post("/execute", response_model=CodeResponse)
async def execute_code(request: CodeRequest):
    code = request.code.strip()

    if not code:
        raise HTTPException(status_code=400, detail="No code provided")

    if len(code) > 100_000:
        raise HTTPException(status_code=400, detail="Code too large (max 100KB)")

    safety_error = check_safety(code)
    if safety_error:
        return CodeResponse(stdout="", stderr=safety_error, success=False, images=[])

    plot_dir = tempfile.mkdtemp(prefix="qc_plot_")
    script_dir = tempfile.mkdtemp(prefix="qc_script_")
    temp_path = None

    try:
        full_code = PLOT_HOOK + "\n" + code

        with tempfile.NamedTemporaryFile(
            mode='w', suffix='.py', delete=False, dir=script_dir
        ) as f:
            f.write(full_code)
            temp_path = f.name

        python_path = sys.executable

        # Build a minimal safe environment
        env = {k: os.environ[k] for k in SAFE_ENV_KEYS if k in os.environ}
        env["_PLOT_DIR"] = plot_dir
        env["MPLBACKEND"] = "Agg"

        result = subprocess.run(
            [python_path, temp_path],
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
            cwd=script_dir,
            env=env,
        )

        stdout = truncate(result.stdout)
        stderr = truncate(result.stderr)

        # Collect generated plot images
        images = []
        plot_files = sorted(glob.glob(os.path.join(plot_dir, "_plot_*.png")))
        for pf in plot_files:
            if os.path.isfile(pf) and not os.path.islink(pf):
                with open(pf, "rb") as img_f:
                    b64 = base64.b64encode(img_f.read()).decode("utf-8")
                    images.append(b64)

        return CodeResponse(
            stdout=stdout,
            stderr=stderr,
            success=result.returncode == 0,
            images=images,
        )

    except subprocess.TimeoutExpired:
        return CodeResponse(
            stdout="",
            stderr=f"Execution timed out after {TIMEOUT_SECONDS} seconds.",
            success=False,
            images=[],
        )
    except Exception as e:
        return CodeResponse(
            stdout="",
            stderr=f"Execution error: {str(e)}",
            success=False,
            images=[],
        )
    finally:
        # Clean up — safe deletion, skip symlinks
        for d in [plot_dir, script_dir]:
            try:
                for f in glob.glob(os.path.join(d, "*")):
                    if not os.path.islink(f):
                        os.unlink(f)
                os.rmdir(d)
            except Exception:
                pass
