"""Shared daily counters (migration 0022). service_db is always patched here:
backend/.env holds a real service key, and an unpatched call reaches the
live project."""

import httpx
import pytest
from postgrest.exceptions import APIError

from app.routes import tutor
from app.services import usage_counters


class _Rpc:
    def __init__(self, calls, value=None, error=None):
        self.calls, self.value, self.error = calls, value, error

    def rpc(self, name, params):
        self.calls.append((name, params))
        return self

    def execute(self):
        if self.error is not None:
            raise self.error
        return type("R", (), {"data": self.value})()


@pytest.fixture(autouse=True)
def _fresh_local():
    usage_counters._local.clear()
    yield
    usage_counters._local.clear()


def test_count_comes_from_the_database(monkeypatch):
    calls = []
    monkeypatch.setattr(usage_counters, "service_db", lambda: _Rpc(calls, value=42))
    assert usage_counters.bump_today("tutor:site") == 42
    name, params = calls[0]
    assert name == "bump_usage_counter"
    assert params["p_bucket"] == "tutor:site"
    assert params["p_day"] == usage_counters._today()


@pytest.mark.parametrize("error", [
    APIError({"message": "down", "code": "500"}),
    httpx.ConnectError("no route"),
])
def test_outage_falls_back_to_a_per_process_ceiling(monkeypatch, error):
    monkeypatch.setattr(usage_counters, "service_db", lambda: _Rpc([], error=error))
    assert [usage_counters.bump_today("tutor:user:a") for _ in range(3)] == [1, 2, 3]
    assert usage_counters.bump_today("tutor:user:b") == 1


def test_a_malformed_answer_is_a_bug_not_a_fallback(monkeypatch):
    monkeypatch.setattr(usage_counters, "service_db", lambda: _Rpc([], value=None))
    with pytest.raises(TypeError):
        usage_counters.bump_today("tutor:site")


def test_tutor_buckets_keep_users_and_site_apart(monkeypatch):
    calls = []
    monkeypatch.setattr(usage_counters, "service_db", lambda: _Rpc(calls, value=1))
    tutor._count_today("user:abc")
    tutor._count_today("site")
    assert [p["p_bucket"] for _, p in calls] == ["tutor:user:abc", "tutor:site"]
