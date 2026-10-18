"""
The Daily Five rules: what is asked, how it is graded, when it comes back.

The security property is that the client never grades itself: /review/answer
compares the option to the content file and the response carries the verdict.
"""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from conftest import patch_db, resolve
from app.routes.review import AnswerRequest, answer, today
from app.services.review import (
    DAILY_COUNT,
    INTERVALS,
    grade,
    public_question,
    reschedule,
    review_questions,
)

BEGINNER = "qubits_states"
RESEARCH = "quantum_machine_learning"
UID = "11111111-1111-1111-1111-111111111111"
OWNER = SimpleNamespace(id=UID, email="owner@example.com")
AUTHED = SimpleNamespace(headers={"authorization": "Bearer valid-token"})
NOW = datetime(2026, 9, 19, 12, tzinfo=timezone.utc)
FRESH = {"streak": 0, "seen": 0, "correct": 0}


def test_research_lessons_have_no_review_questions():
    assert review_questions(BEGINNER)
    assert review_questions(RESEARCH) == []
    assert review_questions("no_such_lesson") == []


def test_public_question_carries_no_answer():
    q = review_questions(BEGINNER)[0]
    pub = public_question(BEGINNER, 0, q)
    assert set(pub) == {"lesson_id", "q_index", "question", "options"}
    assert q["answer"] in pub["options"]


def test_grade_is_exact_match_on_the_option_text():
    q = review_questions(BEGINNER)[0]
    assert grade(q, q["answer"])
    assert not grade(q, q["answer"].lower() + " ")


def test_ladder_climbs_on_correct_and_resets_on_wrong():
    row = dict(FRESH)
    for expected in INTERVALS:
        row = reschedule(row, True, NOW)
        assert row["interval_days"] == expected
        assert row["due_at"] == (NOW + timedelta(days=expected)).isoformat()
    # the top rung holds
    row = reschedule(row, True, NOW)
    assert row["interval_days"] == INTERVALS[-1]
    assert row["streak"] == len(INTERVALS) + 1

    row = reschedule(row, False, NOW)
    assert row["streak"] == 0
    assert row["interval_days"] == 1
    assert row["due_at"] == (NOW + timedelta(days=1)).isoformat()


def test_counts_track_every_answer():
    row = reschedule(FRESH, True, NOW)
    row = reschedule(row, False, NOW)
    assert (row["seen"], row["correct"]) == (2, 1)


# ── route ──────────────────────────────────────────────────────────────────

class Q:
    """A chainable fake query recording writes and returning canned rows."""

    def __init__(self, rows, log):
        self.rows, self.log = rows, log

    def __getattr__(self, _name):
        return lambda *a, **k: self

    def update(self, patch):
        self.log.append(("update", patch)); return self

    def upsert(self, rows, **k):
        self.log.append(("upsert", rows)); return self

    def execute(self):
        return SimpleNamespace(data=self.rows)


def _tables(progress_rows, review_rows, log):
    return lambda name: Q(progress_rows if name == "lesson_progress" else review_rows, log)


def _today_with(tables):
    """today() with both clients faked: since 0018 the seed is written as
    service_role, so an unpatched service_db would reach a real project."""
    with patch_db("review", tables=tables),             patch("app.routes.review.service_db", return_value=SimpleNamespace(table=tables)):
        return resolve(today(AUTHED))


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_today_seeds_completed_lessons_and_caps_at_five(_auth):
    log = []
    n = len(review_questions(BEGINNER))
    out = _today_with(_tables([{"lesson_id": BEGINNER}, {"lesson_id": RESEARCH}], [], log))
    kind, rows = log[0]
    assert kind == "upsert" and len(rows) == n, "one row per quiz question, none for research"
    assert out["total"] == n and out["due"] == n
    assert len(out["questions"]) == min(n, DAILY_COUNT)
    assert all("answer" not in q for q in out["questions"])


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_today_skips_rows_not_yet_due(_auth):
    log = []
    later = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
    rows = [{"lesson_id": BEGINNER, "q_index": 0, "due_at": later,
             "interval_days": 3, "streak": 1, "seen": 1, "correct": 1}]
    out = _today_with(_tables([{"lesson_id": BEGINNER}], rows, log))
    assert out["due"] == len(review_questions(BEGINNER)) - 1
    assert (BEGINNER, 0) not in {(q["lesson_id"], q["q_index"]) for q in out["questions"]}


def _by_name(rows_by_table, log):
    """A fake client whose tables answer from a dict, recording (table, kind, payload)."""
    class T(Q):
        def __init__(self, name):
            super().__init__(rows_by_table.get(name, []), log)
            self.name = name

        def update(self, patch_):
            self.log.append((self.name, "update", patch_)); return self

        def upsert(self, rows, **k):
            self.log.append((self.name, "upsert", rows)); return self

    return SimpleNamespace(table=T)


def _answer(option, user_tables, svc_tables, log):
    svc = _by_name(svc_tables, log)
    with patch_db("review", tables=_by_name(user_tables, log).table),          patch("app.routes.review.service_db", return_value=svc):
        return resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=0, option=option)))


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_answer_grades_server_side_and_reschedules(_auth):
    log = []
    q = review_questions(BEGINNER)[0]
    row = {"lesson_id": BEGINNER, "q_index": 0, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
    # Something else is still due, so no reward yet.
    out = _answer(q["answer"], {"review_items": [row]}, {}, log)
    assert out["correct"] and out["answer"] == q["answer"] and out["interval_days"] == 1
    assert out["reward"] is None
    updates = [p for t, k, p in log if t == "review_items" and k == "update"]
    assert updates and updates[0]["streak"] == 1
    counted = [p for t, k, p in log if t == "review_days" and k == "upsert"]
    assert counted == [{"user_id": OWNER.id, "day": counted[0]["day"], "answered": 1, "correct": 1}]
    assert not [1 for t, *_ in log if t == "credit_ledger"]


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_clearing_the_queue_pays_the_day_once_from_the_server_count(_auth):
    log = []
    q = review_questions(BEGINNER)[0]
    row = {"lesson_id": BEGINNER, "q_index": 0, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
    # Fifth answer of the day, four right before it: the limit is reached.
    user = {"review_items": [row], "review_days": [{"answered": 4, "correct": 4, "rewarded": None}]}
    out = _answer(q["answer"], user, {"credit_ledger": [{"id": 1}]}, log)
    assert out["reward"] == 100
    paid = [p for t, k, p in log if t == "credit_ledger"]
    assert paid[0]["amount"] == 100 and paid[0]["reason"] == "review_reward"
    assert paid[0]["ref_id"].startswith("review-")

    # Already rewarded today: counted, never paid again.
    log.clear()
    user["review_days"] = [{"answered": 5, "correct": 5, "rewarded": 100}]
    out = _answer(q["answer"], user, {"credit_ledger": [{"id": 1}]}, log)
    assert out["reward"] is None
    assert not [1 for t, *_ in log if t == "credit_ledger"]


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_answer_refuses_unknown_question_and_unqueued_row(_auth):
    with patch_db("review", tables=_tables([], [], [])):
        with pytest.raises(HTTPException) as e:
            resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=999, option="x")))
        assert e.value.status_code == 404
        with pytest.raises(HTTPException) as e:
            resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=0, option="x")))
        assert e.value.status_code == 404


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_a_question_that_is_not_due_cannot_be_answered(_auth):
    # The certificate counts a streak of 2 as mastered, and the ladder is what
    # makes that mean "right on two separate days". Answering the same row
    # twice in a minute would otherwise be mastery on demand, and would fill
    # the day's paid quota with one question.
    log = []
    later = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    row = {"lesson_id": BEGINNER, "q_index": 0, "due_at": later, **FRESH, "interval_days": 1}
    q = review_questions(BEGINNER)[0]
    with pytest.raises(HTTPException) as e:
        _answer(q["answer"], {"review_items": [row]}, {}, log)
    assert e.value.status_code == 409
    assert log == [], "a refused answer writes nothing"


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_the_answer_is_written_as_service_role(_auth):
    log = []
    q = review_questions(BEGINNER)[0]
    row = {"lesson_id": BEGINNER, "q_index": 0, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
    user_log, svc_log = [], []
    with patch_db("review", tables=_by_name({"review_items": [row]}, user_log).table),             patch("app.routes.review.service_db", return_value=_by_name({}, svc_log)):
        resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=0, option=q["answer"])))
    assert not [1 for t, k, _ in user_log if k in ("update", "upsert")], "the user's client writes nothing"
    assert [1 for t, k, _ in svc_log if t == "review_items" and k == "update"]
