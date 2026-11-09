"""
Kernel-level containment for the compiler worker.

Why this exists: the import allowlist and filtered builtins in
sandbox_policy.py are a Python-level jail, and a Python-level jail does not
hold. Three one-liners reach `os` from an ordinary program:
`().__class__.__base__.__subclasses__()` finds `os._wrap_close`, and
`matplotlib.os` and `warnings.sys.modules['os']` are reachable through
modules the allowlist permits. So the allowlist is a convenience that gives
learners a clear message. The layers below are what bound a program that
gets past it:

  1. The worker's environment carries no secret (worker_env in worker_pool.py).
  2. The worker and the API are not dumpable, so /proc/<pid>/environ and
     /proc/<pid>/mem of another process are closed to it (prctl here and in
     app/main.py).
  3. This seccomp filter: no new programs, no new processes, no sockets, no
     ptrace or cross-process memory, no signals to any process but itself,
     and no namespace or kernel-module calls. Installed after the worker's
     own connection to the pool is open, so that one socket keeps working.
  4. The pool reads results as JSON, never pickle, so bytes written to the
     worker's socket cannot run code in the API (worker_pool.py).
  5. /app is owned by root and the user site directory is off (Dockerfile),
     so a program cannot plant code the API would load on its next start.

What it does not do: a program that escapes can still read files the
runtime user can read (the app source, which is public, and other runs'
temporary plot directories) and burn its CPU and memory budget, which
limits.py bounds. A kernel exploit is out of scope for any filter. Full
isolation needs a separate VM-isolated executor (see backend/README.md).

Linux only. Elsewhere it reports itself skipped; production refuses to run
unfiltered unless EXECUTOR_SECCOMP=0 is set on purpose.
"""

import ctypes
import errno
import os
import sys

PR_SET_DUMPABLE = 4
CLONE_THREAD = 0x00010000
AF_UNIX = 1

# Denied outright. Each is a way out of the process (exec, fork, namespaces),
# into another one (ptrace, process_vm_*), or into the kernel's attack surface
# that no numerical program needs.
DENIED_SYSCALLS = (
    "execve", "execveat", "fork", "vfork",
    "ptrace", "process_vm_readv", "process_vm_writev",
    "kcmp", "pidfd_open", "pidfd_getfd", "pidfd_send_signal",
    "mount", "umount2", "pivot_root", "chroot", "unshare", "setns",
    "move_mount", "open_tree", "fsopen", "fsmount", "fspick",
    "bpf", "perf_event_open", "userfaultfd",
    "io_uring_setup", "io_uring_enter", "io_uring_register",
    "keyctl", "add_key", "request_key",
    "init_module", "finit_module", "delete_module",
    "kexec_load", "kexec_file_load", "reboot", "swapon", "swapoff",
    "personality", "acct", "quotactl", "syslog",
    "socketpair", "tkill",
)


def set_not_dumpable():
    """Close /proc/<pid>/environ and /proc/<pid>/mem of this process to its peers.

    Another process running as the same user can otherwise read both. Returns
    True when applied, False on a platform without prctl.
    """
    if not sys.platform.startswith("linux"):
        return False
    try:
        libc = ctypes.CDLL(None, use_errno=True)
        return libc.prctl(PR_SET_DUMPABLE, 0, 0, 0, 0) == 0
    except (OSError, AttributeError):
        return False


def seccomp_mode():
    """'off' only when EXECUTOR_SECCOMP=0 is set on purpose; else 'required'."""
    return "off" if os.environ.get("EXECUTOR_SECCOMP", "").strip() == "0" else "required"


def install_worker_filter(seccomp_module=None):
    """Install the filter in the calling process. Returns a report dict.

    Never raises: the caller decides whether an unfiltered worker may run
    (executor_worker.main refuses on Linux unless EXECUTOR_SECCOMP=0).
    """
    if not sys.platform.startswith("linux"):
        return {"applied": False, "reason": f"seccomp is Linux only ({sys.platform})"}
    if seccomp_mode() == "off":
        return {"applied": False, "reason": "EXECUTOR_SECCOMP=0"}

    if seccomp_module is None:
        try:
            import pyseccomp as seccomp_module
        except Exception as exc:  # ImportError, or OSError if libseccomp is missing
            return {"applied": False, "reason": f"pyseccomp unavailable: {exc}"}
    sc = seccomp_module
    deny = sc.ERRNO(errno.EPERM)
    pid = os.getpid()
    skipped = []

    try:
        f = sc.SyscallFilter(defaction=sc.ALLOW)

        def rule(action, name, *args):
            try:
                f.add_rule(action, name, *args)
            except (RuntimeError, ValueError, OSError):
                # A syscall this kernel or architecture does not have.
                skipped.append(name)

        for name in DENIED_SYSCALLS:
            rule(deny, name)

        # New threads are allowed (BLAS and Qiskit's Rust layer use them),
        # new processes are not: clone without CLONE_THREAD is a fork.
        rule(deny, "clone", sc.Arg(0, sc.MASKED_EQ, CLONE_THREAD, 0))
        # clone3 passes its flags in memory a filter cannot read. ENOSYS makes
        # glibc fall back to clone, which the rule above can judge.
        rule(sc.ERRNO(errno.ENOSYS), "clone3")

        # No new sockets of any network family. The pool connection is
        # already open; nothing a learner's program does needs another.
        rule(deny, "socket", sc.Arg(0, sc.NE, AF_UNIX))

        # Signals only to itself: kill(0) and negative pids reach the API's
        # process group, and another pid could be the API or a peer worker.
        rule(deny, "kill", sc.Arg(0, sc.NE, pid))
        rule(deny, "tgkill", sc.Arg(0, sc.NE, pid))

        f.load()
    except Exception as exc:
        return {"applied": False, "reason": f"filter failed: {exc}"}

    return {"applied": True, "skipped": skipped}
