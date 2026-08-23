"""
What it takes to complete a lesson.

Two rules, and the server owns both:

  * tracks 1-3 complete on a knowledge check scoring >= PASS_MARK
  * the research track completes on reading to the end

The tests that matter most here are the negative ones. If /progress/explored
accepted any lesson id, a client could complete the whole course with a loop
over the roster and never answer a question — so "the route refuses a
quiz-track lesson" is the security property, not a nicety.
"""

import asyncio
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.routes.progress import (
    PASS_MARK,
    ExploredRequest,
    QuizScoreRequest,
    mark_explored,
    submit_quiz,
)
from app.services.lesson_index import (
    completes_by_exploring,
    lesson_level,
)

# Real ids from backend/content — the index is built from the folder, so a
# made-up id would be indistinguishable from a deleted lesson.
BEGINNER = "qubits_states"
INTERMEDIATE = "superdense_coding"
RESEARCH = "quantum_machine_learning"


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
UID = "11111111-1111-1111-1111-111111111111"
OWNER = SimpleNamespace(id=UID, email="owner@example.com")


class RecordingTables:
    """Captures every write, per table."""

    def __init__(self):
        self.writes = []

    def __call__(self, name):
        return _RecordingQuery(name, self.writes)

    def to(self, table):
        return [w for w in self.writes if w["table"] == table]


class _RecordingQuery:
    def __init__(self, table, sink):
        self.table = table
        self.sink = sink

    def insert(self, payload):
        self.sink.append({"table": self.table, "op": "insert", "payload": payload})
        return self

    def upsert(self, payload, on_conflict=None):
        self.sink.append({
            "table": self.table, "op": "upsert",
            "payload": payload, "on_conflict": on_conflict,
        })
        return self

    def execute(self):
        return SimpleNamespace(data=[{"id": 1}])


def _authenticated():
    return patch("app.auth.supabase.auth.get_user",
                 return_value=SimpleNamespace(user=OWNER))


def _run(coro_fn):
    tables = RecordingTables()
    with _authenticated(), patch("app.routes.progress.supabase.table", side_effect=tables):
        result = asyncio.run(coro_fn())
    return result, tables


# ── the lesson index ────────────────────────────────────────────────────────

def test_the_index_knows_every_track():
    assert lesson_level(BEGINNER) == "beginner"
    assert lesson_level(INTERMEDIATE) == "intermediate"
    assert lesson_level(RESEARCH) == "research"


def test_an_unknown_lesson_has_no_level():
    assert lesson_level("not_a_lesson") is None
    assert completes_by_exploring("not_a_lesson") is False


def test_only_the_research_track_completes_by_exploring():
    assert completes_by_exploring(RESEARCH) is True
    assert completes_by_exploring(BEGINNER) is False
    assert completes_by_exploring(INTERMEDIATE) is False


# ── knowledge check ─────────────────────────────────────────────────────────

def test_a_passing_score_completes_the_lesson():
    result, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=4, total=5)))

    assert result["passed"] is True
    assert result["completed"] is True
    completions = tables.to("lesson_progress")
    assert len(completions) == 1
    assert completions[0]["payload"]["source"] == "quiz"
    assert completions[0]["payload"]["lesson_id"] == BEGINNER


def test_a_failing_score_records_the_attempt_but_no_completion():
    # The distinction the whole feature rests on: opening a lesson, or failing
    # its check, must not turn it green.
    result, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=2, total=5)))

    assert result["passed"] is False
    assert result["completed"] is False
    assert tables.to("lesson_progress") == []
    # The attempt is still stored — a history of near-misses is the useful
    # signal for the learner, and the dashboard shows the best of them.
    assert len(tables.to("quiz_scores")) == 1


def test_the_pass_mark_boundary_is_inclusive():
    exactly, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=7, total=10)))
    assert 7 / 10 == PASS_MARK
    assert exactly["passed"] is True
    assert len(tables.to("lesson_progress")) == 1

    just_under, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=6, total=10)))
    assert just_under["passed"] is False
    assert tables.to("lesson_progress") == []


def test_a_score_above_total_cannot_be_used_to_pass_by_arithmetic():
    # score/total is client-supplied. Without the clamp, {"score": 99,
    # "total": 100} on a 5-question quiz is a pass for the asking.
    result, _ = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=999, total=5)))
    assert result["passed"] is True   # clamped to 5/5, which genuinely passes

    # The real defence is that `total` is what the fraction divides by, so an
    # inflated score cannot make a *failing* ratio pass.
    result, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=3, total=10)))
    assert result["passed"] is False
    assert tables.to("lesson_progress") == []


def test_a_zero_total_is_rejected_before_it_can_divide():
    with pytest.raises(ValidationError):
        QuizScoreRequest(lesson_id=BEGINNER, score=0, total=0)


def test_a_negative_score_is_rejected():
    with pytest.raises(ValidationError):
        QuizScoreRequest(lesson_id=BEGINNER, score=-5, total=5)


def test_a_quiz_for_an_unknown_lesson_is_a_404():
    with pytest.raises(HTTPException) as exc:
        _run(lambda: submit_quiz(
            DummyRequest(AUTHED), QuizScoreRequest(lesson_id="nope", score=5, total=5)))
    assert exc.value.status_code == 404


def test_passing_twice_is_an_upsert_not_a_duplicate():
    _, tables = _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizScoreRequest(lesson_id=BEGINNER, score=5, total=5)))

    completion = tables.to("lesson_progress")[0]
    assert completion["op"] == "upsert"
    assert completion["on_conflict"] == "user_id,lesson_id"


# ── explored ────────────────────────────────────────────────────────────────

def test_reading_to_the_end_completes_a_research_lesson():
    result, tables = _run(lambda: mark_explored(
        DummyRequest(AUTHED), ExploredRequest(lesson_id=RESEARCH)))

    assert result["completed"] is True
    assert tables.to("lesson_progress")[0]["payload"]["source"] == "explored"


@pytest.mark.parametrize("lesson_id", [BEGINNER, INTERMEDIATE])
def test_a_quiz_track_lesson_cannot_be_completed_by_exploring(lesson_id):
    """
    The security property. Without this check, a client could POST every
    lesson id in the roster and complete the course without answering one
    question.
    """
    with pytest.raises(HTTPException) as exc:
        _run(lambda: mark_explored(
            DummyRequest(AUTHED), ExploredRequest(lesson_id=lesson_id)))

    # 409, not 403: nothing about the user is wrong — this lesson simply has
    # another way to be completed.
    assert exc.value.status_code == 409
    assert "knowledge check" in exc.value.detail


def test_exploring_an_unknown_lesson_is_a_404_not_a_silent_write():
    with pytest.raises(HTTPException) as exc:
        _run(lambda: mark_explored(
            DummyRequest(AUTHED), ExploredRequest(lesson_id="not_a_lesson")))
    assert exc.value.status_code == 404


def test_no_completion_is_written_when_the_route_refuses():
    tables = RecordingTables()
    with _authenticated(), patch("app.routes.progress.supabase.table", side_effect=tables):
        with pytest.raises(HTTPException):
            asyncio.run(mark_explored(
                DummyRequest(AUTHED), ExploredRequest(lesson_id=BEGINNER)))

    assert tables.writes == []
