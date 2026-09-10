"""
Server-side circuit simulation.

This endpoint is open to signed-out visitors on purpose: the lesson simulators
run inside lessons, and `lib/access.js` gives an unauthenticated reader nine
free ones. Requiring a token here would break the free tier, so the endpoint is
bounded rather than gated — the caller is identified when they happen to
present a valid token, and by IP when they do not.

The bounds exist because a statevector costs 2**n. Measured on a dev machine:

      qubits    time      response
       5        1.2 ms      1.9 KB     <- the widest circuit any lesson ships
      10        3.2 ms     73.1 KB
      12       13.7 ms    310.1 KB     <- MAX_QUBITS
      16      198.1 ms   5408.1 KB
      18      972.0 ms      (~21 MB)

and shots scale the same way on the stim path: 5,000,000 shots took 7.6 s.
Unbounded, a single POST could hold a core and return tens of megabytes.

The ceilings below sit well above anything the app actually asks for. Across
all 26 lesson JSONs the maximum is 5 qubits, 1000 shots and 12 operations; the
most demanding interactive caller is the VQA lab, capped by its own UI at 4
qubits and depth 5. Anything wider belongs in the browser simulator
(`lib/quantum/simulator.js`), which is where the beginner labs already run.

Lesson content comes from `services/lesson_content.py`, which caches it; this
route used to probe up to four folders with `os.path.exists` and re-parse the
file on every request.
"""

import logging
import os

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from typing import List, Dict, Any

from app.auth import get_optional_user
from app.services.lesson_content import load_lesson
from app.services.rate_limit import ConcurrencyLimiter, RateLimiter
from app.simulator.stim_simulator import StimSimulator, circuit_width

logger = logging.getLogger(__name__)

router = APIRouter()

# All tunable at deploy time, in the same style as execute.py.
MAX_QUBITS = int(os.environ.get("SIMULATE_MAX_QUBITS", "12"))
MAX_SHOTS = int(os.environ.get("SIMULATE_MAX_SHOTS", "20000"))
MAX_OPERATIONS = int(os.environ.get("SIMULATE_MAX_OPERATIONS", "512"))

SIMULATE_RATE_LIMIT = int(os.environ.get("SIMULATE_RATE_LIMIT", "120"))
SIMULATE_RATE_WINDOW = float(os.environ.get("SIMULATE_RATE_WINDOW", "60"))
SIMULATE_MAX_CONCURRENT = int(os.environ.get("SIMULATE_MAX_CONCURRENT", "4"))

# Same per-process caveat as execute.py's limiters: these bound one uvicorn
# worker. See the note at the top of services/rate_limit.py.
_rate_limiter = RateLimiter(capacity=SIMULATE_RATE_LIMIT, window_seconds=SIMULATE_RATE_WINDOW)
_concurrency_limiter = ConcurrencyLimiter(max_concurrent=SIMULATE_MAX_CONCURRENT)


class CustomSimulationRequest(BaseModel):
    # Bounded by pydantic so an oversized request is rejected at the door with
    # a 422, before any of it reaches the simulator.
    operations: List[Dict[str, Any]] = Field(max_length=MAX_OPERATIONS)
    shots: int = Field(default=1000, ge=1, le=MAX_SHOTS)


def _limit_key(request: Request) -> str:
    """Who to charge this request to.

    A signed-in caller is keyed by uid, so their budget follows them across
    devices and is not shared with everyone behind the same NAT. Everyone else
    is keyed by peer address.

    Note this reads the socket peer, not X-Forwarded-For. Behind a proxy that
    collapses every anonymous caller onto one bucket, which is the safe
    direction to be wrong in — trusting a forwarded header the client can set
    would let one caller mint unlimited buckets and defeat the limit entirely.
    If this deploys behind a trusted proxy, resolve the real IP there (or with
    uvicorn's --proxy-headers and a trusted-hosts list) rather than here.
    """
    user = get_optional_user(request)
    if user is not None:
        return f"user:{user.id}"

    client = request.client
    return f"ip:{client.host if client else 'unknown'}"


async def _guard(request: Request) -> str:
    """Apply the rate limit, returning the key the caller must later release."""
    key = _limit_key(request)

    allowed, retry_after = await _rate_limiter.take(key)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many simulations. Wait a moment and try again.",
            headers={"Retry-After": str(max(1, int(retry_after) + 1))},
        )

    if not await _concurrency_limiter.acquire(key):
        raise HTTPException(
            status_code=429,
            detail=f"You already have {SIMULATE_MAX_CONCURRENT} simulations running.",
            headers={"Retry-After": "2"},
        )

    return key


def _check_width(operations) -> None:
    width = circuit_width(operations)
    if width > MAX_QUBITS:
        # 400, not 422: the payload is well-formed, it just asks for more than
        # this endpoint will do. The message names the ceiling so the caller
        # can act on it rather than guessing.
        raise HTTPException(
            status_code=400,
            detail=(
                f"Circuit uses {width} qubits; this endpoint simulates at most "
                f"{MAX_QUBITS}. Run wider circuits in the browser simulator."
            ),
        )


async def _simulate(operations, shots):
    """Run the simulation off the event loop.

    The work is CPU-bound and can take hundreds of milliseconds at the top of
    the allowed range, which is long enough to stall every other request in the
    process if it runs on the loop.
    """
    try:
        return await run_in_threadpool(StimSimulator().run, operations, shots=shots)
    except Exception:
        # The simulator raises on malformed operations, unsupported gates and
        # inconsistent qubit indices. Its message names internals, so it goes
        # to the log; the caller gets a sentence they can act on. Same policy
        # as services/db_errors.py.
        logger.exception("Simulation failed")
        raise HTTPException(
            status_code=400,
            detail="Could not simulate this circuit. Check the gates and qubit indices.",
        )


@router.post("/simulate/custom")
async def simulate_custom(request: Request, req: CustomSimulationRequest):
    if not req.operations:
        return {"topic": "custom", "message": "No simulation block found", "result": None}

    _check_width(req.operations)

    key = await _guard(request)
    try:
        result = await _simulate(req.operations, req.shots)
    finally:
        await _concurrency_limiter.release(key)

    return {
        "topic": "custom",
        "level": "custom",
        "operations": req.operations,
        "result": result,
    }


@router.get("/simulate/{topic}")
async def simulate(request: Request, topic: str):
    try:
        data = load_lesson(topic)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Lesson not found")

    simulation = data.get("simulation", {})
    operations = simulation.get("operations", [])
    shots = simulation.get("shots", 1000)

    if not operations:
        return {"topic": topic, "message": "No simulation block found", "result": None}

    # Lesson content is ours, not the caller's, so its circuits are not
    # bounds-checked — but the run is still rate-limited, because the cost to
    # the server of replaying one in a loop is the same either way.
    key = await _guard(request)
    try:
        result = await _simulate(operations, shots)
    finally:
        await _concurrency_limiter.release(key)

    return {
        "topic": topic,
        "level": data.get("level"),
        "operations": operations,
        "result": result,
    }
