"""
The join key for progress, quiz scores and snippets is the auth uid.

This is a data-integrity contract, not a style preference. These tables used to
key on user_email, and Supabase lets a user change their address — at which
point every row keyed to the old one is orphaned: the user opens the app, sees
zero completed lessons and an empty snippet list, and nothing errors anywhere.
auth uid is immutable for the life of the account, so these tests pin two
things: the routes write and filter on it, and they never write the email.
"""

import importlib
from contextlib import ExitStack, contextmanager

from conftest import patch_db, resolve
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.routes.activity import get_activity, ping_activity
from app.routes.progress import (
    ExploredRequest,
    QuizSubmitRequest,
    get_progress,
    get_quiz_scores,
    mark_explored,
    submit_quiz,
)
from app.routes.saved_code import SaveCodeRequest, save_code

RESEARCH_LESSON = "quantum_machine_learning"
QUIZ_LESSON = "qubits_states"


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

    def gte(self, column, value):
        self.filters[column] = value
        return self

    def order(self, *_args, **_kwargs):
        return self

    def execute(self):
        return SimpleNamespace(data=self.data)


class FakeTables:
    """One FakeQuery per table, so a route touching two is inspectable.

    submit_quiz writes to quiz_scores *and* lesson_progress in one request;
    handing both the same recorder would let the second write overwrite the
    evidence of the first.
    """

    def __init__(self, data=None):
        self._data = data if data is not None else [{"id": "row-1"}]
        self.tables = {}

    def __call__(self, name):
        if name not in self.tables:
            self.tables[name] = FakeQuery(list(self._data))
        return self.tables[name]

    def __getitem__(self, name):
        return self.tables[name]


def _authenticated(user=OWNER):
    return patch("app.auth.verify_access_token", return_value=user)


@contextmanager
def _table(module, tables):
    """Both clients a route may use. Since 0018 progress, quiz scores and login
    days are written as service_role, so writes go through service_db."""
    with ExitStack() as stack:
        stack.enter_context(patch_db(module, tables=tables))
        mod = importlib.import_module(f"app.routes.{module}")
        if hasattr(mod, "service_db"):
            stack.enter_context(patch.object(mod, "service_db", return_value=SimpleNamespace(table=tables)))
        yield


# ── writes carry the uid, not the email ─────────────────────────────────────

@pytest.mark.parametrize("module, call, written_table", [
    ("progress",
     lambda: mark_explored(DummyRequest(AUTHED),
                           ExploredRequest(lesson_id=RESEARCH_LESSON)),
     "lesson_progress"),
    ("progress",
     lambda: submit_quiz(DummyRequest(AUTHED),
                         QuizSubmitRequest(lesson_id=QUIZ_LESSON, answers=[])),
     "quiz_scores"),
    ("saved_code",
     lambda: save_code(DummyRequest(AUTHED),
                       SaveCodeRequest(title="t", code="print(1)")),
     "saved_code"),
    ("activity",
     lambda: ping_activity(DummyRequest(AUTHED)),
     "login_days"),
])
def test_writes_are_keyed_by_uid_and_never_by_email(module, call, written_table):
    tables = FakeTables()
    with _authenticated(), _table(module, tables):
        resolve(call())

    payload = tables[written_table].payload
    assert payload["user_id"] == UID
    # Not merely "uid is also present": leaving the email behind would keep a
    # column alive that migration 005 drops, so every write would start failing.
    assert "user_email" not in payload


@pytest.mark.parametrize("call, table, conflict", [
    (lambda: mark_explored(DummyRequest(AUTHED),
                           ExploredRequest(lesson_id=RESEARCH_LESSON)),
     "lesson_progress", "user_id,lesson_id"),
])
def test_the_upsert_conflict_target_matches_the_unique_constraint(call, table, conflict):
    """
    ON CONFLICT names a constraint by column list. If this drifts from the
    (user_id, lesson_id) index created in migration 004/005, every re-visit of
    an already completed lesson raises instead of being a no-op.
    """
    tables = FakeTables()
    with _authenticated(), _table("progress", tables):
        resolve(call())

    assert tables[table].on_conflict == conflict


def test_the_activity_upsert_is_idempotent_per_day():
    """The client pings on every app load; without this it would raise daily."""
    tables = FakeTables()
    with _authenticated(), _table("activity", tables):
        resolve(ping_activity(DummyRequest(AUTHED)))

    assert tables["login_days"].on_conflict == "user_id,day"


# ── reads are scoped by the uid ─────────────────────────────────────────────

@pytest.mark.parametrize("module, call", [
    ("progress", lambda: get_progress(DummyRequest(AUTHED))),
    ("progress", lambda: get_quiz_scores(DummyRequest(AUTHED))),
])
def test_reads_are_scoped_by_uid(module, call):
    tables = FakeTables([])
    with _authenticated(), _table(module, tables):
        resolve(call())

    filters = next(iter(tables.tables.values())).filters
    assert filters == {"user_id": UID}


def test_the_activity_read_is_scoped_by_uid_and_bounded_by_date():
    tables = FakeTables([])
    with _authenticated(), _table("activity", tables):
        resolve(get_activity(DummyRequest(AUTHED), days=30))

    filters = tables["login_days"].filters
    assert filters["user_id"] == UID
    # Unbounded, this would scan the user's entire history on every load.
    assert "day" in filters


def test_changing_the_email_does_not_change_which_rows_are_returned():
    """
    The regression this migration exists to prevent, stated directly: the same
    account with a different address must resolve to the same rows.
    """
    before = FakeTables([])
    with _authenticated(OWNER), _table("progress", before):
        resolve(get_progress(DummyRequest(AUTHED)))

    after = FakeTables([])
    with _authenticated(OWNER_RENAMED), _table("progress", after):
        resolve(get_progress(DummyRequest(AUTHED)))

    assert before["lesson_progress"].filters == after["lesson_progress"].filters
    assert before["lesson_progress"].filters == {"user_id": UID}
