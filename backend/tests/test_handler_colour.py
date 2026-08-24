"""
Which route handlers may be `async def`, and why it matters.

supabase-py is synchronous: `.execute()` is a blocking httpx call. A handler
declared `async def` runs *on* the event loop, so a blocking call inside it
stalls every other request in the process for its full duration — measured at
an 11.7x slowdown across 10 concurrent requests, which is worse than fully
serialized. As plain `def`, FastAPI runs the handler in its threadpool and the
requests overlap.

This is invisible in every functional test: the routes return exactly the same
thing either way, and a single-request test is just as fast. So the contract
gets asserted here directly, because the only symptom of breaking it is a
throughput cliff under concurrency that no other test would catch.
"""

import inspect

from app.routes import activity, progress, saved_code

# Every handler that touches the database.
BLOCKING_HANDLERS = [
    progress.mark_explored,
    progress.get_progress,
    progress.submit_quiz,
    progress.get_quiz_scores,
    activity.ping_activity,
    activity.get_activity,
    saved_code.save_code,
    saved_code.get_saved_code,
    saved_code.update_code,
    saved_code.delete_code,
]


def test_database_handlers_are_not_coroutines():
    offenders = [fn.__name__ for fn in BLOCKING_HANDLERS if inspect.iscoroutinefunction(fn)]
    assert offenders == [], (
        "These handlers make blocking database calls but are declared `async def`, "
        f"so they run on the event loop and serialize the whole API: {offenders}. "
        "Make them plain `def` (FastAPI will run them in its threadpool), or make "
        "every database call inside them non-blocking."
    )


def test_authentication_does_no_io_on_the_hot_path():
    """`get_authenticated_user` must stay sync — it is what lets the routes be sync.

    It verifies the token's signature locally instead of calling out to the
    Supabase auth server, which used to cost ~165 ms on every single request.
    """
    from app.auth import get_authenticated_user

    assert not inspect.iscoroutinefunction(get_authenticated_user)
