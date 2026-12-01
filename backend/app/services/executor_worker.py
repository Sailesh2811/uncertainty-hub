import sys
import io
import os
import ast
import random
import traceback
import base64
import json
import builtins as _builtins_module

# This script is spawned as a standalone process (see worker_pool.py), so it is
# not imported as part of the `app` package and cannot rely on that package
# being importable. Add the backend root to sys.path before importing from it.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.services.limits import apply_worker_limits
from app.services.worker_seccomp import install_worker_filter, seccomp_mode, set_not_dumpable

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


# The import allowlist and blocked builtins are the sandbox boundary; they
# live in sandbox_policy.py so the API can report them without importing
# this module's warm-up libraries.
from app.services.sandbox_policy import (  # noqa: E402
    ALLOWED_IMPORT_ROOTS,
    BLOCKED_BUILTIN_NAMES as _BLOCKED_BUILTIN_NAMES,
    PARTIAL_STDOUT_NAME,
    PARTIAL_STDOUT_CAP,
)


def _guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".", 1)[0]
    if root not in ALLOWED_IMPORT_ROOTS:
        raise ImportError(
            f"Import of '{name}' is not permitted in the compiler sandbox, because "
            "it reaches files, processes or the network. The Runtime panel lists "
            "the packages you can import."
        )
    return __import__(name, globals, locals, fromlist, level)


def _no_input(*_args, **_kwargs):
    # A bare NameError for input() reads as a typo in the learner's program.
    raise RuntimeError(
        "input() is not available: the sandbox has no keyboard. Set the value in code."
    )


def _build_safe_builtins():
    safe = {
        name: value
        for name, value in vars(_builtins_module).items()
        if name not in _BLOCKED_BUILTIN_NAMES
    }
    safe["__import__"] = _guarded_import
    safe["input"] = _no_input
    return safe


# Output is mirrored to a file in the run's plot directory as it is written,
# so a run the pool kills at the timeout still has something to show: the
# route reads the file back when the worker never answered. Capped like the
# response itself, so a print loop cannot fill the disk.


class _TeeIO(io.StringIO):
    def __init__(self, path):
        super().__init__()
        self._written = 0
        try:
            self._file = _builtins_module.open(path, "w", encoding="utf-8")
        except Exception:
            self._file = None

    def write(self, text):
        n = super().write(text)
        if self._file is not None and self._written < PARTIAL_STDOUT_CAP:
            chunk = text[: PARTIAL_STDOUT_CAP - self._written]
            try:
                self._file.write(chunk)
                self._file.flush()
                self._written += len(chunk)
            except Exception:
                pass
        return n

    def close_mirror(self):
        if self._file is not None:
            try:
                self._file.close()
            except Exception:
                pass
            self._file = None


# show_counts(): the structured channel for a measurement histogram. Text
# output cannot be drawn as a chart, and counts are the most common result a
# Qiskit program produces.
MAX_COUNT_SETS = 8
MAX_COUNT_KEYS = 4096


def _make_show_counts(sink):
    def show_counts(counts, title=None):
        if len(sink) >= MAX_COUNT_SETS:
            return None
        try:
            items = list(dict(counts).items())
        except Exception:
            raise TypeError(
                "show_counts() takes a dict of outcome to count, such as result.get_counts()."
            )
        clean = {}
        for key, value in items[:MAX_COUNT_KEYS]:
            try:
                number = float(value)
            except Exception:
                continue
            clean[str(key)] = int(number) if number.is_integer() else number
        sink.append({"title": None if title is None else str(title)[:120], "counts": clean})
        return None
    return show_counts


def _compile_user_code(code):
    """Compile the program, splitting off a trailing bare expression.

    A program that ends in `qc.draw()` or `counts` shows nothing as a script,
    which surprises anyone coming from a notebook. When the last statement is
    an expression it is compiled separately so its value can be shown.
    Everything compiles under "<string>", the filename the editor keys on.
    """
    tree = ast.parse(code, filename="<string>", mode="exec")
    tail = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = tree.body.pop()
        tail = compile(ast.Expression(last.value), "<string>", "eval")
    body = compile(tree, "<string>", "exec")
    return body, tail


def _format_user_traceback(exc):
    """The traceback without this worker's own frames.

    The first frame is always the exec() call in this file, and the import
    guard adds one in the middle of any failed import. Neither is the
    learner's code, and a line number from either is one the editor would
    happily jump to in their program. Chained exceptions are filtered too.
    """
    te = traceback.TracebackException.from_exception(exc)
    seen = set()
    node = te
    stack = [te]
    while stack:
        node = stack.pop()
        if id(node) in seen:
            continue
        seen.add(id(node))
        node.stack = traceback.StackSummary.from_list(
            [f for f in node.stack if f.filename != __file__]
        )
        for nxt in (node.__cause__, node.__context__):
            if nxt is not None:
                stack.append(nxt)
    return "".join(te.format())


def _last_circuit_qasm(namespace):
    """OpenQASM 2 of the last QuantumCircuit the program bound, if small.

    This is what lets the Compiler offer "Open in Sandbox". Best effort: a
    circuit the exporter cannot express simply has no hand-off.
    """
    if QuantumCircuit is None:
        return None
    found = None
    for value in list(namespace.values()):
        if isinstance(value, QuantumCircuit):
            found = value
    if found is None or not 1 <= found.num_qubits <= 12:
        return None
    try:
        from qiskit import qasm2
        return qasm2.dumps(found)
    except Exception:
        return None

def save_plots(plot_dir, extra_figs=()):
    images = []
    if plt is None:
        return images
    
    try:
        figs = [plt.figure(n) for n in plt.get_fignums()]
        # A Figure built without pyplot (returned as the last expression) is
        # not in get_fignums, so it is added here or it would be lost.
        figs += [f for f in extra_figs if f not in figs]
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
    stdout_capture = _TeeIO(os.path.join(plot_dir, PARTIAL_STDOUT_NAME))
    stderr_capture = io.StringIO()
    counts_sink = []
    extra_figs = []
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
        "show_counts": _make_show_counts(counts_sink),
    }

    # A worker serves many runs, so seed from fresh entropy each time: two runs
    # of the same program should differ only as much as randomness says.
    random.seed()
    if np is not None:
        try:
            np.random.seed()
        except Exception:
            pass

    success = True
    # Set when the process is no longer trustworthy for a further run and the
    # pool should replace it rather than return it to the queue.
    recycle = False
    try:
        # We override plt.show inside the execution to be a no-op
        if plt is not None:
            plt.show = lambda *args, **kwargs: None

        body, tail = _compile_user_code(code)
        exec(body, safe_globals)
        if tail is not None:
            # The learner's own final expression, evaluated in the same
            # restricted namespace as the exec() above: no more trust than the
            # program already had, and the sandbox boundary is unchanged.
            value = eval(tail, safe_globals)
            # A Figure is already captured as a plot; printing its repr as well
            # would add a line of noise under every chart.
            is_figure = plt is not None and isinstance(value, matplotlib.figure.Figure)
            if is_figure:
                extra_figs.append(value)
            if value is not None and not is_figure:
                print(repr(value))
    except MemoryError:
        # The RLIMIT_AS cap was hit. Two things are different from an ordinary
        # exception. First, formatting a traceback allocates, and we are at the
        # ceiling — so write the fixed explanation before attempting one, and
        # treat the traceback itself as best-effort. Second, the failed
        # allocation may have left a C extension (numpy, qiskit) half-way
        # through its own bookkeeping, so this worker is retired rather than
        # reused.
        success = False
        recycle = True
        sys.stderr.write(
            "MemoryError: this run exceeded the sandbox memory limit and was "
            "stopped.\n\nThe usual cause is a statevector too large to hold: "
            "simulating n qubits needs 2^n complex amplitudes, which is about "
            "16 MB at 20 qubits and 16 GB at 30. Try fewer qubits, or a "
            "sampling-based backend instead of a full statevector.\n"
        )
        try:
            sys.stderr.write(traceback.format_exc())
        except MemoryError:
            pass
    except SyntaxError as e:
        # Raised by ast.parse, before any of the learner's frames exist.
        sys.stderr.write("".join(traceback.format_exception_only(type(e), e)))
        success = False
    except Exception as e:
        sys.stderr.write(_format_user_traceback(e))
        success = False
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        stdout_capture.close_mirror()

    captured_stdout = stdout_capture.getvalue()
    captured_stderr = stderr_capture.getvalue()

    # Capture any plots generated
    images = save_plots(plot_dir, extra_figs)

    return {
        "stdout": captured_stdout,
        "stderr": captured_stderr,
        "success": success,
        "images": images,
        "recycle": recycle,
        "counts": counts_sink,
        "circuit_qasm": _last_circuit_qasm(safe_globals),
    }

def _send(conn, payload):
    # JSON, never pickle: the pool must not unpickle bytes from a process
    # that runs untrusted code (see worker_seccomp.py, layer 4).
    conn.send_bytes(json.dumps(payload, default=str).encode("utf-8"))


def main():
    if len(sys.argv) < 2:
        print("Usage: executor_worker.py <port>  (IPC key on stdin)", file=sys.stderr)
        sys.exit(1)

    port = int(sys.argv[1])
    # The IPC key arrives on stdin, not argv: /proc/<pid>/cmdline is readable
    # by every process, so a key there is a key any peer worker can read.
    authkey = base64.urlsafe_b64decode(sys.stdin.buffer.readline().strip())

    # Applied here rather than at module scope so the warm-up imports above are
    # already resolved: RLIMIT_AS is an absolute ceiling on address space, and
    # a cap set before `import qiskit` would be spent on the import itself.
    # Everything after this point (including the lazy pennylane/cirq loads)
    # runs inside the budget.
    report = apply_worker_limits()
    print(f"[worker] resource limits: {report}", file=sys.stderr, flush=True)

    if not report.get("applied") and os.environ.get("EXECUTOR_LIMITS_REQUIRED") == "1":
        print(
            "[worker] EXECUTOR_LIMITS_REQUIRED=1 but resource limits could not "
            f"be applied ({report.get('reason')}). Refusing to run unbounded.",
            file=sys.stderr, flush=True,
        )
        sys.exit(1)

    try:
        conn = Client(('127.0.0.1', port), authkey=authkey)
    except Exception as e:
        print(f"Failed to connect to pool manager: {e}", file=sys.stderr)
        sys.exit(1)

    # The connection is open, so the filter can now forbid new sockets.
    set_not_dumpable()
    containment = install_worker_filter()
    print(f"[worker] seccomp: {containment}", file=sys.stderr, flush=True)
    if (not containment.get("applied") and sys.platform.startswith("linux")
            and seccomp_mode() == "required"):
        print(
            "[worker] seccomp filter could not be installed; refusing to run "
            "untrusted code without it. Set EXECUTOR_SECCOMP=0 to override.",
            file=sys.stderr, flush=True,
        )
        sys.exit(1)

    while True:
        try:
            msg = json.loads(conn.recv_bytes().decode("utf-8"))
            if msg == "ping":
                _send(conn, "pong")
                continue
            if msg == "close":
                break

            code = msg.get("code", "")
            plot_dir = msg.get("plot_dir", ".")

            result = execute_code(code, plot_dir)
            _send(conn, result)
        except EOFError:
            break
        except Exception as e:
            try:
                _send(conn, {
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
