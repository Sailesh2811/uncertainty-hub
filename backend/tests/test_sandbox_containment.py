"""The layers that bound a program which gets past the Python sandbox.

The import allowlist is not a boundary: the first test proves an ordinary
program reaches `os` without importing it. Everything after it checks the
layers that make that worth nothing (app/services/worker_seccomp.py).
"""

import asyncio
import json
import pickle
import sys
import tempfile

import pytest

from app.services import executor_worker as worker
from app.services import worker_pool, worker_seccomp

ESCAPE = (
    "o = [c for c in ().__class__.__base__.__subclasses__()"
    " if c.__name__ == '_wrap_close'][0].__init__.__globals__\n"
)


def test_the_python_jail_alone_does_not_hold():
    # Documents why the layers below exist. If this ever fails, the jail got
    # stronger; the layers are still needed.
    result = worker.execute_code(ESCAPE + "print('system' in o)", tempfile.mkdtemp())
    assert result["stdout"].strip() == "True"


def test_worker_env_is_an_allowlist_not_a_copy():
    base = {
        "PATH": "/usr/bin",
        "SUPABASE_SERVICE_KEY": "service",
        "RAZORPAY_KEY_SECRET": "razor",
        "ANTHROPIC_API_KEY": "claude",
        "LAB_COOKIE_SECRET": "lab",
        "EXECUTOR_MEMORY_MB": "1024",
    }
    env = worker_pool.worker_env(threads=1, base_env=base)
    for secret in ("SUPABASE_SERVICE_KEY", "RAZORPAY_KEY_SECRET", "ANTHROPIC_API_KEY", "LAB_COOKIE_SECRET"):
        assert secret not in env
    assert env["PATH"] == "/usr/bin"
    assert env["EXECUTOR_MEMORY_MB"] == "1024"
    assert env["OMP_NUM_THREADS"] == "1"
    assert env["PYTHONNOUSERSITE"] == "1"
    # Nothing named like a credential slips in through a new allowlist entry.
    assert not [k for k in env if any(w in k for w in ("KEY", "SECRET", "TOKEN", "PASSWORD", "DSN"))]


class _Pipe:
    def __init__(self, data):
        self.data = data

    def recv_bytes(self, maxlength=None):
        return self.data


class _Boom:
    def __reduce__(self):
        return (pytest.fail, ("the pool unpickled bytes from a worker",))


def test_pool_reads_json_and_never_unpickles():
    assert worker_pool._recv_result(_Pipe(json.dumps({"stdout": "ok"}).encode())) == {"stdout": "ok"}
    with pytest.raises(ValueError):
        worker_pool._recv_result(_Pipe(pickle.dumps(_Boom())))


class _FakeSeccomp:
    ALLOW, EQ, NE, MASKED_EQ = "allow", "eq", "ne", "masked_eq"

    def __init__(self):
        self.rules, self.loaded = [], False

    def ERRNO(self, n):
        return ("errno", n)

    def Arg(self, *a):
        return a

    def SyscallFilter(self, defaction):
        fake = self

        class F:
            def add_rule(self, action, name, *args):
                fake.rules.append((action, name, args))

            def load(self):
                fake.loaded = True

        return F()


def test_filter_denies_escape_routes(monkeypatch):
    monkeypatch.setattr(sys, "platform", "linux")
    monkeypatch.delenv("EXECUTOR_SECCOMP", raising=False)
    fake = _FakeSeccomp()
    report = worker_seccomp.install_worker_filter(seccomp_module=fake)
    assert report["applied"] and fake.loaded
    names = {name for _, name, _ in fake.rules}
    for must in ("execve", "fork", "vfork", "ptrace", "process_vm_readv", "clone", "clone3", "socket", "kill", "tgkill"):
        assert must in names, must


def test_filter_can_only_be_turned_off_on_purpose(monkeypatch):
    monkeypatch.setattr(sys, "platform", "linux")
    monkeypatch.setenv("EXECUTOR_SECCOMP", "0")
    assert worker_seccomp.seccomp_mode() == "off"
    monkeypatch.setenv("EXECUTOR_SECCOMP", "false")
    assert worker_seccomp.seccomp_mode() == "required"


# The real thing: a spawned worker behind the real filter. Linux only, which
# is what CI and production run.
linux_only = pytest.mark.skipif(not sys.platform.startswith("linux"), reason="seccomp is Linux only")


def test_api_process_makes_itself_not_dumpable():
    # The worker's parent in production is the API, which holds every secret
    # in its environ. app/main.py closes it to peers at import.
    import importlib.util
    from pathlib import Path
    main = Path(importlib.util.find_spec("app.main").origin)
    assert "\nset_not_dumpable()\n" in main.read_text(encoding="utf-8")


def _run_in_worker(monkeypatch, code):
    monkeypatch.setenv("CANARY_SECRET", "do-not-leak")
    # Stand in for app/main.py, which does this in the real parent.
    worker_seccomp.set_not_dumpable()

    async def go():
        w = worker_pool.WorkerProcess()
        await w.start()
        try:
            return await w.execute(code, tempfile.mkdtemp(), timeout=60)
        finally:
            await w.kill()

    return asyncio.run(go())


@linux_only
def test_escaped_program_finds_no_secret_and_no_way_out(monkeypatch):
    code = ESCAPE + (
        "import json\n"
        "out = {'env': o['environ'].get('CANARY_SECRET')}\n"
        "def tryit(name, fn):\n"
        "    try:\n"
        "        fn(); out[name] = 'allowed'\n"
        "    except BaseException as e:\n"
        "        out[name] = type(e).__name__\n"
        "out['system'] = o['system']('true')\n"
        "tryit('fork', lambda: o['fork']())\n"
        "tryit('exec', lambda: o['execv']('/bin/true', ['/bin/true']))\n"
        "tryit('kill_parent', lambda: o['kill'](o['getppid'](), 0))\n"
        "tryit('parent_environ', lambda: o['open']('/proc/%d/environ' % o['getppid'](), o['O_RDONLY']))\n"
        "print(json.dumps(out))\n"
    )
    result = _run_in_worker(monkeypatch, code)
    assert result["success"], result["stderr"]
    out = json.loads(result["stdout"].strip().splitlines()[-1])
    assert out["env"] is None
    assert out["system"] != 0, out  # the shell never started
    for route in ("fork", "exec", "kill_parent", "parent_environ"):
        assert out[route] != "allowed", (route, out)


@linux_only
def test_escaped_program_cannot_open_a_network_socket(monkeypatch):
    code = ESCAPE + (
        "socket = o['sys'].modules['importlib'].import_module('socket')\n"
        "try:\n"
        "    socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n"
        "    print('allowed')\n"
        "except PermissionError:\n"
        "    print('denied')\n"
    )
    result = _run_in_worker(monkeypatch, code)
    assert result["stdout"].strip().splitlines()[-1] == "denied", result


@linux_only
def test_filtered_worker_still_runs_real_lesson_code(monkeypatch):
    code = (
        "from qiskit import QuantumCircuit\n"
        "from qiskit.quantum_info import Statevector\n"
        "import numpy as np\n"
        "qc = QuantumCircuit(2); qc.h(0); qc.cx(0, 1)\n"
        "p = Statevector(qc).probabilities_dict()\n"
        "print(round(p['00'], 3), round(p['11'], 3), np.linalg.eigvalsh(np.eye(3)).sum())\n"
        "import matplotlib.pyplot as plt\n"
        "plt.plot([0, 1]); _ = plt.title('ok')\n"
    )
    result = _run_in_worker(monkeypatch, code)
    assert result["success"], result["stderr"]
    assert result["stdout"].strip() == "0.5 0.5 3.0"
    assert len(result["images"]) == 1
