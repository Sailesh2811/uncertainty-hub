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
from types import SimpleNamespace
from unittest.mock import patch

import pytest


@pytest.fixture(autouse=True)
def _no_live_payment_keys(monkeypatch):
    """Start every test with billing off, whatever backend/.env holds.

    app/db.py calls load_dotenv(), so a developer's real Razorpay keys reach
    the test process and switch metering on inside routes whose tests fake
    the database with no token. Tests that want billing on set the keys
    themselves (test_billing.py), after this has run.
    """
    for name in ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
                 "RAZORPAY_PLAN_MONTHLY", "RAZORPAY_PLAN_YEARLY"):
        monkeypatch.delenv(name, raising=False)


@pytest.fixture(autouse=True)
def _no_suspension_refresh(monkeypatch):
    """No test reaches the database for the suspended-account list.

    get_authenticated_user consults services/suspension.py on every call, and
    a stale list starts a thread that queries profiles as service_role. Tests
    start with nobody suspended; test_suspension.py drives the list itself.
    """
    from app.services import suspension

    monkeypatch.setattr(suspension, "_maybe_refresh", lambda: None)
    monkeypatch.setattr(suspension, "_ids", frozenset())


def resolve(result):
    """Return a handler's result, running it first if it is a coroutine."""
    if inspect.iscoroutine(result):
        return asyncio.run(result)
    return result


def patch_db(module, *, table=None, tables=None):
    """Patch a route module's `user_db` so its queries hit a fake client.

    Routes call `user_db(user).table(name)` — the client is built per request
    from the caller's access token (see app/db.py), so there is no module-level
    client to patch any more. This stands in for the factory and hands back
    something with a `.table`.

    Pass `table` for one query object whatever the table name, or `tables` for a
    callable/side-effect that picks a query per name.
    """
    if (table is None) == (tables is None):
        raise TypeError("pass exactly one of table= or tables=")

    if tables is not None:
        fake_table = tables if callable(tables) else (lambda name: tables[name])
    else:
        fake_table = lambda _name: table  # noqa: E731

    return patch(f"app.routes.{module}.user_db",
                 return_value=SimpleNamespace(table=fake_table))
