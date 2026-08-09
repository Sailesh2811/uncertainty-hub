import asyncio

from app.services.rate_limit import RateLimiter, ConcurrencyLimiter


def test_allows_up_to_capacity_then_refuses():
    limiter = RateLimiter(capacity=3, window_seconds=60)

    async def run():
        results = [await limiter.take("user-1") for _ in range(4)]
        return results

    results = asyncio.run(run())
    assert [allowed for allowed, _ in results] == [True, True, True, False]
    # The refusal must tell the caller how long to wait.
    assert results[-1][1] > 0


def test_buckets_are_per_key():
    limiter = RateLimiter(capacity=1, window_seconds=60)

    async def run():
        first, _ = await limiter.take("user-1")
        second, _ = await limiter.take("user-1")
        other, _ = await limiter.take("user-2")
        return first, second, other

    first, second, other = asyncio.run(run())
    assert (first, second, other) == (True, False, True)


def test_tokens_refill_over_time():
    # A 4-token/1s bucket refills one token every 250ms.
    limiter = RateLimiter(capacity=4, window_seconds=1)

    async def run():
        for _ in range(4):
            await limiter.take("user-1")
        exhausted, _ = await limiter.take("user-1")
        await asyncio.sleep(0.35)
        recovered, _ = await limiter.take("user-1")
        return exhausted, recovered

    exhausted, recovered = asyncio.run(run())
    assert exhausted is False
    assert recovered is True


def test_idle_buckets_are_pruned():
    limiter = RateLimiter(capacity=2, window_seconds=0.05)

    async def run():
        await limiter.take("user-1")
        await asyncio.sleep(0.12)
        # Any take triggers the lazy prune; the stale key must not survive it.
        await limiter.take("user-2")
        return set(limiter._buckets)

    assert asyncio.run(run()) == {"user-2"}


def test_concurrency_cap_and_release():
    limiter = ConcurrencyLimiter(max_concurrent=2)

    async def run():
        a = await limiter.acquire("user-1")
        b = await limiter.acquire("user-1")
        c = await limiter.acquire("user-1")
        # A different user is unaffected by user-1 saturating their slots.
        other = await limiter.acquire("user-2")
        await limiter.release("user-1")
        d = await limiter.acquire("user-1")
        return a, b, c, other, d

    assert asyncio.run(run()) == (True, True, False, True, True)


def test_release_drops_the_key_when_it_hits_zero():
    limiter = ConcurrencyLimiter(max_concurrent=1)

    async def run():
        await limiter.acquire("user-1")
        await limiter.release("user-1")
        return dict(limiter._active)

    assert asyncio.run(run()) == {}
