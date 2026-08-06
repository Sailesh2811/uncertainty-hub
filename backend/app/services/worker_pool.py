import asyncio
import base64
import secrets
import subprocess
import sys
import os
from multiprocessing.connection import Listener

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
            # Create a socket listener on a random free port
            self.listener = Listener(('127.0.0.1', 0), authkey=self.authkey)
            self.port = self.listener.address[1]

            # Start worker script in a subprocess using the exact same python interpreter
            script_path = os.path.join(os.path.dirname(__file__), "executor_worker.py")
            authkey_arg = base64.urlsafe_b64encode(self.authkey).decode("ascii")
            self.proc = subprocess.Popen(
                [sys.executable, script_path, str(self.port), authkey_arg],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE
            )
            
            # Accept the connection from the worker asynchronously
            loop = asyncio.get_running_loop()
            try:
                self.conn = await loop.run_in_executor(None, self.listener.accept)
            except Exception as e:
                await self.kill()
                raise e
            self.job_count = 0
            
    async def execute(self, code, plot_dir, timeout=30):
        async with self.lock:
            # Ensure the process is alive
            if not self.conn or self.proc.poll() is not None:
                # If it's dead, restart it inline
                await self._restart_unsafe()
                
            self.job_count += 1
            
            loop = asyncio.get_running_loop()
            try:
                # Send code to execute
                await loop.run_in_executor(None, self.conn.send, {"code": code, "plot_dir": plot_dir})
                
                # Receive result with timeout
                fut = loop.run_in_executor(None, self.conn.recv)
                result = await asyncio.wait_for(fut, timeout=timeout)
                return result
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
        
        self.listener = Listener(('127.0.0.1', 0), authkey=self.authkey)
        self.port = self.listener.address[1]

        script_path = os.path.join(os.path.dirname(__file__), "executor_worker.py")
        authkey_arg = base64.urlsafe_b64encode(self.authkey).decode("ascii")
        self.proc = subprocess.Popen(
            [sys.executable, script_path, str(self.port), authkey_arg],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        
        loop = asyncio.get_running_loop()
        try:
            self.conn = await loop.run_in_executor(None, self.listener.accept)
        except Exception as e:
            await self.kill()
            raise e
        self.job_count = 0


DEFAULT_POOL_SIZE = 2


def _configured_pool_size():
    try:
        size = int(os.environ.get("EXECUTOR_POOL_SIZE", DEFAULT_POOL_SIZE))
    except ValueError:
        return DEFAULT_POOL_SIZE
    return max(1, size)


class WorkerPool:
    def __init__(self, size=None, max_jobs=50):
        self.size = _configured_pool_size() if size is None else size
        self.max_jobs = max_jobs
        self.queue = asyncio.Queue()
        self.all_workers = []
        self._started = False
        self._stopped = False
        self._start_lock = asyncio.Lock()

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

    async def execute(self, code, plot_dir, timeout=30):
        if self._stopped:
            raise RuntimeError("WorkerPool has been shut down")

        # Workers are spawned on first use rather than at boot. Each one holds
        # ~100 MB resident, and a deployment nobody is compiling on should not
        # pay for them. Cost: the first request after a cold start waits for
        # the interpreters to come up.
        if not self._started:
            await self.start()

        worker = await self.queue.get()
        try:
            result = await worker.execute(code, plot_dir, timeout)
            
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
        # Empty the queue
        while not self.queue.empty():
            try:
                self.queue.get_nowait()
            except asyncio.QueueEmpty:
                break
                
        # Kill all workers
        for worker in self.all_workers:
            await worker.kill()
        self.all_workers.clear()


# Global pool instance
_pool = None

def get_pool() -> WorkerPool:
    global _pool
    if _pool is None:
        _pool = WorkerPool(max_jobs=50)
    return _pool
