"""The executor pool stops its workers after a quiet spell and starts them again
on the next run, without ever cutting a run in progress."""

import asyncio
from unittest.mock import patch

from app.services import worker_pool


class FakeWorker:
    started = 0
    killed = 0

    def __init__(self, *_a, **_k):
        self.job_count = 0
        self.conn = object()
        self.delay = 0.0

    async def start(self):
        FakeWorker.started += 1

    async def execute(self, code, plot_dir, timeout=30, cancel_event=None):
        self.job_count += 1
        if self.delay:
            await asyncio.sleep(self.delay)
        return {"stdout": code, "success": True}

    async def kill(self):
        FakeWorker.killed += 1
        self.conn = None

    async def restart(self):
        self.conn = object()


def _reset():
    FakeWorker.started = 0
    FakeWorker.killed = 0


def test_idle_pool_stops_its_workers_and_restarts_on_demand():
    _reset()

    async def scenario():
        with patch.object(worker_pool, "WorkerProcess", FakeWorker):
            pool = worker_pool.WorkerPool(size=2, idle_seconds=0.05)
            out = await pool.execute("print(1)", "/tmp/x")
            assert out["success"] and FakeWorker.started == 2
            # Nothing runs for longer than the idle window.
            await asyncio.sleep(0.3)
            assert FakeWorker.killed == 2
            assert pool.all_workers == [] and pool.queue.empty()
            assert pool._started is False
            # The next run brings a fresh pool up.
            out = await pool.execute("print(2)", "/tmp/x")
            assert out["success"] and FakeWorker.started == 4
            await pool.shutdown()

    asyncio.run(scenario())


def test_a_run_in_flight_is_never_cut():
    _reset()

    async def scenario():
        with patch.object(worker_pool, "WorkerProcess", FakeWorker):
            pool = worker_pool.WorkerPool(size=1, idle_seconds=0.05)
            await pool.start()
            pool.all_workers[0].delay = 0.3
            # A run that outlasts the idle window several times over.
            task = asyncio.create_task(pool.execute("slow", "/tmp/x"))
            await asyncio.sleep(0.2)
            assert FakeWorker.killed == 0 and pool._started is True
            out = await task
            assert out["success"]
            await pool.shutdown()

    asyncio.run(scenario())


def test_zero_disables_the_reaper():
    _reset()

    async def scenario():
        with patch.object(worker_pool, "WorkerProcess", FakeWorker):
            pool = worker_pool.WorkerPool(size=1, idle_seconds=0)
            await pool.execute("print(1)", "/tmp/x")
            assert pool._reaper is None
            await asyncio.sleep(0.1)
            assert FakeWorker.killed == 0 and pool._started is True
            await pool.shutdown()

    asyncio.run(scenario())


def test_env_sets_the_idle_window(monkeypatch):
    monkeypatch.setenv("EXECUTOR_IDLE_SECONDS", "42")
    assert worker_pool._configured_idle_seconds() == 42.0
    monkeypatch.setenv("EXECUTOR_IDLE_SECONDS", "nonsense")
    assert worker_pool._configured_idle_seconds() == worker_pool.DEFAULT_IDLE_SECONDS
    monkeypatch.setenv("EXECUTOR_IDLE_SECONDS", "-5")
    assert worker_pool._configured_idle_seconds() == 0.0
