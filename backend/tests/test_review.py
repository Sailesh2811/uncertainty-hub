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
# qubits_states question 6 has no drill, so review asks it as multiple choice.
MCQ = 6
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
    q = review_questions(BEGINNER)[MCQ]
    pub = public_question(BEGINNER, MCQ, q)
    assert set(pub) == {"lesson_id", "q_index", "kind", "question", "options"}
    assert pub["kind"] == "mcq"
    assert q["answer"] in pub["options"]


def test_grade_is_exact_match_on_the_option_text():
    q = review_questions(BEGINNER)[MCQ]
    assert grade(q, q["answer"])[0]
    assert not grade(q, q["answer"].lower() + " ")[0]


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
        return resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=MCQ, option=option)))


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_answer_grades_server_side_and_reschedules(_auth):
    log = []
    q = review_questions(BEGINNER)[MCQ]
    row = {"lesson_id": BEGINNER, "q_index": MCQ, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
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
    q = review_questions(BEGINNER)[MCQ]
    row = {"lesson_id": BEGINNER, "q_index": MCQ, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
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
            resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=MCQ, option="x")))
        assert e.value.status_code == 404


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_a_question_that_is_not_due_cannot_be_answered(_auth):
    # The certificate counts a streak of 2 as mastered, and the ladder is what
    # makes that mean "right on two separate days". Answering the same row
    # twice in a minute would otherwise be mastery on demand, and would fill
    # the day's paid quota with one question.
    log = []
    later = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    row = {"lesson_id": BEGINNER, "q_index": MCQ, "due_at": later, **FRESH, "interval_days": 1}
    q = review_questions(BEGINNER)[MCQ]
    with pytest.raises(HTTPException) as e:
        _answer(q["answer"], {"review_items": [row]}, {}, log)
    assert e.value.status_code == 409
    assert log == [], "a refused answer writes nothing"


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_the_answer_is_written_as_service_role(_auth):
    log = []
    q = review_questions(BEGINNER)[MCQ]
    row = {"lesson_id": BEGINNER, "q_index": MCQ, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
    user_log, svc_log = [], []
    with patch_db("review", tables=_by_name({"review_items": [row]}, user_log).table),             patch("app.routes.review.service_db", return_value=_by_name({}, svc_log)):
        resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=MCQ, option=q["answer"])))
    assert not [1 for t, k, _ in user_log if k in ("update", "upsert")], "the user's client writes nothing"
    assert [1 for t, k, _ in svc_log if t == "review_items" and k == "update"]


# ── Drills ────────────────────────────────────────────────────────────────

from app.services.circuit_grader import fidelity  # noqa: E402
from app.services.lesson_content import lesson_summaries  # noqa: E402
from app.services.review import (  # noqa: E402
    DRILL_PUBLIC,
    PASS_FIDELITY,
    MalformedAnswer,
    drill_of,
    solution_circuit,
)

# qubits_states: 0 is a number drill, 2 a circuit drill (H, Z, H reaches |1>).
NUMERIC, CIRCUIT = 0, 2
SECRET = {"target", "solution", "answer", "correctOrder", "tolerance", "explanation"}


def _drills():
    for lesson in lesson_summaries():
        for i, q in enumerate(review_questions(lesson["slug"])):
            if "drill" in q:
                yield lesson["slug"], i, q


def test_every_drill_in_the_corpus_is_well_formed_and_answerable():
    """A drill nobody can pass resets a streak every time it is due, and the
    certificate reads those streaks. So each one is solved here: the circuit's
    reference solution reaches the target, the order is a permutation of its
    steps and is not already the order shown, and the number is a number."""
    seen = 0
    for lesson, i, q in _drills():
        where = f"{lesson} quiz[{i}]"
        drill = drill_of(q)
        assert drill, f"{where}: drill type must be one of {sorted(DRILL_PUBLIC)}"
        assert drill.get("prompt") and drill.get("explanation"), where
        if drill["type"] == "circuit":
            assert drill["gates"], f"{where}: name the gates the palette offers"
            used = {g["type"] for g in drill["solution"]}
            assert used <= set(drill["gates"]), f"{where}: the solution uses a gate the palette hides"
            fid = fidelity(solution_circuit(drill), drill["numQubits"], drill["target"])
            assert fid >= PASS_FIDELITY, f"{where}: reference solution scores {fid:.4f}"
            # Starting in |0...0> must not already pass, or the drill asks for nothing.
            empty = {"numQubits": drill["numQubits"], "gates": []}
            assert fidelity(empty, drill["numQubits"], drill["target"]) < PASS_FIDELITY, where
        elif drill["type"] == "numeric":
            assert isinstance(drill["answer"], (int, float)), where
        elif drill["type"] == "order":
            ids = [s["id"] for s in drill["steps"]]
            assert sorted(ids) == sorted(drill["correctOrder"]) and len(set(ids)) == len(ids), where
            assert ids != drill["correctOrder"], f"{where}: the steps are shown already in order"
        seen += 1
    assert seen >= 27, "the beginner track carries drills"


def test_a_drill_reaches_the_reader_without_its_answer():
    for lesson, i, q in _drills():
        pub = public_question(lesson, i, q)
        assert pub["kind"] == q["drill"]["type"]
        assert not SECRET & set(pub), f"{lesson} quiz[{i}] leaks {SECRET & set(pub)}"
        assert "options" not in pub and "question" not in pub


def test_numeric_drill_grades_within_tolerance_and_refuses_non_numbers():
    q = review_questions(BEGINNER)[NUMERIC]
    target = q["drill"]["answer"]
    assert grade(q, target)[0]
    assert grade(q, str(target + 0.005))[0]
    assert not grade(q, target + 0.05)[0]
    correct, reveal = grade(q, " 0.64 ")
    assert correct and reveal["solution"] == target and reveal["explanation"]
    for bad in ("amplitudes", None, True, "nan", "inf", [0.64]):
        with pytest.raises(MalformedAnswer):
            grade(q, bad)


def test_circuit_drill_grades_the_state_and_ignores_the_starting_state():
    q = review_questions(BEGINNER)[CIRCUIT]
    drill = q["drill"]
    built = solution_circuit(drill)
    correct, reveal = grade(q, built)
    assert correct and reveal["fidelity"] >= PASS_FIDELITY
    assert reveal["solution"] == "H on q0, then Z on q0, then H on q0"
    # Setting the wire to start in |1> and placing nothing is not building |1>.
    assert not grade(q, {"numQubits": 1, "inits": ["|1>"], "gates": []})[0]
    # X reaches |1> too, but nothing grades the gate list, only the state.
    assert grade(q, {"numQubits": 1, "gates": [{"type": "X", "targets": [0], "column": 0}]})[0]
    with pytest.raises(MalformedAnswer):
        grade(q, {"numQubits": 1, "gates": [{"type": "H", "targets": [5], "column": 0}]})
    with pytest.raises(MalformedAnswer):
        grade(q, "H")


def test_order_drill_needs_every_step_once():
    lesson, i, q = next((l, i, q) for l, i, q in _drills() if q["drill"]["type"] == "order")
    drill = q["drill"]
    assert grade(q, drill["correctOrder"])[0]
    assert not grade(q, list(reversed(drill["correctOrder"])))[0]
    for bad in (drill["correctOrder"][:-1], drill["correctOrder"] + ["z"], "abcd", None):
        with pytest.raises(MalformedAnswer):
            grade(q, bad)


def _answer_drill(index, given, row_overrides=None):
    log = []
    row = {"lesson_id": BEGINNER, "q_index": index, "due_at": NOW.isoformat(),
           **FRESH, "interval_days": 1, **(row_overrides or {})}
    svc = _by_name({}, log)
    with patch_db("review", tables=_by_name({"review_items": [row]}, log).table), \
            patch("app.routes.review.service_db", return_value=svc):
        out = resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=index, answer=given)))
    return out, log


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_route_grades_a_drill_and_reveals_after(_auth):
    q = review_questions(BEGINNER)[NUMERIC]
    out, log = _answer_drill(NUMERIC, 0.64)
    assert out["correct"] and out["solution"] == q["drill"]["answer"]
    assert out["explanation"] == q["drill"]["explanation"]
    assert [p for t, k, p in log if t == "review_items" and k == "update"][0]["streak"] == 1


@patch("app.routes.review.get_authenticated_user", return_value=OWNER)
def test_a_malformed_drill_answer_is_refused_and_writes_nothing(_auth):
    with pytest.raises(HTTPException) as e:
        _answer_drill(NUMERIC, "not a number")
    assert e.value.status_code == 422
    # An old tab posting an option at a question that is now a drill: refused, not a lost streak.
    log = []
    row = {"lesson_id": BEGINNER, "q_index": NUMERIC, "due_at": NOW.isoformat(), **FRESH, "interval_days": 1}
    with patch_db("review", tables=_by_name({"review_items": [row]}, log).table), \
            patch("app.routes.review.service_db", return_value=_by_name({}, log)):
        with pytest.raises(HTTPException) as e:
            resolve(answer(AUTHED, AnswerRequest(lesson_id=BEGINNER, q_index=NUMERIC, option="Complex probability amplitudes")))
    assert e.value.status_code == 422
    assert not [1 for t, k, _ in log if k in ("update", "upsert")]
