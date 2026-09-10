"""
The resource contract for /api/simulate/custom.

This endpoint is deliberately reachable without a token — the lesson
simulators run inside the free lessons — so the bounds are the only thing
standing between it and a single POST that holds a core and returns tens of
megabytes. A statevector costs 2**n: 12 qubits is 310 KB and 14 ms, 18 qubits
is ~21 MB and ~1 s. Shots scale the same way on the stim path.

These tests pin the ceilings and the rate limit. They do not pin the exact
numbers — those are env-tunable — they assert that something above the limit
is refused and something a real lesson sends is not.
"""

from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import simulate as simulate_route


@pytest.fixture
def client():
    # Each test gets fresh limiter state, so one test exhausting the bucket
    # cannot fail the next.
    from app.services.rate_limit import ConcurrencyLimiter, RateLimiter

    with patch.object(simulate_route, "_rate_limiter",
                      RateLimiter(capacity=simulate_route.SIMULATE_RATE_LIMIT,
                                  window_seconds=simulate_route.SIMULATE_RATE_WINDOW)), \
         patch.object(simulate_route, "_concurrency_limiter",
                      ConcurrencyLimiter(max_concurrent=simulate_route.SIMULATE_MAX_CONCURRENT)):
        with TestClient(app) as c:
            yield c


@pytest.fixture
def burst_client():
    """
    A client whose limiter cannot refill mid-test.

    The bucket refills at capacity/window per second — 2/s at the defaults — so
    a burst of ~125 requests taking half a second legitimately admits one or two
    *more* than the capacity. That is correct token-bucket behaviour, but it
    makes an exact assertion about the number admitted a race against how fast
    the machine runs the loop. Stretching the window makes the refill during a
    burst provably less than one token, so the count is deterministic without
    weakening the claim.
    """
    from app.services.rate_limit import ConcurrencyLimiter, RateLimiter

    with patch.object(simulate_route, "_rate_limiter",
                      RateLimiter(capacity=simulate_route.SIMULATE_RATE_LIMIT,
                                  window_seconds=3600.0)),          patch.object(simulate_route, "_concurrency_limiter",
                      ConcurrencyLimiter(max_concurrent=simulate_route.SIMULATE_MAX_CONCURRENT)):
        with TestClient(app) as c:
            yield c


def _bell():
    return [
        {"gate": "H", "target": 0},
        {"gate": "CNOT", "control": 0, "target": 1},
        {"gate": "MEASURE", "target": 0},
        {"gate": "MEASURE", "target": 1},
    ]


# ── the happy path a lesson actually uses ───────────────────────────────────

def test_a_real_lesson_circuit_still_runs(client):
    res = client.post("/api/simulate/custom", json={"operations": _bell(), "shots": 1000})

    assert res.status_code == 200
    assert res.json()["result"] is not None


def test_no_token_is_required(client):
    """The free lessons have no session; gating this would break them."""
    res = client.post("/api/simulate/custom", json={"operations": _bell(), "shots": 1000})

    assert res.status_code == 200


def test_the_widest_circuit_any_lesson_ships_is_accepted(client):
    # 5 qubits — quantum_error_correction.json, the widest in backend/content.
    ops = [{"gate": "H", "target": q} for q in range(5)]
    res = client.post("/api/simulate/custom", json={"operations": ops, "shots": 1000})

    assert res.status_code == 200


# ── bounds ──────────────────────────────────────────────────────────────────

def test_rejects_a_circuit_wider_than_the_qubit_ceiling(client):
    too_wide = simulate_route.MAX_QUBITS + 1
    ops = [{"gate": "H", "target": too_wide - 1}]

    res = client.post("/api/simulate/custom", json={"operations": ops, "shots": 10})

    assert res.status_code == 400
    # The ceiling is named, so the caller can act on it instead of bisecting.
    assert str(simulate_route.MAX_QUBITS) in res.json()["detail"]


def test_rejects_more_shots_than_the_ceiling(client):
    res = client.post("/api/simulate/custom",
                      json={"operations": _bell(), "shots": simulate_route.MAX_SHOTS + 1})

    # Rejected by the request model, before anything reaches the simulator.
    assert res.status_code == 422


def test_rejects_zero_or_negative_shots(client):
    for shots in (0, -1):
        res = client.post("/api/simulate/custom", json={"operations": _bell(), "shots": shots})
        assert res.status_code == 422, shots


def test_rejects_more_operations_than_the_ceiling(client):
    ops = [{"gate": "H", "target": 0}] * (simulate_route.MAX_OPERATIONS + 1)

    res = client.post("/api/simulate/custom", json={"operations": ops, "shots": 10})

    assert res.status_code == 422


def test_the_qubit_ceiling_counts_every_index_key(client):
    """A two-qubit gate names its qubits as control/target, not `target` alone.

    Counting only `target` would let a CNOT reach past the ceiling — which is
    why circuit_width() and the simulator share one definition of width.
    """
    ops = [{"gate": "CNOT", "control": simulate_route.MAX_QUBITS, "target": 0}]

    res = client.post("/api/simulate/custom", json={"operations": ops, "shots": 10})

    assert res.status_code == 400


# ── rate limiting ───────────────────────────────────────────────────────────

def test_a_burst_is_eventually_refused(burst_client):
    ops = _bell()
    statuses = [
        burst_client.post("/api/simulate/custom", json={"operations": ops, "shots": 1}).status_code
        for _ in range(simulate_route.SIMULATE_RATE_LIMIT + 5)
    ]

    assert 429 in statuses
    # Exact, because burst_client's window is too long to refill a whole token
    # while this loop runs. See the fixture.
    assert statuses.count(200) == simulate_route.SIMULATE_RATE_LIMIT


def test_a_refusal_says_when_to_come_back(client):
    ops = _bell()
    res = None
    for _ in range(simulate_route.SIMULATE_RATE_LIMIT + 5):
        res = client.post("/api/simulate/custom", json={"operations": ops, "shots": 1})
        if res.status_code == 429:
            break

    assert res.status_code == 429
    assert "Retry-After" in res.headers


# ── failures do not leak internals ──────────────────────────────────────────

def test_a_broken_circuit_does_not_return_the_internal_error(client):
    res = client.post("/api/simulate/custom",
                      json={"operations": [{"gate": "NOT_A_REAL_GATE", "target": 0}], "shots": 10})

    assert res.status_code == 400
    detail = res.json()["detail"]
    # Whatever the simulator said, the caller gets one sentence — not a
    # traceback, a module path, or a library's internal vocabulary.
    assert detail == "Could not simulate this circuit. Check the gates and qubit indices."


def test_an_unknown_lesson_is_a_plain_404(client):
    res = client.get("/api/simulate/definitely_not_a_lesson")

    assert res.status_code == 404
    assert res.json()["detail"] == "Lesson not found"
