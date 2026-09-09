"""
The security contract for /api/code/{id}: a snippet may only be mutated by the
user who owns it.

This matters more here than the bearer check alone suggests. db.py builds its
Supabase client from the service_role key, which bypasses RLS entirely, so the
`.eq("user_id", ...)` filter in the route is the only thing scoping a write
to its owner. These tests assert both halves: authentication is required, and
the owner filter is actually applied to the query.
"""

from conftest import patch_db, resolve
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.routes.saved_code import (
    UpdateCodeRequest,
    delete_code,
    update_code,
)


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
OWNER = SimpleNamespace(id="11111111-1111-1111-1111-111111111111",
                       email="owner@example.com")


class FakeQuery:
    """
    Records the .eq() filters applied to a supabase-py query chain so a test
    can assert the owner scope was included, and returns a configurable
    `data` payload to stand in for the affected rows.
    """

    def __init__(self, data):
        self.data = data
        self.filters = {}

    def update(self, _updates):
        return self

    def delete(self):
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def execute(self):
        return SimpleNamespace(data=self.data)


def _authenticated():
    return patch("app.auth.verify_access_token", return_value=OWNER)


# The routes build a PostgREST client per request from the caller's token, so
# there is no module-level client to patch. patch_db stands in for that factory;
# asserting it was never called is a stronger claim than the old one — it says
# no database client was even constructed, let alone queried.
def _table(query):
    return patch_db("saved_code", table=query)


# ── authentication ──────────────────────────────────────────────────────────

def test_update_rejects_unauthenticated_request():
    """No bearer token: 401 before the database is touched at all."""
    with _table(FakeQuery([{"id": "s1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(update_code(
                DummyRequest(), "s1", UpdateCodeRequest(code="print(1)"),
            ))

    assert exc.value.status_code == 401
    table.assert_not_called()


def test_delete_rejects_unauthenticated_request():
    with _table(FakeQuery([{"id": "s1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(delete_code(DummyRequest(), "s1"))

    assert exc.value.status_code == 401
    table.assert_not_called()


def test_update_rejects_invalid_token():
    with patch("app.auth.verify_access_token", side_effect=HTTPException(status_code=401, detail="Invalid authentication token")):
        with pytest.raises(HTTPException) as exc:
            resolve(update_code(
                DummyRequest(AUTHED), "s1", UpdateCodeRequest(code="print(1)"),
            ))

    assert exc.value.status_code == 401


# ── ownership scoping ───────────────────────────────────────────────────────

def test_update_scopes_the_query_to_the_owner():
    query = FakeQuery([{"id": "s1"}])
    with _authenticated(), _table(query):
        result = resolve(update_code(
            DummyRequest(AUTHED), "s1", UpdateCodeRequest(title="Renamed"),
        ))

    assert result == {"status": "ok"}
    assert query.filters == {"id": "s1", "user_id": OWNER.id}


def test_delete_scopes_the_query_to_the_owner():
    query = FakeQuery([{"id": "s1"}])
    with _authenticated(), _table(query):
        result = resolve(delete_code(DummyRequest(AUTHED), "s1"))

    assert result == {"status": "ok"}
    assert query.filters == {"id": "s1", "user_id": OWNER.id}


def test_update_of_another_users_snippet_is_a_404():
    """
    The owner filter matches nothing, so the update affects zero rows. The
    route must surface that as 404 rather than reporting success — and must
    not distinguish it from a missing id, which would confirm the snippet
    exists to a caller probing for one.
    """
    with _authenticated(), _table(FakeQuery([])):
        with pytest.raises(HTTPException) as exc:
            resolve(update_code(
                DummyRequest(AUTHED), "someone-elses-id",
                UpdateCodeRequest(code="pwned"),
            ))

    assert exc.value.status_code == 404


def test_delete_of_another_users_snippet_is_a_404():
    with _authenticated(), _table(FakeQuery([])):
        with pytest.raises(HTTPException) as exc:
            resolve(delete_code(DummyRequest(AUTHED), "someone-elses-id"))

    assert exc.value.status_code == 404


def test_empty_update_is_rejected_before_the_database():
    with _authenticated(), _table(FakeQuery([{"id": "s1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(update_code(
                DummyRequest(AUTHED), "s1", UpdateCodeRequest(),
            ))

    assert exc.value.status_code == 400
    table.assert_not_called()
