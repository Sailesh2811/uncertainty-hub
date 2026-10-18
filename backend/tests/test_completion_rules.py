"""
What it takes to complete a lesson.

Two rules, and the server owns both:

  * quiz tracks complete on a knowledge check scoring >= PASS_MARK, graded
    here from the options the reader chose (the client never sends a score)
  * the research track completes on reading to the end

The tests that matter most here are the negative ones. If /progress/explored
accepted any lesson id, a client could complete the whole course with a loop
over the roster and never answer a question — so "the route refuses a
quiz-track lesson" is the security property, not a nicety.
"""

from conftest import patch_db, resolve
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.routes.progress import (
    PASS_MARK,
    ExploredRequest,
    QuizSubmitRequest,
    mark_explored,
    submit_quiz,
)
from app.services.lesson_content import load_lesson, public_lesson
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
    return patch("app.auth.verify_access_token", return_value=OWNER)


def _run(coro_fn):
    # Reads go through user_db, writes through service_db (0018: users cannot
    # write lesson_progress or quiz_scores); both land in the same recorder.
    tables = RecordingTables()
    with _authenticated(), patch_db("progress", tables=tables),             patch("app.routes.progress.service_db", return_value=SimpleNamespace(table=tables)):
        result = resolve(coro_fn())
    return result, tables


def _quiz(lesson_id=BEGINNER):
    return load_lesson(lesson_id)["quiz"]


def _answers(right, lesson_id=BEGINNER):
    """The first `right` questions answered correctly, the rest wrongly."""
    out = []
    for i, q in enumerate(_quiz(lesson_id)):
        wrong = next(o for o in q["options"] if o != q["answer"])
        out.append(q["answer"] if i < right else wrong)
    return out


def _submit(answers, lesson_id=BEGINNER):
    return _run(lambda: submit_quiz(
        DummyRequest(AUTHED), QuizSubmitRequest(lesson_id=lesson_id, answers=answers)))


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

def test_a_passing_attempt_completes_the_lesson():
    n = len(_quiz())
    result, tables = _submit(_answers(n))

    assert result["passed"] is True
    assert result["completed"] is True
    assert result["score"] == n and result["total"] == n
    completions = tables.to("lesson_progress")
    assert len(completions) == 1
    assert completions[0]["payload"]["source"] == "quiz"
    assert completions[0]["payload"]["lesson_id"] == BEGINNER
    assert completions[0]["payload"]["user_id"] == UID


def test_a_failing_attempt_records_the_score_but_no_completion():
    # The distinction the whole feature rests on: opening a lesson, or failing
    # its check, must not turn it green.
    result, tables = _submit(_answers(0))

    assert result["passed"] is False
    assert result["completed"] is False
    assert tables.to("lesson_progress") == []
    # The attempt is still stored, with the score the server counted.
    scores = tables.to("quiz_scores")
    assert len(scores) == 1
    assert scores[0]["payload"]["score"] == 0
    assert scores[0]["payload"]["total"] == len(_quiz())


def test_the_pass_mark_boundary_is_inclusive():
    import math
    n = len(_quiz())
    needed = math.ceil(PASS_MARK * n - 1e-9)

    exactly, tables = _submit(_answers(needed))
    assert exactly["passed"] is True
    assert len(tables.to("lesson_progress")) == 1

    just_under, tables = _submit(_answers(needed - 1))
    assert just_under["passed"] is False
    assert tables.to("lesson_progress") == []


def test_the_request_carries_no_score_to_trust():
    # The old request took {score, total} from the client, which passed every
    # lesson with one POST. Those fields are not part of the model now.
    assert set(QuizSubmitRequest.model_fields) == {"lesson_id", "answers"}


def test_unanswered_and_unknown_options_score_nothing():
    n = len(_quiz())
    result, _ = _submit([None] * n)
    assert result["score"] == 0
    result, _ = _submit(["not an option"] * n)
    assert result["score"] == 0
    result, _ = _submit([])  # a short list counts the rest as unanswered
    assert result["score"] == 0


def test_more_answers_than_questions_is_a_400():
    with pytest.raises(HTTPException) as exc:
        _submit(_answers(len(_quiz())) + ["extra"])
    assert exc.value.status_code == 400


def test_answers_and_explanations_come_back_only_after_the_attempt():
    result, _ = _submit(_answers(0))
    quiz = _quiz()
    assert [r["answer"] for r in result["results"]] == [q["answer"] for q in quiz]
    assert all(r["correct"] is False for r in result["results"])


def test_the_lesson_payload_carries_no_answers():
    lesson = load_lesson(BEGINNER)
    public = public_lesson(lesson)
    assert public["quiz"], "the questions themselves still go out"
    for q in public["quiz"]:
        assert set(q) == {"question", "options"}
    # The cached copy every grader reads is untouched.
    assert "answer" in load_lesson(BEGINNER)["quiz"][0]


def test_a_quiz_for_an_unknown_lesson_is_a_404():
    with pytest.raises(HTTPException) as exc:
        _submit([], lesson_id="nope")
    assert exc.value.status_code == 404


def test_a_research_lesson_has_no_quiz_to_submit():
    with pytest.raises(HTTPException) as exc:
        _submit([], lesson_id=RESEARCH)
    assert exc.value.status_code == 409


def test_passing_twice_is_an_upsert_not_a_duplicate():
    _, tables = _submit(_answers(len(_quiz())))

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
    with _authenticated(), patch_db("progress", tables=tables),             patch("app.routes.progress.service_db", return_value=SimpleNamespace(table=tables)):
        with pytest.raises(HTTPException):
            resolve(mark_explored(
                DummyRequest(AUTHED), ExploredRequest(lesson_id=BEGINNER)))

    assert tables.writes == []
