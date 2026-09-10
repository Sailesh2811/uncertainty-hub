"""
The security contract for /api/circuits: a circuit may only be read or removed
by the user who owns it.

Same reasoning as test_saved_code_auth.py. db.py builds its Supabase client
from the service_role key, which bypasses RLS entirely, so the
`.eq("user_id", ...)` filter in the route is the only thing scoping a query to
its owner on this path. These assert both halves: authentication is required,
and the owner filter is actually applied.
"""

from conftest import patch_db, resolve
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.routes.saved_circuits import (
    MAX_CIRCUIT_BYTES,
    SaveCircuitRequest,
    delete_circuit,
    list_circuits,
    save_circuit,
)


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
OWNER = SimpleNamespace(id="11111111-1111-1111-1111-111111111111",
                        email="owner@example.com")

PORTABLE = {"n": 2, "i": ["|0>", "|0>"], "g": []}


class FakeQuery:
    """
    Records the .eq() filters and the row handed to upsert, so a test can
    assert the owner scope was applied and the stored user_id came from the
    token rather than from the request body.
    """

    def __init__(self, data):
        self.data = data
        self.filters = {}
        self.upserted = None
        self.on_conflict = None
        self.ordered = None

    def select(self, _cols):
        return self

    def delete(self):
        return self

    def upsert(self, row, on_conflict=None):
        self.upserted = row
        self.on_conflict = on_conflict
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def order(self, column, desc=False):
        self.ordered = (column, desc)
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
    return patch_db("saved_circuits", table=query)


# ── authentication ──────────────────────────────────────────────────────────

def test_list_rejects_unauthenticated_request():
    """No bearer token: 401 before the database is touched at all."""
    with _table(FakeQuery([])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(list_circuits(DummyRequest()))

    assert exc.value.status_code == 401
    table.assert_not_called()


def test_save_rejects_unauthenticated_request():
    with _table(FakeQuery([{"id": "c1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(save_circuit(
                DummyRequest(), SaveCircuitRequest(name="Bell", circuit=PORTABLE),
            ))

    assert exc.value.status_code == 401
    table.assert_not_called()


def test_delete_rejects_unauthenticated_request():
    with _table(FakeQuery([{"id": "c1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(delete_circuit(DummyRequest(), "c1"))

    assert exc.value.status_code == 401
    table.assert_not_called()


def test_delete_rejects_invalid_token():
    with patch(
        "app.auth.verify_access_token",
        side_effect=HTTPException(status_code=401, detail="Invalid authentication token"),
    ):
        with pytest.raises(HTTPException) as exc:
            resolve(delete_circuit(DummyRequest(AUTHED), "c1"))

    assert exc.value.status_code == 401


# ── ownership scoping ───────────────────────────────────────────────────────

def test_list_scopes_the_query_to_the_owner():
    query = FakeQuery([])
    with _authenticated(), _table(query):
        resolve(list_circuits(DummyRequest(AUTHED)))

    assert query.filters == {"user_id": OWNER.id}


def test_delete_scopes_the_query_to_the_owner():
    query = FakeQuery([{"id": "c1"}])
    with _authenticated(), _table(query):
        result = resolve(delete_circuit(DummyRequest(AUTHED), "c1"))

    assert result == {"status": "ok"}
    assert query.filters == {"id": "c1", "user_id": OWNER.id}


def test_delete_reports_someone_elses_circuit_as_missing():
    """
    Zero affected rows covers both "no such circuit" and "not yours". They
    collapse into one 404 on purpose: a distinct 403 would confirm the id
    exists to a caller probing for it.
    """
    with _authenticated(), _table(FakeQuery([])):
        with pytest.raises(HTTPException) as exc:
            resolve(delete_circuit(DummyRequest(AUTHED), "someone-elses"))

    assert exc.value.status_code == 404


def test_save_takes_the_owner_from_the_token_not_the_body():
    query = FakeQuery([{"id": "c1"}])
    with _authenticated(), _table(query):
        result = resolve(save_circuit(
            DummyRequest(AUTHED), SaveCircuitRequest(name="  Bell  ", circuit=PORTABLE),
        ))

    assert result == {"status": "ok", "id": "c1"}
    assert query.upserted["user_id"] == OWNER.id
    # Saving under an existing name overwrites rather than duplicating.
    assert query.on_conflict == "user_id,name"
    assert query.upserted["name"] == "Bell"


# ── input bounds ────────────────────────────────────────────────────────────

def test_save_refuses_an_oversized_circuit_before_the_database():
    huge = {"n": 2, "i": ["|0>", "|0>"], "g": [{"t": "H", "tg": [0]}] * MAX_CIRCUIT_BYTES}
    with _authenticated(), _table(FakeQuery([{"id": "c1"}])) as table:
        with pytest.raises(HTTPException) as exc:
            resolve(save_circuit(
                DummyRequest(AUTHED), SaveCircuitRequest(name="Huge", circuit=huge),
            ))

    assert exc.value.status_code == 413
    table.assert_not_called()


def test_save_refuses_a_blank_name():
    with pytest.raises(Exception):
        SaveCircuitRequest(name="", circuit=PORTABLE)
