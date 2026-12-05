import asyncio
import base64
import json
import secrets
import subprocess
import sys
import os
import time
from multiprocessing.connection import Listener

from app.services.limits import thread_limit_env

# The largest result the pool will read from a worker. A run returns at most a
# handful of base64 plots and capped text; anything bigger is refused rather
# than buffered.
MAX_RESULT_BYTES = 48 * 1024 * 1024

# The only variables a worker inherits. The API's environment holds the
# Supabase service key, the Razorpay and Anthropic keys and the lab cookie
# secret, and the Python-level sandbox does not stop a program reading
# os.environ (see worker_seccomp.py), so the worker is given an allowlist,
# never a copy. Windows needs its system variables for Python to start.
WORKER_ENV_KEYS = (
    "PATH", "HOME", "LANG", "LC_ALL", "TZ", "PYTHONPATH",
    "EXECUTOR_MEMORY_MB", "EXECUTOR_CPU_SECONDS", "EXECUTOR_FSIZE_MB",
    "EXECUTOR_LIMITS_REQUIRED", "EXECUTOR_SECCOMP",
    "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "TMPDIR", "PATHEXT",
    # Windows' HOME. Without it Path.home() raises, matplotlib cannot find
    # its config directory, and the worker dies on import before it ever
    # connects: every run on a Windows dev machine then hung and failed.
    # They hold a path, not a secret.
    "USERPROFILE", "HOMEDRIVE", "HOMEPATH",
)


def worker_env(threads=1, base_env=None):
    source = os.environ if base_env is None else base_env
    env = {k: source[k] for k in WORKER_ENV_KEYS if k in source}
    env.update({
        # No user site directory: a program must not be able to plant a
        # usercustomize.py that the next interpreter start would run.
        "PYTHONNOUSERSITE": "1",
        "PYTHONDONTWRITEBYTECODE": "1",
        # Qiskit's parallel transpile forks; the filter forbids that, so ask
        # it to stay serial rather than fail.
        "QISKIT_PARALLEL": "FALSE",
        "MPLBACKEND": "Agg",
    })
    # thread_limit_env copies its base and adds the thread caps.
    return thread_limit_env(base_env=env, threads=threads)


def _encode(payload):
    return json.dumps(payload).encode("utf-8")


def _recv_result(conn):
    """Read one result as JSON. Never pickle: the worker runs untrusted code."""
    return json.loads(conn.recv_bytes(MAX_RESULT_BYTES).decode("utf-8"))


def _executor_threads():
    try:
        threads = int(os.environ.get("EXECUTOR_THREADS", "1"))
    except ValueError:
        return 1
    return max(1, threads)


class RunCancelled(Exception):
    """The caller asked for the run to stop before the worker answered."""


class WorkerProcess:
    def __init__(self, authkey=None):
        self.proc = None
        self.conn = None
        self.listener = None
        self.port = None
        # Random per-worker IPC secret rather than a hardcoded constant, so a
        # co-located process can't attach to the loopback listener just by
        # knowing a shared string baked into the source.
        self.authkey = authkey if authkey is not None else secrets.token_bytes(32)
        self.job_count = 0
        self.lock = asyncio.Lock()

    async def start(self):
        async with self.lock:
            await self._spawn_unsafe()

    async def _spawn_unsafe(self):
        """
        Bring up a listener and a worker process attached to it.

        Shared by start() and _restart_unsafe() because they were byte-for-byte
        identical, and a spawn detail added to one but not the other (the
        thread-capping environment below) would apply only to fresh workers and
        silently not to recycled ones.
        """
        # Create a socket listener on a random free port
        self.listener = Listener(('127.0.0.1', 0), authkey=self.authkey)
        self.port = self.listener.address[1]

        # Start worker script in a subprocess using the exact same python interpreter
        script_path = os.path.join(os.path.dirname(__file__), "executor_worker.py")
        authkey_arg = base64.urlsafe_b64encode(self.authkey).decode("ascii")

        # stdout/stderr are inherited rather than piped. User code output never
        # reaches these fds — the worker swaps sys.stdout/sys.stderr for
        # StringIO around exec() and returns the captured text over the
        # connection — so all that flows here is the worker's own diagnostics
        # (the resource-limit report, native library warnings), which belong in
        # the container log. Piping them instead would park them in a buffer
        # nobody drains, and a worker that produced more than the pipe capacity
        # would block forever on the write.
        # The key goes over stdin, not argv: every process can read
        # /proc/<pid>/cmdline, including a peer worker running someone
        # else's program.
        self.proc = subprocess.Popen(
            [sys.executable, script_path, str(self.port)],
            env=worker_env(threads=_executor_threads()),
            stdin=subprocess.PIPE,
        )
        try:
            self.proc.stdin.write(authkey_arg.encode("ascii") + b"\n")
            self.proc.stdin.close()
        except OSError:
            pass

        # Accept the connection from the worker asynchronously
        loop = asyncio.get_running_loop()
        try:
            self.conn = await loop.run_in_executor(None, self.listener.accept)
        except Exception as e:
            await self.kill()
            raise e
        self.job_count = 0


    async def execute(self, code, plot_dir, timeout=30, cancel_event=None):
        async with self.lock:
            # Ensure the process is alive
            if not self.conn or self.proc.poll() is not None:
                # If it's dead, restart it inline
                await self._restart_unsafe()

            self.job_count += 1

            loop = asyncio.get_running_loop()
            try:
                # Send code to execute
                await loop.run_in_executor(
                    None, self.conn.send_bytes, _encode({"code": code, "plot_dir": plot_dir})
                )

                # Receive result with timeout, or give up early when the
                # reader presses Stop. Either way the worker is mid-run and
                # cannot be reused, so both paths restart it below.
                recv = asyncio.ensure_future(loop.run_in_executor(None, _recv_result, self.conn))
                waiters = {recv}
                cancel_wait = None
                if cancel_event is not None:
                    cancel_wait = asyncio.ensure_future(cancel_event.wait())
                    waiters.add(cancel_wait)
                done, _ = await asyncio.wait(waiters, timeout=timeout, return_when=asyncio.FIRST_COMPLETED)
                if cancel_wait is not None and not cancel_wait.done():
                    cancel_wait.cancel()
                if recv in done:
                    return recv.result()
                # The pending recv fails once the restart below closes the
                # pipe. Nobody awaits it any more, so consume its exception
                # rather than log "Future exception was never retrieved".
                recv.add_done_callback(lambda f: f.cancelled() or f.exception())
                if cancel_wait is not None and cancel_wait in done:
                    raise RunCancelled()
                raise asyncio.TimeoutError()
            except (asyncio.TimeoutError, Exception) as e:
                # If timeout or any error occurs, kill worker and restart
                await self._restart_unsafe()
                if isinstance(e, asyncio.TimeoutError):
                    raise TimeoutError(f"Execution timed out after {timeout} seconds.")
                raise e

    async def kill(self):
        if self.conn:
            try:
                self.conn.close()
            except Exception:
                pass
            self.conn = None
        if self.listener:
            try:
                self.listener.close()
            except Exception:
                pass
            self.listener = None
        if self.proc:
            try:
                self.proc.terminate()
                self.proc.wait(timeout=1.0)
            except Exception:
                try:
                    self.proc.kill()
                except Exception:
                    pass
            self.proc = None

    async def restart(self):
        async with self.lock:
            await self._restart_unsafe()

    async def _restart_unsafe(self):
        # Unlocked restart helper to avoid lock re-entrancy
        await self.kill()
        await self._spawn_unsafe()


DEFAULT_POOL_SIZE = 2

# How long the pool may sit with no run before its workers are stopped.
# Each warm worker holds a few hundred MB of imported numerics, and a
# deployment nobody is compiling on at 3 am should not hold that for the
# container's whole life: the pool was already started on first use (see
# execute()), so this is the matching half, and the next run after a quiet
# spell pays the same interpreter start-up the first run did. 0 disables it.
DEFAULT_IDLE_SECONDS = 900


def _configured_pool_size():
    try:
        size = int(os.environ.get("EXECUTOR_POOL_SIZE", DEFAULT_POOL_SIZE))
    except ValueError:
        return DEFAULT_POOL_SIZE
    return max(1, size)


def _configured_idle_seconds():
    try:
        seconds = float(os.environ.get("EXECUTOR_IDLE_SECONDS", DEFAULT_IDLE_SECONDS))
    except ValueError:
        return DEFAULT_IDLE_SECONDS
    return max(0.0, seconds)


class WorkerPool:
    def __init__(self, size=None, max_jobs=50, idle_seconds=None):
        self.size = _configured_pool_size() if size is None else size
        self.max_jobs = max_jobs
        self.idle_seconds = _configured_idle_seconds() if idle_seconds is None else idle_seconds
        self.queue = asyncio.Queue()
        self.all_workers = []
        self._started = False
        self._stopped = False
        self._start_lock = asyncio.Lock()
        self._last_used = time.monotonic()
        self._in_flight = 0
        self._reaper = None

    async def start(self):
        """Spawn the workers. Idempotent and safe under concurrent callers."""
        async with self._start_lock:
            if self._started or self._stopped:
                return
            for _ in range(self.size):
                worker = WorkerProcess()
                await worker.start()
                self.all_workers.append(worker)
                await self.queue.put(worker)
            self._started = True
            self._last_used = time.monotonic()
            if self.idle_seconds > 0 and (self._reaper is None or self._reaper.done()):
                self._reaper = asyncio.create_task(self._reap_when_idle())

    async def _reap_when_idle(self):
        """Stop the workers once nothing has run for `idle_seconds`.

        Checks at most once a minute. A worker is stopped only when every one
        of them is back in the queue, so a run in progress is never cut; a
        run that arrives during the stop waits on `_start_lock` and then
        starts a fresh pool.
        """
        step = min(60.0, self.idle_seconds)
        while not self._stopped:
            await asyncio.sleep(step)
            idle_for = time.monotonic() - self._last_used
            if idle_for < self.idle_seconds or self._in_flight:
                continue
            async with self._start_lock:
                # Every worker back in the queue: none is mid-run and none
                # is being recycled in the background.
                if not self._started or self._in_flight or self.queue.qsize() != len(self.all_workers):
                    continue
                await self._stop_workers()
                self._started = False
            return

    async def _stop_workers(self):
        while not self.queue.empty():
            try:
                self.queue.get_nowait()
            except asyncio.QueueEmpty:
                break
        for worker in self.all_workers:
            await worker.kill()
        self.all_workers.clear()

    async def execute(self, code, plot_dir, timeout=30, cancel_event=None):
        """Run `code` on a free worker.

        The result dict gains `queued_ms`, the time spent waiting for a worker,
        so the Compiler can report run time and queue time separately.
        """
        if self._stopped:
            raise RuntimeError("WorkerPool has been shut down")

        # Counted before the start check, so the idle reaper, which refuses
        # to stop the pool while anything is in flight, cannot empty the
        # queue between this line and the get() below.
        self._in_flight += 1
        self._last_used = time.monotonic()
        try:
            # Workers are spawned on first use rather than at boot, and
            # stopped again after EXECUTOR_IDLE_SECONDS without a run. Each one
            # holds a few hundred MB resident, and a deployment nobody is
            # compiling on should not pay for them. Cost: the first request
            # after a cold start or a quiet spell waits for the interpreters to
            # come up. start() is idempotent and takes the same lock the
            # reaper holds while stopping, so calling it every time is what
            # makes the handoff safe.
            await self.start()

            queued_at = time.perf_counter()
            worker = await self.queue.get()
            queued_ms = int((time.perf_counter() - queued_at) * 1000)
        except BaseException:
            self._in_flight -= 1
            raise
        try:
            result = await worker.execute(code, plot_dir, timeout, cancel_event=cancel_event)
            if isinstance(result, dict):
                result["queued_ms"] = queued_ms

            # A run that hit the memory ceiling leaves the interpreter at its
            # RLIMIT_AS cap, possibly with a C extension interrupted mid-
            # allocation. The result is still valid to return, but the process
            # is not trustworthy for the next submission, so replace it now
            # instead of waiting for the job-count threshold.
            if isinstance(result, dict) and result.get("recycle"):
                asyncio.create_task(self._recycle_and_return_worker(worker))
                return result

            # Check if recycling is needed
            if worker.job_count >= self.max_jobs:
                # Recycle asynchronously in the background so we don't delay the user
                asyncio.create_task(self._recycle_and_return_worker(worker))
            else:
                await self.queue.put(worker)
                
            return result
        except Exception as e:
            # worker.execute() already tried to restart itself on failure, but
            # that inner restart can itself fail (e.g. a port-bind race), which
            # leaves worker.conn as None. Requeuing it unconditionally would
            # hand a half-dead worker to the next caller, who'd only discover
            # it needs restarting after paying for a queue round-trip. Retry
            # the restart here so the worker that comes out of this branch is
            # healthy whenever possible.
            if worker.conn is None:
                try:
                    await worker.restart()
                except Exception as restart_error:
                    print(f"Error restarting worker after failure: {restart_error}", file=sys.stderr)
            await self.queue.put(worker)
            raise e
        finally:
            self._in_flight -= 1
            self._last_used = time.monotonic()

    async def _recycle_and_return_worker(self, worker):
        try:
            await worker.restart()
        except Exception as e:
            print(f"Error recycling worker: {e}", file=sys.stderr)
        finally:
            await self.queue.put(worker)
            
    async def shutdown(self):
        self._stopped = True
        self._started = False
        if self._reaper is not None and not self._reaper.done():
            self._reaper.cancel()
        await self._stop_workers()


# Global pool instance
_pool = None

def get_pool() -> WorkerPool:
    global _pool
    if _pool is None:
        _pool = WorkerPool(max_jobs=50)
    return _pool
