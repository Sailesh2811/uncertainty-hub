"""
Kernel-enforced resource limits for executor workers.

Why this exists: the sandbox in executor_worker.py controls *what* user code
can reach (import allowlist, filtered builtins) but nothing about *how much* it
can consume. `[0] * 10**9` imports nothing and calls nothing blocked — it just
allocates until the container dies, taking the API down with it. The 30s wall
timeout in routes/execute.py does not help, because that allocation finishes in
under a second.

These are rlimits, so they are enforced by the kernel against the worker
process. User code cannot lift them: `resource` is not in ALLOWED_IMPORT_ROOTS,
and even if it were, a process may only raise a soft limit as far as its hard
limit, which is lowered here too.

POSIX only. Windows has no `resource` module — the equivalent is a Job Object
via pywin32, which is a meaningful dependency for a platform we do not deploy
on. On Windows every limit is reported as skipped and the worker runs
unbounded; this matters for local development only (production is a Linux
container on Railway). Set EXECUTOR_LIMITS_REQUIRED=1 to make an unlimited
worker a startup failure instead.
"""

import os
import sys

# Defaults are deliberately generous. The point is to stop runaway allocation
# from killing the container, not to make legitimate lesson code fail: a 20-qubit
# complex128 statevector is ~16 MB, and the qiskit/numpy/matplotlib warm-up plus
# the lazily imported pennylane and cirq already cost a few hundred MB before
# user code runs at all.
DEFAULT_MEMORY_MB = 2048
DEFAULT_CPU_SECONDS = 60
DEFAULT_FSIZE_MB = 64


def _env_int(name, default):
    try:
        value = int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default
    return value if value > 0 else default


def limits_from_env():
    """Read the configured budget. Kept separate so tests can bypass env."""
    return {
        # Total address space for the worker process, not a per-run budget:
        # RLIMIT_AS is absolute, so the warm-up imports count against it.
        "memory_mb": _env_int("EXECUTOR_MEMORY_MB", DEFAULT_MEMORY_MB),
        # Backstop for the wall-clock timeout in routes/execute.py. That path
        # is the one that normally fires and gives the friendlier message; this
        # only matters if the manager process is wedged and never kills us.
        # Kept well above the 30s wall timeout so it stays the second line.
        "cpu_seconds": _env_int("EXECUTOR_CPU_SECONDS", DEFAULT_CPU_SECONDS),
        # Plot capture writes PNGs into a temp dir, so file writes cannot be
        # banned outright — only bounded, so they cannot fill the disk.
        "fsize_mb": _env_int("EXECUTOR_FSIZE_MB", DEFAULT_FSIZE_MB),
    }


def current_address_space_bytes():
    """
    Virtual memory already mapped by this process, or None if unavailable.

    Used only to sanity-check the configured cap before applying it. /proc is
    Linux-specific; on other POSIX systems this returns None and the caller
    skips the guard.
    """
    try:
        with open("/proc/self/statm", "r") as f:
            pages = int(f.read().split()[0])
        return pages * os.sysconf("SC_PAGE_SIZE")
    except (OSError, ValueError, IndexError, AttributeError):
        return None


def _set_limit(resource_module, which, soft, hard=None, report=None, name=""):
    """
    Lower one limit, clamped to the existing hard limit.

    A process that is not root cannot raise its hard limit, so asking for more
    than we already have would fail the whole call. Clamping instead means a
    restrictive host stays restrictive rather than turning into no limit at all.
    """
    if hard is None:
        hard = soft

    try:
        cur_soft, cur_hard = resource_module.getrlimit(which)
    except (ValueError, OSError) as exc:
        report[name] = f"unsupported: {exc}"
        return

    if cur_hard != resource_module.RLIM_INFINITY:
        soft = min(soft, cur_hard)
        hard = min(hard, cur_hard)

    try:
        resource_module.setrlimit(which, (soft, hard))
    except (ValueError, OSError) as exc:
        report[name] = f"failed: {exc}"
        return

    report[name] = soft


def apply_worker_limits(memory_mb=None, cpu_seconds=None, fsize_mb=None,
                        resource_module=None):
    """
    Apply rlimits to the calling process. Returns a report dict describing what
    was applied, so the caller can log it and tests can assert on it.

    Values are the effective soft limits that were set; anything not applied is
    a string explaining why. Never raises: a worker that cannot set limits is
    still a working worker, and the caller decides whether that is acceptable
    (see EXECUTOR_LIMITS_REQUIRED in executor_worker.py).
    """
    configured = limits_from_env()
    memory_mb = configured["memory_mb"] if memory_mb is None else memory_mb
    cpu_seconds = configured["cpu_seconds"] if cpu_seconds is None else cpu_seconds
    fsize_mb = configured["fsize_mb"] if fsize_mb is None else fsize_mb

    if resource_module is None:
        try:
            import resource as resource_module
        except ImportError:
            return {
                "platform": sys.platform,
                "applied": False,
                "reason": "no resource module (non-POSIX host)",
            }

    report = {"platform": sys.platform, "applied": True}

    memory_bytes = memory_mb * 1024 * 1024

    # Guard against a cap the process has already outgrown. RLIMIT_AS is an
    # absolute ceiling on address space, so if the warm-up imports already sit
    # above it the very next allocation fails and the worker is useless for
    # every submission, not just greedy ones. Skipping loudly beats shipping a
    # worker that rejects `print("hello")`.
    baseline = current_address_space_bytes()
    if baseline is not None and baseline >= memory_bytes * 0.8:
        report["memory_mb"] = (
            f"skipped: process already maps {baseline // (1024 * 1024)} MB, "
            f"which is within 80% of the {memory_mb} MB cap — raise "
            f"EXECUTOR_MEMORY_MB"
        )
    else:
        _set_limit(resource_module, resource_module.RLIMIT_AS, memory_bytes,
                   report=report, name="memory_mb")

    # Soft limit raises SIGXCPU, hard limit sends SIGKILL a second later. The
    # gap exists so the process has a chance to die on the signal's default
    # disposition before being killed outright.
    _set_limit(resource_module, resource_module.RLIMIT_CPU, cpu_seconds,
               hard=cpu_seconds + 1, report=report, name="cpu_seconds")

    _set_limit(resource_module, resource_module.RLIMIT_FSIZE,
               fsize_mb * 1024 * 1024, report=report, name="fsize_mb")

    # A core dump from an OOM-killed worker is hundreds of MB of disk we never
    # read. Disabled outright.
    _set_limit(resource_module, resource_module.RLIMIT_CORE, 0,
               report=report, name="core")

    # Deliberately no RLIMIT_NPROC: it counts processes per *user*, not per
    # process tree, and the API and every worker share one uid in the
    # container. A cap low enough to matter would stop the pool spawning its
    # own workers. Process creation is already blocked at the import
    # allowlist (no os, subprocess, or multiprocessing).

    return report


def thread_limit_env(base_env=None, threads=1):
    """
    Environment overrides that pin the numeric libraries to `threads` threads.

    Two reasons, both load-bearing. First, OpenBLAS and OpenMP reserve a large
    per-thread arena on start; on a many-core host that reservation alone can
    approach the RLIMIT_AS cap and make it unpredictable. Second, without this
    a single submission calling into BLAS saturates every core on the box —
    the concurrency limiter in rate_limit.py bounds how many *jobs* a user
    holds, not how much CPU each one takes.
    """
    env = dict(os.environ if base_env is None else base_env)
    env.update({
        "OMP_NUM_THREADS": str(threads),
        "OPENBLAS_NUM_THREADS": str(threads),
        "MKL_NUM_THREADS": str(threads),
        "NUMEXPR_NUM_THREADS": str(threads),
        "VECLIB_MAXIMUM_THREADS": str(threads),
        # Qiskit's Rust/C++ layers read this one.
        "RAYON_NUM_THREADS": str(threads),
    })
    return env
