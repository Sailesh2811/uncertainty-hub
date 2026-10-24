"""What /api/execute reports about a run: partial output when it is stopped,
cancel ownership, line-preserving trims, and the limits the panel prints."""

import asyncio
import os
from types import SimpleNamespace
from unittest.mock import patch

from app.routes import execute as execute_route
from app.routes.execute import (
    CancelRequest, CodeRequest, cancel_execution, execute_code, execution_limits, truncate,
)
from app.services import sandbox_policy
from app.services.worker_pool import RunCancelled


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
ALICE = SimpleNamespace(id="alice", email="a@example.com")
BOB = SimpleNamespace(id="bob", email="b@example.com")


def _patches(user, execute):
    return (
        patch("app.auth.verify_access_token", return_value=user),
        patch.object(execute_route, "get_pool", return_value=SimpleNamespace(execute=execute)),
        patch.object(execute_route, "_rate_limiter", execute_route.RateLimiter(capacity=100, window_seconds=60)),
        patch.object(execute_route, "_concurrency_limiter", execute_route.ConcurrencyLimiter(max_concurrent=5)),
        patch.object(execute_route.billing, "meter", return_value=None),
    )


def _run(user, execute, req):
    a, b, c, d, e = _patches(user, execute)
    with a, b, c, d, e:
        return asyncio.run(execute_code(DummyRequest(AUTHED), req))


def test_leading_blank_lines_are_kept_so_line_numbers_hold():
    seen = {}

    async def fake(code, plot_dir, timeout=30):
        seen["code"] = code
        return {"stdout": "", "stderr": "", "success": True, "images": []}

    _run(ALICE, fake, CodeRequest(code="\n\nprint(1)\n\n"))
    assert seen["code"] == "\n\nprint(1)"


def test_timeout_returns_what_was_printed():
    async def fake(code, plot_dir, timeout=30):
        with open(os.path.join(plot_dir, sandbox_policy.PARTIAL_STDOUT_NAME), "w", encoding="utf-8") as f:
            f.write("step 1\nstep 2\n")
        raise TimeoutError("Execution timed out after 30 seconds.")

    res = _run(ALICE, fake, CodeRequest(code="print(1)"))
    assert res.partial is True
    assert res.stopped == "timeout"
    assert res.stdout == "step 1\nstep 2\n"
    assert "stopped after 30 seconds" in res.stderr


def test_cancelled_run_reports_partial_output():
    async def fake(code, plot_dir, timeout=30, cancel_event=None):
        assert cancel_event is not None
        with open(os.path.join(plot_dir, sandbox_policy.PARTIAL_STDOUT_NAME), "w", encoding="utf-8") as f:
            f.write("half")
        raise RunCancelled()

    res = _run(ALICE, fake, CodeRequest(code="print(1)", run_id="r1"))
    assert res.stopped == "cancelled"
    assert res.stdout == "half"
    assert "r1" not in execute_route._runs


def test_only_the_owner_can_cancel_a_run():
    async def scenario():
        event = asyncio.Event()
        execute_route._runs["r2"] = ("alice", event)
        try:
            with patch("app.auth.verify_access_token", return_value=BOB):
                other = await cancel_execution(DummyRequest(AUTHED), CancelRequest(run_id="r2"))
            assert other == {"stopped": False}
            assert not event.is_set()
            with patch("app.auth.verify_access_token", return_value=ALICE):
                mine = await cancel_execution(DummyRequest(AUTHED), CancelRequest(run_id="r2"))
            assert mine == {"stopped": True}
            assert event.is_set()
        finally:
            execute_route._runs.pop("r2", None)

    asyncio.run(scenario())


def test_response_carries_counts_qasm_and_queue_time():
    async def fake(code, plot_dir, timeout=30):
        return {
            "stdout": "", "stderr": "", "success": True, "images": [],
            "counts": [{"title": None, "counts": {"0": 3}}],
            "circuit_qasm": "OPENQASM 2.0;", "queued_ms": 7,
        }

    res = _run(ALICE, fake, CodeRequest(code="print(1)"))
    assert res.counts == [{"title": None, "counts": {"0": 3}}]
    assert res.circuit_qasm == "OPENQASM 2.0;"
    assert res.queued_ms == 7


def test_truncate_keeps_the_start_and_the_end():
    text = "A" * 60_000 + "THE END"
    out = truncate(text)
    assert out.startswith("A")
    assert out.endswith("THE END")
    assert "OUTPUT TRUNCATED" in out


def test_limits_report_the_enforced_constants():
    limits = asyncio.run(execution_limits())
    assert limits["timeout_seconds"] == execute_route.TIMEOUT_SECONDS
    assert limits["max_concurrent"] == execute_route.EXECUTE_MAX_CONCURRENT
    assert "qiskit" in limits["allowed_imports"]
    assert "os" not in limits["allowed_imports"]
    assert "open" in limits["blocked_builtins"]
