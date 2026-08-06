import sys
import io
import os
import traceback
import base64
import json
import builtins as _builtins_module

# Force Agg backend for matplotlib before importing pyplot
try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
except ImportError:
    plt = None

# Pre-import the libraries that most submissions actually use, to warm up the
# process. Measured resident cost of this set is ~100 MB per worker.
try:
    import numpy as np
except ImportError:
    np = None

try:
    import qiskit
    from qiskit import QuantumCircuit
except ImportError:
    qiskit = None
    QuantumCircuit = None

from multiprocessing.connection import Client


class _LazyModule:
    """Stand-in for a module that is only imported once user code touches it.

    PennyLane and Cirq are offered as codegen targets, so the names have to be
    pre-bound in the execution namespace — but importing both costs ~190 MB per
    worker, and most submissions are Qiskit-only and never reference them. This
    proxy keeps the convenience binding while deferring that cost to first use.

    If the module is genuinely missing, the import error surfaces at first
    attribute access, where `add_runtime_hint` in routes/execute.py turns it
    into an install hint — better than the AttributeError a None binding gave.
    """

    def __init__(self, module_name):
        self._module_name = module_name
        self._module = None

    def _load(self):
        if self._module is None:
            import importlib
            self._module = importlib.import_module(self._module_name)
        return self._module

    def __getattr__(self, attr):
        return getattr(self._load(), attr)

    def __dir__(self):
        return dir(self._load())

    def __repr__(self):
        if self._module is None:
            return f"<module '{self._module_name}' (not yet loaded)>"
        return repr(self._module)


# Module-level singletons so a loaded module stays cached across executions.
qml = _LazyModule("pennylane")
cirq = _LazyModule("cirq")


# The actual sandbox boundary. execute.py's regex pre-filter is cosmetic —
# this is what stands between submitted code and the host. Two parts:
#   1. Only these package roots may be imported by user code. Filesystem,
#      process, and network access all live outside this list (os, sys,
#      subprocess, socket, shutil, ctypes, io, pathlib are deliberately
#      excluded — io/pathlib both reach real file descriptors and would
#      undo the missing `open`).
#   2. `__builtins__` handed to exec() is a filtered copy, not the live
#      module, so eval/exec/compile/open/__import__ are simply absent —
#      not blocked by name-matching, so `getattr(__builtins__, 'ex'+'ec')`
#      finds nothing regardless of how the name is spelled or obfuscated.
ALLOWED_IMPORT_ROOTS = frozenset({
    "qiskit", "qiskit_aer", "qiskit_ibm_runtime",
    "cirq", "pennylane", "pennylane_lightning",
    "stim", "numpy", "scipy", "sympy", "networkx", "matplotlib",
    "math", "cmath", "random", "statistics", "fractions", "decimal", "numbers",
    "itertools", "functools", "collections", "typing", "dataclasses", "enum",
    "abc", "operator", "array", "bisect", "heapq",
    "json", "re", "string", "textwrap", "pprint", "copy", "warnings", "datetime",
})

_BLOCKED_BUILTIN_NAMES = frozenset({
    "eval", "exec", "compile", "open", "input", "__import__",
    "breakpoint", "exit", "quit", "help", "copyright", "credits", "license",
})


def _guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".", 1)[0]
    if root not in ALLOWED_IMPORT_ROOTS:
        raise ImportError(
            f"Import of '{name}' is not permitted in the compiler sandbox."
        )
    return __import__(name, globals, locals, fromlist, level)


def _build_safe_builtins():
    safe = {
        name: value
        for name, value in vars(_builtins_module).items()
        if name not in _BLOCKED_BUILTIN_NAMES
    }
    safe["__import__"] = _guarded_import
    return safe

def save_plots(plot_dir):
    images = []
    if plt is None:
        return images
    
    try:
        figs = [plt.figure(n) for n in plt.get_fignums()]
        for i, fig in enumerate(figs):
            pf = os.path.join(plot_dir, f"_plot_{i}.png")
            fig.savefig(pf, dpi=120, bbox_inches="tight", facecolor="white", edgecolor="none")
            if os.path.isfile(pf):
                with open(pf, "rb") as img_f:
                    b64 = base64.b64encode(img_f.read()).decode("utf-8")
                    images.append(b64)
                try:
                    os.unlink(pf)
                except Exception:
                    pass
    except Exception as e:
        sys.stderr.write(f"Plot capture error: {str(e)}\n")
    finally:
        try:
            plt.close("all")
            matplotlib.rcdefaults()
            # Restore Agg backend since rcdefaults might reset it
            matplotlib.use("Agg")
        except Exception:
            pass
    return images

def execute_code(code, plot_dir):
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()
    orig_stdout = sys.stdout
    orig_stderr = sys.stderr
    
    sys.stdout = stdout_capture
    sys.stderr = stderr_capture
    
    # Establish a controlled namespace with pre-imported libraries for convenience.
    # NOTE: exec() is given a SINGLE namespace dict (used as both globals and
    # locals). Passing separate globals/locals dicts breaks ordinary scripts:
    # top-level defs/imports/assignments would go into the locals dict, but
    # functions and comprehensions resolve names via LOAD_GLOBAL (the globals
    # dict only), so a top-level helper called from inside another function or a
    # generator expression raises NameError. Using one dict mirrors module scope.
    safe_globals = {
        "__builtins__": _build_safe_builtins(),
        "np": np,
        "plt": plt,
        "qiskit": qiskit,
        "QuantumCircuit": QuantumCircuit,
        "qml": qml,
        "cirq": cirq,
    }

    success = True
    try:
        # We override plt.show inside the execution to be a no-op
        if plt is not None:
            plt.show = lambda *args, **kwargs: None

        exec(code, safe_globals)
    except Exception:
        sys.stderr.write(traceback.format_exc())
        success = False
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        
    captured_stdout = stdout_capture.getvalue()
    captured_stderr = stderr_capture.getvalue()
    
    # Capture any plots generated
    images = save_plots(plot_dir)
    
    return {
        "stdout": captured_stdout,
        "stderr": captured_stderr,
        "success": success,
        "images": images
    }

def main():
    if len(sys.argv) < 3:
        print("Usage: executor_worker.py <port> <authkey_b64>", file=sys.stderr)
        sys.exit(1)

    import base64
    port = int(sys.argv[1])
    authkey = base64.urlsafe_b64decode(sys.argv[2])

    try:
        conn = Client(('127.0.0.1', port), authkey=authkey)
    except Exception as e:
        print(f"Failed to connect to pool manager: {e}", file=sys.stderr)
        sys.exit(1)
        
    while True:
        try:
            msg = conn.recv()
            if msg == "ping":
                conn.send("pong")
                continue
            if msg == "close":
                break
                
            code = msg.get("code", "")
            plot_dir = msg.get("plot_dir", ".")
            
            result = execute_code(code, plot_dir)
            conn.send(result)
        except EOFError:
            break
        except Exception as e:
            try:
                conn.send({
                    "stdout": "",
                    "stderr": f"Worker internal error: {str(e)}",
                    "success": False,
                    "images": []
                })
            except Exception:
                break
            break

if __name__ == "__main__":
    main()
