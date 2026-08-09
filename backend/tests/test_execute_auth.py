"""
The security contract for /api/execute: it runs user Python, so an
unauthenticated or over-quota caller must never reach the worker pool.
"""

import asyncio
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.routes import execute as execute_route
from app.routes.execute import CodeRequest, execute_code


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
FAKE_USER = SimpleNamespace(id="u1", email="student@example.com")


def _fresh_limiters(rate=100, concurrent=5):
    """Isolate each test from module-level limiter state."""
    return (
        patch.object(
            execute_route, "_rate_limiter",
            execute_route.RateLimiter(capacity=rate, window_seconds=60),
        ),
        patch.object(
            execute_route, "_concurrency_limiter",
            execute_route.ConcurrencyLimiter(max_concurrent=concurrent),
        ),
    )


def test_rejects_unauthenticated_request():
    """No bearer token: 401 before any code is looked at, let alone run."""
    with patch("app.services.worker_pool.get_pool") as pool:
        with pytest.raises(HTTPException) as exc:
            asyncio.run(execute_code(DummyRequest(), CodeRequest(code="print(1)")))

    assert exc.value.status_code == 401
    pool.assert_not_called()


def test_rejects_invalid_token():
    with patch("app.auth.supabase.auth.get_user", side_effect=Exception("bad jwt")):
        with pytest.raises(HTTPException) as exc:
            asyncio.run(execute_code(DummyRequest(AUTHED), CodeRequest(code="print(1)")))

    assert exc.value.status_code == 401


def test_rate_limit_returns_429_with_retry_after():
    rate_patch, conc_patch = _fresh_limiters(rate=2)
    with patch("app.auth.supabase.auth.get_user",
               return_value=SimpleNamespace(user=FAKE_USER)), \
         patch.object(execute_route, "get_pool") as get_pool, \
         rate_patch, conc_patch:

        async def fake_execute(code, plot_dir, timeout=30):
            return {"stdout": "ok", "stderr": "", "success": True, "images": []}

        get_pool.return_value = SimpleNamespace(execute=fake_execute)
        req = CodeRequest(code="print(1)")

        for _ in range(2):
            asyncio.run(execute_code(DummyRequest(AUTHED), req))

        with pytest.raises(HTTPException) as exc:
            asyncio.run(execute_code(DummyRequest(AUTHED), req))

    assert exc.value.status_code == 429
    assert "Retry-After" in exc.value.headers


def test_concurrency_slot_is_released_after_a_failed_run():
    """A worker crash must not permanently consume one of the user's slots."""
    rate_patch, conc_patch = _fresh_limiters(concurrent=1)
    with patch("app.auth.supabase.auth.get_user",
               return_value=SimpleNamespace(user=FAKE_USER)), \
         patch.object(execute_route, "get_pool") as get_pool, \
         rate_patch, conc_patch:

        async def boom(code, plot_dir, timeout=30):
            raise RuntimeError("worker died")

        get_pool.return_value = SimpleNamespace(execute=boom)
        req = CodeRequest(code="print(1)")

        first = asyncio.run(execute_code(DummyRequest(AUTHED), req))
        # If the slot leaked, this second call would raise 429 instead.
        second = asyncio.run(execute_code(DummyRequest(AUTHED), req))

    assert first.success is False
    assert second.success is False


def test_blocked_pattern_never_reaches_the_pool():
    rate_patch, conc_patch = _fresh_limiters()
    with patch("app.auth.supabase.auth.get_user",
               return_value=SimpleNamespace(user=FAKE_USER)), \
         patch.object(execute_route, "get_pool") as get_pool, \
         rate_patch, conc_patch:

        # This is inert data, not a call: the string is the payload we expect
        # check_safety to reject, and get_pool is asserted never to be reached.
        hostile = "import os; os." + "system('ls')"
        result = asyncio.run(
            execute_code(DummyRequest(AUTHED), CodeRequest(code=hostile))
        )

    assert result.success is False
    assert "Blocked" in result.stderr
    get_pool.assert_not_called()
