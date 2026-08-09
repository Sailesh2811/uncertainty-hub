"""
Token-bucket rate limiting for expensive endpoints.

Scope and honesty about it: this limiter lives in the process, so it bounds one
uvicorn worker. That is the right shape for the current single-process
deployment and it is what stops a single account from monopolising the
executor pool. If this is ever scaled to multiple workers or replicas, the
bucket store must move to Redis (or an edge/WAF limiter must sit in front) —
otherwise the effective limit multiplies by the replica count. The interface
here is deliberately narrow so that swap is a one-file change.
"""

import asyncio
import time
from dataclasses import dataclass, field


@dataclass
class _Bucket:
    tokens: float
    updated_at: float


@dataclass
class RateLimiter:
    """
    Classic token bucket: `capacity` requests may burst, refilling at
    `capacity / window_seconds` per second.

    Buckets are pruned lazily on write so an idle key cannot leak memory —
    the dict is bounded by the number of *active* keys, not lifetime keys.
    """

    capacity: int
    window_seconds: float
    _buckets: dict[str, _Bucket] = field(default_factory=dict)
    _lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    _last_prune: float = 0.0

    @property
    def _refill_rate(self) -> float:
        return self.capacity / self.window_seconds

    async def take(self, key: str) -> tuple[bool, float]:
        """
        Consume one token for `key`.

        Returns (allowed, retry_after_seconds). `retry_after_seconds` is 0 when
        allowed, and otherwise the wait until one token is available.
        """
        now = time.monotonic()
        async with self._lock:
            self._prune(now)

            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = _Bucket(tokens=float(self.capacity), updated_at=now)
                self._buckets[key] = bucket
            else:
                elapsed = now - bucket.updated_at
                bucket.tokens = min(
                    float(self.capacity),
                    bucket.tokens + elapsed * self._refill_rate,
                )
                bucket.updated_at = now

            if bucket.tokens >= 1.0:
                bucket.tokens -= 1.0
                return True, 0.0

            deficit = 1.0 - bucket.tokens
            return False, deficit / self._refill_rate

    def _prune(self, now: float) -> None:
        # A bucket that has had time to refill completely is indistinguishable
        # from a fresh one, so it can be dropped.
        if now - self._last_prune < self.window_seconds:
            return
        self._last_prune = now
        stale = now - self.window_seconds
        for key in [k for k, b in self._buckets.items() if b.updated_at < stale]:
            del self._buckets[key]


class ConcurrencyLimiter:
    """
    Caps simultaneous in-flight jobs per key. The rate limiter bounds requests
    over time; this bounds them at an instant, which is what actually keeps one
    account from occupying every worker in the pool while others wait.
    """

    def __init__(self, max_concurrent: int):
        self.max_concurrent = max_concurrent
        self._active: dict[str, int] = {}
        self._lock = asyncio.Lock()

    async def acquire(self, key: str) -> bool:
        async with self._lock:
            current = self._active.get(key, 0)
            if current >= self.max_concurrent:
                return False
            self._active[key] = current + 1
            return True

    async def release(self, key: str) -> None:
        async with self._lock:
            current = self._active.get(key, 0) - 1
            if current > 0:
                self._active[key] = current
            else:
                self._active.pop(key, None)
