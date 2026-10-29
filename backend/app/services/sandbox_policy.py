"""What the compiler sandbox allows, in one import-light module.

The worker enforces these and the API reports them (/api/execute/limits), so
both read them from here. Kept free of heavy imports on purpose: the worker
module warms up numpy, matplotlib and qiskit at import, and the API process
must not pay ~100 MB just to print a list of names.
"""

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
    # QuTiP for open-system simulation (QTM 05 Programming, 2026-10-29).
    "qutip",
    "stim", "numpy", "scipy", "sympy", "networkx", "matplotlib",
    "math", "cmath", "random", "statistics", "fractions", "decimal", "numbers",
    "itertools", "functools", "collections", "typing", "dataclasses", "enum",
    "abc", "operator", "array", "bisect", "heapq",
    "json", "re", "string", "textwrap", "pprint", "copy", "warnings", "datetime",
    # time.sleep and perf_counter are harmless under the run timeout, and
    # timing a loop is one of the first things a learner reaches for.
    "time",
})

# `input` is in this list and is then put back as a stub that explains
# itself, because a bare NameError reads as a typo in the learner's program.
BLOCKED_BUILTIN_NAMES = frozenset({
    "eval", "exec", "compile", "open", "input", "__import__",
    "breakpoint", "exit", "quit", "help", "copyright", "credits", "license",
})

# Output is mirrored to this file in the run's plot directory as it is
# written, so a run the pool kills at the timeout still has something to show.
PARTIAL_STDOUT_NAME = "_stdout.txt"
PARTIAL_STDOUT_CAP = 50_000
