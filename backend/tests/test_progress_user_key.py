"""
The join key for progress, quiz scores and snippets is the auth uid.

This is a data-integrity contract, not a style preference. These tables used to
key on user_email, and Supabase lets a user change their address — at which
point every row keyed to the old one is orphaned: the user opens the app, sees
zero completed lessons and an empty snippet list, and nothing errors anywhere.
auth uid is immutable for the life of the account, so these tests pin two
things: the routes write and filter on it, and they never write the email.
"""

import asyncio
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.routes.progress import (
    ProgressRequest,
    QuizScoreRequest,
    get_progress,
    get_quiz_scores,
    mark_lesson,
    submit_quiz,
)
from app.routes.saved_code import SaveCodeRequest, save_code


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
UID = "11111111-1111-1111-1111-111111111111"
OWNER = SimpleNamespace(id=UID, email="owner@example.com")
# The same account after the user changes their address in account settings.
OWNER_RENAMED = SimpleNamespace(id=UID, email="new-address@example.com")


class FakeQuery:
    """Records what a supabase-py chain was asked to write and filter on."""

    def __init__(self, data=None):
        self.data = data if data is not None else [{"id": "row-1"}]
        self.filters = {}
        self.payload = None
        self.on_conflict = None

    def insert(self, payload):
        self.payload = payload
        return self

    def upsert(self, payload, on_conflict=None):
        self.payload = payload
        self.on_conflict = on_conflict
        return self

    def select(self, *_args, **_kwargs):
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def order(self, *_args, **_kwargs):
        return self

    def execute(self):
        return SimpleNamespace(data=self.data)


def _authenticated(user=OWNER):
    return patch("app.auth.supabase.auth.get_user",
                 return_value=SimpleNamespace(user=user))


def _table(module, query):
    return patch(f"app.routes.{module}.supabase.table", return_value=query)


# ── writes carry the uid, not the email ─────────────────────────────────────

@pytest.mark.parametrize("module, call, query_data", [
    ("progress",
     lambda: mark_lesson(DummyRequest(AUTHED), ProgressRequest(lesson_id="qubits")),
     [{"id": 1}]),
    ("progress",
     lambda: submit_quiz(DummyRequest(AUTHED),
                         QuizScoreRequest(lesson_id="qubits", score=3, total=5)),
     [{"id": 1}]),
    ("saved_code",
     lambda: save_code(DummyRequest(AUTHED),
                       SaveCodeRequest(title="t", code="print(1)")),
     [{"id": "s1"}]),
])
def test_writes_are_keyed_by_uid_and_never_by_email(module, call, query_data):
    query = FakeQuery(query_data)
    with _authenticated(), _table(module, query):
        asyncio.run(call())

    assert query.payload["user_id"] == UID
    # Not merely "uid is also present": leaving the email behind would keep a
    # column alive that migration 005 drops, so every write would start failing.
    assert "user_email" not in query.payload


def test_the_upsert_conflict_target_matches_the_unique_constraint():
    """
    ON CONFLICT names a constraint by column list. If this drifts from the
    (user_id, lesson_id) index created in migration 004/005, every re-visit of
    an already completed lesson raises instead of being a no-op.
    """
    query = FakeQuery([{"id": 1}])
    with _authenticated(), _table("progress", query):
        asyncio.run(mark_lesson(DummyRequest(AUTHED),
                                ProgressRequest(lesson_id="qubits")))

    assert query.on_conflict == "user_id,lesson_id"


# ── reads are scoped by the uid ─────────────────────────────────────────────

@pytest.mark.parametrize("module, call, query_data", [
    ("progress", lambda: get_progress(DummyRequest(AUTHED)), []),
    ("progress", lambda: get_quiz_scores(DummyRequest(AUTHED)), []),
])
def test_reads_are_scoped_by_uid(module, call, query_data):
    query = FakeQuery(query_data)
    with _authenticated(), _table(module, query):
        asyncio.run(call())

    assert query.filters == {"user_id": UID}


def test_changing_the_email_does_not_change_which_rows_are_returned():
    """
    The regression this migration exists to prevent, stated directly: the same
    account with a different address must resolve to the same rows.
    """
    before = FakeQuery([])
    with _authenticated(OWNER), _table("progress", before):
        asyncio.run(get_progress(DummyRequest(AUTHED)))

    after = FakeQuery([])
    with _authenticated(OWNER_RENAMED), _table("progress", after):
        asyncio.run(get_progress(DummyRequest(AUTHED)))

    assert before.filters == after.filters == {"user_id": UID}
