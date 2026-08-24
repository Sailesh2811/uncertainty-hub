"""
Shared test helpers.

`resolve()` exists because the route handlers are a mix by design: the
database routes are plain `def` (supabase-py blocks, so FastAPI must run them
in its threadpool — see the note at the top of routes/progress.py), while
/api/execute is genuinely async. Call sites should not have to care which,
and rewriting every one of them when a handler's colour changes is churn that
tests nothing.

It is deliberately permissive, so `test_handler_colour.py` carries the actual
contract: it asserts the database handlers are *not* coroutine functions. That
is the assertion that fails loudly if someone reintroduces `async def` on a
blocking route, which is the regression this file would otherwise hide.
"""

import asyncio
import inspect


def resolve(result):
    """Return a handler's result, running it first if it is a coroutine."""
    if inspect.iscoroutine(result):
        return asyncio.run(result)
    return result
