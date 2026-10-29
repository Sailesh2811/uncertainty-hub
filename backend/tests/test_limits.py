"""
Resource limits for executor workers.

Two layers here, for a reason. The unit tests drive apply_worker_limits() with
a fake `resource` module: that keeps the decision logic (clamping, the baseline
guard, degrading on an unsupported limit) testable on any host, including the
Windows dev machine where `resource` does not exist at all.

The integration tests actually ask the kernel to enforce a cap, which is the
only way to know the limit does anything. They run in a *subprocess* — applying
an rlimit is irreversible for the process that does it, so doing it inline
would cap the pytest runner itself for the rest of the session. They skip off
POSIX, so on Windows they are inert and CI (ubuntu) is what covers them.
"""

import os
import subprocess
import sys
import textwrap

import pytest

from app.services.limits import (
    DEFAULT_MEMORY_MB,
    apply_worker_limits,
    limits_from_env,
    thread_limit_env,
)

BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

posix_only = pytest.mark.skipif(
    sys.platform == "win32",
    reason="rlimits are POSIX-only; covered by CI on ubuntu",
)


class FakeResource:
    """Minimal stand-in for the `resource` module, recording what was set."""

    RLIM_INFINITY = -1
    RLIMIT_AS = 1
    RLIMIT_CPU = 2
    RLIMIT_FSIZE = 3
    RLIMIT_CORE = 4

    def __init__(self, existing=None, unsupported=(), fails=()):
        # Defaults to "no limit currently set", the usual container state.
        self.existing = existing or {}
        self.unsupported = set(unsupported)
        self.fails = set(fails)
        self.set_calls = {}

    def getrlimit(self, which):
        if which in self.unsupported:
            raise ValueError("unsupported resource")
        return self.existing.get(which, (self.RLIM_INFINITY, self.RLIM_INFINITY))

    def setrlimit(self, which, limits):
        if which in self.fails:
            raise OSError("not permitted")
        self.set_calls[which] = limits


@pytest.fixture(autouse=True)
def _neutral_baseline(monkeypatch):
    """Take the *host's* memory footprint out of the unit tests.

    apply_worker_limits() measures the calling process before it applies
    RLIMIT_AS, and skips the cap if the process is already close to it. That
    measurement is real even when the `resource` module is fake, so on Linux
    the pytest runner's own footprint (qiskit and numpy are imported long
    before this module) skipped a 512 MB cap and failed two tests that are
    about the fake module, not about this host. On Windows the probe returns
    None anyway, which is why it only ever failed in CI.

    The guard keeps its own test below; that one stubs a baseline of its own,
    and a later monkeypatch wins over this one.
    """
    monkeypatch.setattr("app.services.limits.current_address_space_bytes",
                        lambda: None)


# ── unit: what gets applied ─────────────────────────────────────────────────

def test_applies_every_limit_by_default():
    fake = FakeResource()
    report = apply_worker_limits(memory_mb=512, cpu_seconds=30, fsize_mb=8,
                                 resource_module=fake)

    assert report["applied"] is True
    assert fake.set_calls[fake.RLIMIT_AS][0] == 512 * 1024 * 1024
    assert fake.set_calls[fake.RLIMIT_FSIZE][0] == 8 * 1024 * 1024
    # Core dumps from an OOM-killed worker are disabled outright.
    assert fake.set_calls[fake.RLIMIT_CORE] == (0, 0)


def test_cpu_hard_limit_sits_above_the_soft_limit():
    """SIGXCPU on the soft limit, SIGKILL on the hard one a second later."""
    fake = FakeResource()
    apply_worker_limits(memory_mb=512, cpu_seconds=30, fsize_mb=8,
                        resource_module=fake)

    soft, hard = fake.set_calls[fake.RLIMIT_CPU]
    assert (soft, hard) == (30, 31)


def test_never_raises_an_existing_hard_limit():
    """
    A non-root process cannot raise its hard limit, so requesting more than the
    host already allows must clamp rather than fail — otherwise a restrictive
    host ends up with no limit at all instead of its own stricter one.
    """
    fake = FakeResource(existing={FakeResource.RLIMIT_AS: (-1, 256 * 1024 * 1024)})
    apply_worker_limits(memory_mb=4096, cpu_seconds=30, fsize_mb=8,
                        resource_module=fake)

    assert fake.set_calls[fake.RLIMIT_AS] == (256 * 1024 * 1024, 256 * 1024 * 1024)


def test_one_unsupported_limit_does_not_block_the_others():
    fake = FakeResource(unsupported={FakeResource.RLIMIT_AS})
    report = apply_worker_limits(memory_mb=512, cpu_seconds=30, fsize_mb=8,
                                 resource_module=fake)

    assert "unsupported" in report["memory_mb"]
    assert fake.RLIMIT_CPU in fake.set_calls
    assert fake.RLIMIT_FSIZE in fake.set_calls


def test_a_failing_setrlimit_is_reported_not_raised():
    fake = FakeResource(fails={FakeResource.RLIMIT_CPU})
    report = apply_worker_limits(memory_mb=512, cpu_seconds=30, fsize_mb=8,
                                 resource_module=fake)

    assert report["applied"] is True
    assert "failed" in report["cpu_seconds"]


def test_cap_below_current_usage_is_skipped_loudly(monkeypatch):
    """
    RLIMIT_AS is absolute, so a cap the warm-up imports have already exceeded
    would make the worker fail every submission, not just greedy ones. That
    must degrade to "no memory cap, said loudly" rather than a broken worker.
    """
    monkeypatch.setattr(
        "app.services.limits.current_address_space_bytes",
        lambda: 900 * 1024 * 1024,
    )
    fake = FakeResource()
    report = apply_worker_limits(memory_mb=1024, cpu_seconds=30, fsize_mb=8,
                                 resource_module=fake)

    assert "skipped" in report["memory_mb"]
    assert "EXECUTOR_MEMORY_MB" in report["memory_mb"]
    assert fake.RLIMIT_AS not in fake.set_calls
    # The other limits are unaffected by the memory guard.
    assert fake.RLIMIT_CPU in fake.set_calls


# ── unit: configuration ─────────────────────────────────────────────────────

def test_env_overrides_the_defaults(monkeypatch):
    monkeypatch.setenv("EXECUTOR_MEMORY_MB", "777")
    assert limits_from_env()["memory_mb"] == 777


@pytest.mark.parametrize("bad", ["", "abc", "0", "-5"])
def test_unparseable_or_nonpositive_env_falls_back_to_the_default(monkeypatch, bad):
    """A typo in a deploy variable must not silently disable the limit."""
    monkeypatch.setenv("EXECUTOR_MEMORY_MB", bad)
    assert limits_from_env()["memory_mb"] == DEFAULT_MEMORY_MB


def test_thread_env_pins_every_numeric_backend():
    env = thread_limit_env(base_env={"PATH": "/usr/bin"}, threads=1)

    assert env["PATH"] == "/usr/bin"  # inherited, not discarded
    for var in ["OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS",
                "NUMEXPR_NUM_THREADS", "RAYON_NUM_THREADS"]:
        assert env[var] == "1"


# ── integration: the kernel actually enforces it ────────────────────────────

def _run_limited(body, memory_mb=256):
    """Apply a real cap in a fresh interpreter, then run `body` under it."""
    script = textwrap.dedent(f"""
        import sys
        sys.path.insert(0, {BACKEND_ROOT!r})
        from app.services.limits import apply_worker_limits
        report = apply_worker_limits(memory_mb={memory_mb}, cpu_seconds=10, fsize_mb=1)
        assert report["applied"] is True, report
        assert isinstance(report["memory_mb"], int), report
    """) + textwrap.dedent(body)

    return subprocess.run(
        [sys.executable, "-c", script],
        capture_output=True, text=True, timeout=60,
    )


@posix_only
def test_allocation_above_the_cap_raises_memory_error():
    """The failure mode the whole change exists for: unbounded allocation."""
    result = _run_limited("""
        try:
            x = bytearray(512 * 1024 * 1024)
        except MemoryError:
            print("MEMORY_ERROR")
        else:
            print("ALLOCATED", len(x))
    """)

    assert "MEMORY_ERROR" in result.stdout, result.stderr


@posix_only
def test_ordinary_allocation_below_the_cap_still_works():
    """The cap must not break code that is merely doing its job."""
    result = _run_limited("""
        x = bytearray(8 * 1024 * 1024)
        print("OK", len(x))
    """)

    assert "OK" in result.stdout, result.stderr


@posix_only
def test_default_cap_fits_the_whole_scientific_stack():
    """
    The assumption the default is staked on, checked against a real kernel.

    RLIMIT_AS bounds *address space*, not resident memory, and OpenBLAS/OpenMP
    reserve large per-thread arenas on init — which is why a cap that sounds
    generous can still refuse to import numpy on a many-core host. This
    reproduces the worker's real sequence: warm-up imports, then the cap, then
    the lazily imported pennylane and cirq that have to fit inside it. It also
    prints the headroom, so if this ever starts failing the log says how far
    over the default landed.
    """
    script = textwrap.dedent(f"""
        import sys
        sys.path.insert(0, {BACKEND_ROOT!r})

        # Warm-up imports happen before the cap, exactly as in executor_worker.
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        import numpy as np
        import qiskit

        from app.services.limits import (
            apply_worker_limits, current_address_space_bytes, DEFAULT_MEMORY_MB,
        )
        report = apply_worker_limits()
        assert isinstance(report["memory_mb"], int), report

        # The lazy imports must fit inside the cap, since they load on first use.
        import pennylane
        import cirq
        import qutip

        # And real work must still be possible afterwards.
        qc = qiskit.QuantumCircuit(10)
        qc.h(range(10))
        from qiskit.quantum_info import Statevector
        Statevector.from_instruction(qc)

        used = current_address_space_bytes() // (1024 * 1024)
        print(f"ADDRESS_SPACE_MB={{used}} CAP_MB={{DEFAULT_MEMORY_MB}}")
        print("STACK_OK")
    """)

    result = subprocess.run(
        [sys.executable, "-c", script],
        capture_output=True, text=True, timeout=300,
        env=thread_limit_env(threads=1),
    )

    assert "STACK_OK" in result.stdout, (
        f"The default EXECUTOR_MEMORY_MB={DEFAULT_MEMORY_MB} cap is too tight "
        f"for the installed stack.\nstdout: {result.stdout}\nstderr: {result.stderr}"
    )
    print(result.stdout.strip())


@posix_only
def test_user_code_cannot_lift_the_limit():
    """
    `resource` is not in ALLOWED_IMPORT_ROOTS so user code cannot reach it at
    all, but the limit must hold even if that allowlist were bypassed: a
    process may only raise a soft limit as far as its hard limit, and both are
    lowered together.
    """
    result = _run_limited("""
        import resource
        try:
            resource.setrlimit(resource.RLIMIT_AS, (4 * 1024**3, 4 * 1024**3))
            print("RAISED")
        except (ValueError, OSError):
            print("DENIED")
    """)

    assert "DENIED" in result.stdout, result.stderr
