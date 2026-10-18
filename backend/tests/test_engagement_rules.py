"""
The two claims the engagement routes rest on.

  1. A badge is derived from the database, never from the request. The sync
     endpoint takes no body at all, and every rule reads public.user_stats. If
     that ever stops being true, a client can award itself the full set.

  2. An unknown project slug is refused. project_progress is keyed by a string
     that arrives in the URL, so without the roster check the table is a
     scratchpad anyone can write to.
"""

from contextlib import ExitStack
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from conftest import patch_db, resolve
from app.auth import AuthenticatedUser
from app.routes.engagement import sync_achievements
from app.routes.projects import (
    ProjectProgressRequest,
    get_project_progress,
    save_project_progress,
)
from app.services.achievements import RULES, evaluate_achievements

OWNER = AuthenticatedUser(id="00000000-0000-0000-0000-000000000001",
                          email="owner@example.com",
                          token="a.verified.token")
AUTHED = {"authorization": "Bearer a.verified.token"}


class DummyRequest:
    def __init__(self, headers):
        self.headers = headers


def _authenticated():
    return patch("app.auth.verify_access_token", return_value=OWNER)


class FakeQuery:
    """Enough of a PostgREST chain to record filters and return fixed rows."""

    def __init__(self, data):
        self.data = data
        self.written = None

    def select(self, *_a, **_k):
        return self

    def eq(self, *_a, **_k):
        return self

    def order(self, *_a, **_k):
        return self

    def upsert(self, payload, **_k):
        self.written = payload
        return self

    def execute(self):
        # PostgREST returns the affected rows as a list; an upsert of one row
        # comes back as a one-element list, not as the row itself.
        if self.written is None:
            return SimpleNamespace(data=self.data)
        rows = self.written if isinstance(self.written, list) else [self.written]
        return SimpleNamespace(data=rows)


# ── achievements are derived, not requested ────────────────────────────────

def test_every_rule_reads_only_stats_fields():
    """A rule that reached for anything but the stats row would raise here."""
    zeroes = {k: 0 for k in (
        "lessons_completed", "lessons_passed", "lessons_explored",
        "projects_completed", "projects_in_progress", "quiz_attempts",
        "quiz_passes", "notes_count", "achievements_earned",
        "active_days", "current_streak", "longest_streak", "xp",
    )}
    assert evaluate_achievements(zeroes) == []


def test_a_missing_stats_field_is_not_an_error():
    """A rule added ahead of the view column it reads must not 500 the sync."""
    assert evaluate_achievements({"lessons_completed": 1}) == ["first-lesson"]


def test_rules_award_exactly_what_the_numbers_justify():
    stats = {"lessons_completed": 5, "projects_completed": 1,
             "lessons_explored": 0, "notes_count": 0, "longest_streak": 3}
    earned = evaluate_achievements(stats)
    assert "first-lesson" in earned
    assert "five-lessons" in earned
    assert "first-project" in earned
    assert "three-day-streak" in earned
    # not yet
    assert "fifteen-lessons" not in earned
    assert "first-note" not in earned
    assert "week-streak" not in earned


def test_sync_awards_nothing_when_the_stats_do_not_justify_it():
    """The endpoint takes no body, so this is the only input there is."""
    stats = FakeQuery([{"lessons_completed": 0, "projects_completed": 0,
                        "notes_count": 0, "longest_streak": 0,
                        "lessons_explored": 0}])
    held = FakeQuery([])

    def tables(name):
        return {"user_stats": stats, "user_achievements": held}[name]

    with _authenticated(), patch_db("engagement", tables=tables):
        # service_db must not be reached at all when there is nothing to award
        with patch("app.routes.engagement.service_db") as service:
            out = resolve(sync_achievements(DummyRequest(AUTHED)))

    assert out["awarded"] == []
    service.assert_not_called()


def test_sync_writes_only_badges_the_user_does_not_hold():
    stats = FakeQuery([{"lessons_completed": 5, "projects_completed": 0,
                        "notes_count": 0, "longest_streak": 0,
                        "lessons_explored": 0}])
    held = FakeQuery([{"achievement_key": "first-lesson"}])
    written = FakeQuery([])

    def tables(name):
        return {"user_stats": stats, "user_achievements": held}[name]

    with _authenticated(), patch_db("engagement", tables=tables):
        with patch("app.routes.engagement.service_db",
                   return_value=SimpleNamespace(table=lambda _n: written)):
            out = resolve(sync_achievements(DummyRequest(AUTHED)))

    assert "five-lessons" in out["awarded"]
    assert "first-lesson" not in out["awarded"], "already held; must not be re-awarded"

    # and the write carries the uid from the token, never anything client-sent
    assert all(row["user_id"] == OWNER.id for row in written.written)


def test_no_rule_key_would_be_rejected_by_the_column_constraint():
    """user_achievements_key_shape: lowercase, 1-80 chars, [a-z0-9_-]."""
    import re
    shape = re.compile(r"^[a-z0-9][a-z0-9_-]{0,79}$")
    bad = [k for k in RULES if not shape.match(k)]
    assert not bad, f"these keys would be refused by the database: {bad}"


# ── projects are checked against the roster ────────────────────────────────

def _project_db(query):
    """Reads go through user_db, writes through service_db (0018 removed the
    user's write policy on project_progress). Both see the same fake query."""
    stack = ExitStack()
    reader = stack.enter_context(patch_db("projects", table=query))
    writer = stack.enter_context(patch(
        "app.routes.projects.service_db",
        return_value=SimpleNamespace(table=lambda _name: query)))
    return stack, reader, writer


def test_an_unknown_project_slug_is_refused_before_the_database():
    stack, db, writer = _project_db(FakeQuery([]))
    with _authenticated(), stack:
        with pytest.raises(HTTPException) as exc:
            resolve(save_project_progress(
                DummyRequest(AUTHED), "not-a-real-project",
                ProjectProgressRequest(code="print(1)")))

    assert exc.value.status_code == 404
    db.assert_not_called()
    writer.assert_not_called()


def test_a_known_project_slug_is_accepted():
    query = FakeQuery([{"project_slug": "bb84-quantum-key-distribution"}])
    stack, _reader, writer = _project_db(query)
    with _authenticated(), stack:
        out = resolve(save_project_progress(
            DummyRequest(AUTHED), "bb84-quantum-key-distribution",
            ProjectProgressRequest(completed=True)))

    assert out["status"] == "ok"
    writer.assert_called_once()
    assert query.written["user_id"] == OWNER.id
    assert query.written["status"] == "completed"
    # status and completed_at are one fact; the CHECK refuses them apart
    assert query.written["completed_at"] is not None


def test_completed_steps_are_deduplicated_and_bounded():
    query = FakeQuery([{}])
    stack, _reader, _writer = _project_db(query)
    with _authenticated(), stack:
        resolve(save_project_progress(
            DummyRequest(AUTHED), "bb84-quantum-key-distribution",
            ProjectProgressRequest(completed_steps=["a", "a", " b ", "", "c"])))

    assert query.written["completed_steps"] == ["a", "b", "c"]


def test_never_started_is_a_null_progress_not_a_404():
    """First open is the normal case, not a failure."""
    with _authenticated(), patch_db("projects", table=FakeQuery([])):
        out = resolve(get_project_progress(
            DummyRequest(AUTHED), "bb84-quantum-key-distribution"))

    assert out["progress"] is None
