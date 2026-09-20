"""
The contest routes' security properties, with the database stubbed out.

What is being proved is the *route's* half of each rule -- the database half
(no insert/update policy on contest_sessions, drafts invisible, the leaderboard
sealed) is proved against a real Postgres in supabase/tests/01_schema_assertions.sql.

The one that matters most: a score in the submit body is ignored. The server
grades the raw answers against the key it holds, and if a test here ever sees
the client's number reach the database, the whole feature is decoration.
"""

from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import BackgroundTasks, HTTPException

from conftest import resolve
from app.routes import contests as routes
from app.services import contests as rules
# Aliased: pytest would collect a module-level name starting with "test_".
from app.services.assessment_content import load_test, test_summaries as _summaries

def _paper_with_two_mcqs():
    """A shipped test with two MCQs, as (test_id, [(question_id, answer), ...]).

    These were written out by hand until a content edit renumbered the
    questions of the test they named, and the suite failed on grading that had
    not changed. Read them off the key the server actually grades against
    instead. MCQ because it is the only type gradeable without starting the
    executor pool; two of them because a partial score is what distinguishes
    grading from counting.
    """
    for summary in _summaries():
        test = load_test(summary["id"])
        keyed = [(q["id"], q["correctOptionId"]) for q in test.get("questions") or []
                 if q.get("type") == "mcq" and q.get("correctOptionId")]
        if len(keyed) >= 2:
            return summary["id"], keyed[:2]
    raise RuntimeError("no shipped assessment carries two graded MCQs")


TEST_ID, ((Q1, A1), (Q2, A2)) = _paper_with_two_mcqs()

# An option id no question offers, so it is wrong on whichever paper was picked.
WRONG = "not-an-option"

UID = "55555555-5555-5555-5555-555555555555"
USER = SimpleNamespace(id=UID, email="dave@example.com", token="t")


class DummyRequest:
    headers = {"authorization": "Bearer t"}


def live_contest(**overrides):
    now = rules.now_utc()
    row = {
        "id": "c-1",
        "slug": "spring-cup",
        "title": "Spring Cup",
        "test_id": TEST_ID,
        "status": "live",
        "duration_minutes": 30,
        "question_count": None,
        "shuffle": False,
        "pass_mark": 0.7,
        "started_at": rules.iso(now - timedelta(minutes=5)),
        "ends_at": rules.iso(now + timedelta(hours=1)),
        "results_released_at": None,
    }
    row.update(overrides)
    return row


def active_session(**overrides):
    now = rules.now_utc()
    row = {
        "id": "s-1",
        "contest_id": "c-1",
        "user_id": UID,
        "question_ids": [Q1, Q2],
        "started_at": rules.iso(now - timedelta(minutes=1)),
        "expires_at": rules.iso(now + timedelta(minutes=29)),
        "status": "active",
        "answers": {},
    }
    row.update(overrides)
    return row


class RecordingServiceDb:
    """Records every service_role write, and pretends each touched one row."""

    def __init__(self):
        self.writes = []

    def table(self, name):
        return _Query(name, self.writes)


class _Query:
    def __init__(self, name, writes):
        self.name, self.writes, self.op, self.payload, self.filters = name, writes, None, None, []

    def insert(self, payload):
        self.op, self.payload = "insert", payload
        return self

    def update(self, payload):
        self.op, self.payload = "update", payload
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def execute(self):
        self.writes.append({"table": self.name, "op": self.op, "payload": self.payload, "filters": self.filters})
        return SimpleNamespace(data=[{**(self.payload or {}), "id": "s-1"}])


def stubbed(contest, session, service=None):
    """Patch the route's lookups; return the service_db recorder."""
    service = service or RecordingServiceDb()
    patches = [
        patch.object(routes, "get_authenticated_user", return_value=USER),
        patch.object(routes, "_load_contest", return_value=contest),
        patch.object(routes, "_load_session", return_value=session),
        patch.object(routes, "service_db", return_value=service),
        patch.object(routes, "_claim_invite", return_value=None),
    ]
    return service, patches


def run_with(patches, fn, *args):
    for p in patches:
        p.start()
    try:
        return resolve(fn(*args))
    finally:
        for p in patches:
            p.stop()


# ── submit ─────────────────────────────────────────────────────────────────

def test_a_score_in_the_submit_body_is_ignored_and_the_server_grades():
    service, patches = stubbed(live_contest(), active_session())
    # Both answers are wrong, and the body carries a forged perfect score
    # alongside them, parsed the way FastAPI would parse it off the wire.
    body = routes.SubmitRequest.model_validate(
        {"answers": {Q1: WRONG, Q2: WRONG}, "score": 2, "total": 2, "passed": True}
    )
    run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup", body)

    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert write["op"] == "update"
    assert write["payload"]["score"] == 0
    assert write["payload"]["total"] == 2
    assert write["payload"]["passed"] is False
    assert write["payload"]["detail"][Q1]["correct"] is False


def test_correct_answers_are_graded_correct_against_the_server_key():
    service, patches = stubbed(live_contest(), active_session())
    body = routes.SubmitRequest(answers={Q1: A1, Q2: A2})
    run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup", body)
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert (write["payload"]["score"], write["payload"]["passed"]) == (2, True)


def test_the_close_out_write_is_filtered_to_this_user_and_an_active_row():
    # service_role bypasses RLS, so these filters are the authorization, and
    # `status = active` is what stops a double-click re-grading a locked paper.
    service, patches = stubbed(live_contest(), active_session())
    run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup", routes.SubmitRequest())
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert ("user_id", UID) in write["filters"]
    assert ("status", "active") in write["filters"]


def test_answers_to_questions_not_on_the_paper_are_dropped():
    service, patches = stubbed(live_contest(), active_session())
    body = routes.SubmitRequest(answers={Q1: A1, "not-mine": "x"})
    run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup", body)
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert "not-mine" not in write["payload"]["answers"]


def test_a_second_submit_is_refused():
    done = active_session(status="submitted", submitted_at=rules.iso(rules.now_utc()))
    _, patches = stubbed(live_contest(), done)
    with pytest.raises(HTTPException) as err:
        run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup", routes.SubmitRequest())
    assert err.value.status_code == 409


def test_the_score_is_withheld_from_the_response_until_release():
    _, patches = stubbed(live_contest(), active_session())
    out = run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup",
                   routes.SubmitRequest(answers={Q1: A1}))
    assert out["score"] is None and out["passed"] is None and out["results_released"] is False


def test_a_late_submit_grades_the_autosave_not_the_body():
    now = rules.now_utc()
    late = active_session(
        started_at=rules.iso(now - timedelta(minutes=40)),
        expires_at=rules.iso(now - timedelta(minutes=10)),
        answers={Q1: A1},
    )
    service, patches = stubbed(live_contest(), late)
    with pytest.raises(HTTPException) as err:
        run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup",
                 routes.SubmitRequest(answers={Q1: A1, Q2: A2}))
    assert err.value.status_code == 409
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    # Graded on the one autosaved answer, not the two in the late body.
    assert write["payload"]["score"] == 1


def test_an_admin_end_cuts_short_an_attempt_already_in_progress():
    ended = live_contest(status="ended", ends_at=rules.iso(rules.now_utc() - timedelta(minutes=5)))
    service, patches = stubbed(ended, active_session(answers={Q1: A1}))
    with pytest.raises(HTTPException) as err:
        run_with(patches, routes.submit_contest, DummyRequest(), "spring-cup",
                 routes.SubmitRequest(answers={Q1: A1, Q2: A2}))
    assert err.value.status_code == 409
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert write["payload"]["score"] == 1


# ── autosave ───────────────────────────────────────────────────────────────

def test_autosave_is_refused_once_the_clock_has_run_out():
    expired = active_session(expires_at=rules.iso(rules.now_utc() - timedelta(seconds=1)))
    service, patches = stubbed(live_contest(), expired)
    with pytest.raises(HTTPException) as err:
        run_with(patches, routes.save_answers, DummyRequest(), "spring-cup",
                 routes.AnswerSaveRequest(answers={Q1: A1}), BackgroundTasks())
    assert err.value.status_code == 409
    assert service.writes == []


# ── entering ───────────────────────────────────────────────────────────────

def test_a_closed_contest_refuses_a_new_attempt():
    closed = live_contest(ends_at=rules.iso(rules.now_utc() - timedelta(minutes=1)))
    service, patches = stubbed(closed, None)
    with pytest.raises(HTTPException) as err:
        run_with(patches, routes.start_contest, DummyRequest(), "spring-cup")
    assert err.value.status_code == 409
    assert service.writes == []


def test_start_hands_back_questions_without_their_answers():
    service, patches = stubbed(live_contest(), None)
    # After the insert, the resume path reads the session back.
    with patch.object(routes, "_load_session", side_effect=[None, active_session()]):
        out = run_with(patches[:2] + patches[3:], routes.start_contest, DummyRequest(), "spring-cup")
    assert out["questions"], "start should return the paper"
    for q in out["questions"]:
        assert "correctOptionId" not in q and "expectedOutput" not in q and "target" not in q
        assert "explanation" not in q
    [write] = [w for w in service.writes if w["table"] == "contest_sessions"]
    assert write["op"] == "insert" and write["payload"]["user_id"] == UID


def test_the_participant_view_never_includes_the_test_id():
    # test_id names a file whose practice copy ships in the bundle with answers.
    assert "test_id" not in routes.PARTICIPANT_CONTEST_FIELDS


def test_the_blocking_handlers_are_not_coroutines():
    import inspect
    for fn in (routes.list_contests, routes.get_contest, routes.start_contest,
               routes.resume_contest, routes.save_answers):
        assert not inspect.iscoroutinefunction(fn), fn.__name__
    # The leaderboard grades walked-away attempts on a public contest's first
    # read, which awaits the executor pool, so it is async like submit and
    # pushes its database work into the threadpool by hand.
    assert inspect.iscoroutinefunction(routes.get_leaderboard)


# ── the real lookup, with a database that honours the select ───────────────
# Every test above stubs `_load_contest` with a row that already carries
# test_id, which is how Start shipped broken: the real lookup selected only the
# participant columns, so the handler never learned which test to draw from and
# every Start was a 500. This fake returns exactly the columns selected.

class _SelectHonouringQuery:
    def __init__(self, row):
        self.row, self.columns = row, None

    def select(self, columns):
        self.columns = [c.strip() for c in columns.split(",")]
        return self

    def eq(self, *_):
        return self

    def execute(self):
        if self.row is None:
            return SimpleNamespace(data=[])
        return SimpleNamespace(data=[{k: v for k, v in self.row.items() if k in self.columns}])


def test_start_through_the_real_lookup_draws_the_paper_and_hides_the_test_id():
    contest_row = live_contest()
    service = RecordingServiceDb()
    sessions = iter([None, active_session(question_ids=[Q1])])

    def fake_user_db(_user):
        return SimpleNamespace(table=lambda name: _SelectHonouringQuery(contest_row))

    with patch.object(routes, "get_authenticated_user", return_value=USER), \
         patch.object(routes, "user_db", side_effect=fake_user_db), \
         patch.object(routes, "_load_session", side_effect=lambda *_: next(sessions)), \
         patch.object(routes, "service_db", return_value=service), \
         patch.object(routes, "_claim_invite", return_value=None):
        out = resolve(routes.start_contest(DummyRequest(), "spring-cup"))

    assert out["questions"], "Start must hand back a paper"
    assert "test_id" not in out["contest"], "the test id must not reach the participant"
    assert [w["op"] for w in service.writes if w["table"] == "contest_sessions"] == ["insert"]


def test_the_briefing_does_not_leak_the_test_id():
    with patch.object(routes, "get_authenticated_user", return_value=USER), \
         patch.object(routes, "user_db",
                      side_effect=lambda _u: SimpleNamespace(table=lambda n: _SelectHonouringQuery(live_contest()))), \
         patch.object(routes, "_load_session", return_value=None):
        out = resolve(routes.get_contest(DummyRequest(), "spring-cup"))
    assert "test_id" not in out
