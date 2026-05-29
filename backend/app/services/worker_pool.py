import asyncio
import subprocess
import sys
import os
from multiprocessing.connection import Listener

class WorkerProcess:
    def __init__(self, authkey=b"quantum_codebook_secret"):
        self.proc = None
        self.conn = None
        self.listener = None
        self.port = None
        self.authkey = authkey
        self.job_count = 0
        self.lock = asyncio.Lock()
        
    async def start(self):
        async with self.lock:
            # Create a socket listener on a random free port
            self.listener = Listener(('127.0.0.1', 0), authkey=self.authkey)
            self.port = self.listener.address[1]
            
            # Start worker script in a subprocess using the exact same python interpreter
            script_path = os.path.join(os.path.dirname(__file__), "executor_worker.py")
            self.proc = subprocess.Popen(
                [sys.executable, script_path, str(self.port)],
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
        self.proc = subprocess.Popen(
            [sys.executable, script_path, str(self.port)],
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


class WorkerPool:
    def __init__(self, size=4, max_jobs=50):
        self.size = size
        self.max_jobs = max_jobs
        self.queue = asyncio.Queue()
        self.all_workers = []
        self._running = False
        
    async def start(self):
        self._running = True
        for _ in range(self.size):
            worker = WorkerProcess()
            await worker.start()
            self.all_workers.append(worker)
            await self.queue.put(worker)
            
    async def execute(self, code, plot_dir, timeout=30):
        if not self._running:
            raise RuntimeError("WorkerPool is not running")
            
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
            # If the execution threw an exception, the worker was already restarted inside execute()
            # So it is safe to put it back in the queue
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
        self._running = False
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
        _pool = WorkerPool(size=4, max_jobs=50)
    return _pool
