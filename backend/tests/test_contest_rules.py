"""
The contest timing and fairness rules.

Everything in app/services/contests.py is a pure function over a row and a
clock, which is what makes this file the readable specification of the feature:
if you want to know what happens to somebody who starts two minutes before the
window shuts, the answer is a test here and not a trace through three routes.

The cases that matter are the ones where the two clocks disagree. A participant
holds a `duration_minutes` budget; the contest holds a window. Almost every
interesting failure is one of those two being applied where the other should
have been.
"""

from datetime import datetime, timedelta, timezone

import pytest

from app.services.contests import (
    SUBMIT_GRACE_SECONDS,
    contest_phase,
    effective_expiry,
    is_abandoned,
    pick_questions,
    rank_sessions,
    roll_up,
    seconds_remaining,
    session_expiry,
    session_is_live,
    submission_allowed,
)

T0 = datetime(2026, 5, 1, 12, 0, tzinfo=timezone.utc)


def contest(**overrides):
    base = {
        "id": "c-1",
        "status": "live",
        "duration_minutes": 30,
        "started_at": T0.isoformat(),
        "ends_at": (T0 + timedelta(hours=2)).isoformat(),
        "shuffle": False,
        "question_count": None,
        "pass_mark": 0.7,
    }
    base.update(overrides)
    return base


def session(**overrides):
    base = {
        "status": "active",
        "started_at": T0.isoformat(),
        "expires_at": (T0 + timedelta(minutes=30)).isoformat(),
        "submitted_at": None,
    }
    base.update(overrides)
    return base


# ── phase ──────────────────────────────────────────────────────────────────

def test_draft_is_draft_whatever_the_clock_says():
    assert contest_phase(contest(status="draft", started_at=None, ends_at=None), T0) == "draft"


def test_live_contest_before_its_window_is_scheduled():
    assert contest_phase(contest(), T0 - timedelta(minutes=1)) == "scheduled"


def test_live_contest_inside_its_window_is_open():
    assert contest_phase(contest(), T0 + timedelta(minutes=5)) == "open"


def test_a_live_contest_past_its_window_is_closed_with_nothing_having_run():
    # The point of deriving the phase: no scheduler closed this, and if one
    # existed and had failed, the contest would still be shut.
    assert contest(status="live")["status"] == "live"
    assert contest_phase(contest(), T0 + timedelta(hours=3)) == "closed"


def test_ended_is_closed_even_inside_the_window():
    assert contest_phase(contest(status="ended"), T0 + timedelta(minutes=5)) == "closed"


# ── the two clocks ─────────────────────────────────────────────────────────

def test_a_participant_gets_their_full_duration_when_the_window_is_long():
    assert session_expiry(contest(), T0) == T0 + timedelta(minutes=30)


def test_a_late_starter_is_capped_by_the_window_not_their_duration():
    # Five minutes before the window shuts, with a thirty-minute paper. They get
    # five. Without this the window would be advisory.
    late = T0 + timedelta(hours=2) - timedelta(minutes=5)
    assert session_expiry(contest(), late) == T0 + timedelta(hours=2)


def test_seconds_remaining_never_goes_negative():
    assert seconds_remaining(T0, T0 + timedelta(minutes=5)) == 0


# ── what may still be written ──────────────────────────────────────────────

def test_an_active_session_takes_answers_until_it_expires():
    assert session_is_live(session(), T0 + timedelta(minutes=29)) is True
    assert session_is_live(session(), T0 + timedelta(minutes=31)) is False


def test_a_submitted_session_takes_nothing_even_with_time_left():
    done = session(status="submitted", submitted_at=T0.isoformat())
    assert session_is_live(done, T0 + timedelta(minutes=1)) is False


def test_submit_has_a_grace_window_that_answering_does_not():
    just_over = T0 + timedelta(minutes=30, seconds=SUBMIT_GRACE_SECONDS - 1)
    assert session_is_live(session(), just_over) is False
    assert submission_allowed(session(), just_over) is True


def test_the_grace_window_is_not_an_extra_minute():
    well_over = T0 + timedelta(minutes=30, seconds=SUBMIT_GRACE_SECONDS + 5)
    assert submission_allowed(session(), well_over) is False


# ── an admin pressing End ──────────────────────────────────────────────────

def test_end_reaches_attempts_already_under_way():
    # Started at T0 with thirty minutes. The admin ends the contest at T0+10.
    ended = contest(status="ended", ends_at=(T0 + timedelta(minutes=10)).isoformat())
    assert effective_expiry(session(), ended) == T0 + timedelta(minutes=10)
    assert session_is_live(session(), T0 + timedelta(minutes=11), contest=ended) is False
    # Without the contest, the stored expiry alone would still say yes. That is
    # the bug this rule exists to prevent.
    assert session_is_live(session(), T0 + timedelta(minutes=11)) is True


def test_a_window_later_than_the_session_does_not_extend_it():
    assert effective_expiry(session(), contest()) == T0 + timedelta(minutes=30)


def test_an_attempt_is_abandoned_only_past_the_grace_window():
    assert is_abandoned(session(), T0 + timedelta(minutes=30, seconds=5), contest()) is False
    assert is_abandoned(session(), T0 + timedelta(minutes=31), contest()) is True
    done = session(status="submitted", submitted_at=T0.isoformat())
    assert is_abandoned(done, T0 + timedelta(hours=5), contest()) is False


# ── which questions ────────────────────────────────────────────────────────

QUESTIONS = [{"id": f"q{i}"} for i in range(1, 9)]


def test_no_shuffle_no_subset_is_the_whole_test_in_order():
    assert pick_questions(contest(), QUESTIONS, "user-a") == [q["id"] for q in QUESTIONS]


def test_a_subset_is_the_declared_size():
    picked = pick_questions(contest(question_count=3), QUESTIONS, "user-a")
    assert len(picked) == 3
    assert set(picked) <= {q["id"] for q in QUESTIONS}


def test_a_question_count_past_the_test_length_is_the_whole_test():
    assert len(pick_questions(contest(question_count=50), QUESTIONS, "user-a")) == len(QUESTIONS)


def test_the_same_participant_gets_the_same_paper_twice():
    a = pick_questions(contest(shuffle=True), QUESTIONS, "user-a")
    b = pick_questions(contest(shuffle=True), QUESTIONS, "user-a")
    assert a == b


def test_two_participants_do_not_get_the_same_order():
    # A shared shuffle is not a shuffle: it is one alternative order everyone in
    # the room can read off each other's screens.
    a = pick_questions(contest(shuffle=True), QUESTIONS, "user-a")
    b = pick_questions(contest(shuffle=True), QUESTIONS, "user-b")
    assert a != b
    assert sorted(a) == sorted(b)


# ── the grade ──────────────────────────────────────────────────────────────

def test_unanswered_counts_against_the_total_it_was_given():
    detail = {"q1": {"correct": True}, "q2": {"correct": True}}
    # Given four, answered two. Not 2/2.
    assert roll_up(detail, 4, 0.7) == (2, 4, False)


def test_the_pass_mark_is_the_contest_s_own():
    detail = {f"q{i}": {"correct": i <= 3} for i in range(1, 6)}
    assert roll_up(detail, 5, 0.7)[2] is False   # 3/5 = 0.6
    assert roll_up(detail, 5, 0.6)[2] is True


def test_an_empty_paper_does_not_pass_by_dividing_by_zero():
    assert roll_up({}, 0, 0.7) == (0, 0, False)


# ── the leaderboard ────────────────────────────────────────────────────────

def finished(score, minutes, user="u"):
    return {
        "user_id": user,
        "score": score,
        "total": 10,
        "started_at": T0.isoformat(),
        "submitted_at": (T0 + timedelta(minutes=minutes)).isoformat(),
        "status": "submitted",
    }


def test_higher_score_wins():
    ranked = rank_sessions([finished(5, 10, "slow"), finished(9, 25, "good")])
    assert [r["user_id"] for r in ranked] == ["good", "slow"]


def test_equal_scores_are_broken_by_time_taken():
    ranked = rank_sessions([finished(9, 25, "later"), finished(9, 10, "faster")])
    assert [r["user_id"] for r in ranked] == ["faster", "later"]
    assert ranked[0]["seconds_taken"] == 600


def test_a_genuine_tie_shares_a_rank_and_the_next_one_skips():
    ranked = rank_sessions([finished(9, 10, "a"), finished(9, 10, "b"), finished(4, 5, "c")])
    assert [r["rank"] for r in ranked] == [1, 1, 3]


def test_an_ungraded_attempt_sorts_last_rather_than_vanishing():
    unfinished = {"user_id": "gone", "score": None, "started_at": T0.isoformat(),
                  "submitted_at": None, "status": "active"}
    ranked = rank_sessions([unfinished, finished(1, 30, "low")])
    assert [r["user_id"] for r in ranked] == ["low", "gone"]
    assert ranked[-1]["seconds_taken"] is None


@pytest.mark.parametrize("value", [None, "", "not a date"])
def test_an_unparseable_timestamp_is_treated_as_absent_not_as_now(value):
    assert seconds_remaining(None) == 0
    assert session_is_live(session(expires_at=value)) is False
