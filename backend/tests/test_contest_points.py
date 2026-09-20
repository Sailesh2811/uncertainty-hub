"""Points: what an answer is worth, what speed adds, and what a hard-coded one loses."""

from app.services.approach import REVIEW_HIGH, REVIEW_LOW, verdict
from app.services.contests import (
    CORRECT_POINTS, HARDCODED_POINTS, SPEED_BONUS, points_for, rank_sessions,
)

OK = {"correct": True}
NO = {"correct": False}
HC = {"correct": True, "approach": "hardcoded"}


def test_full_marks_at_the_buzzer_is_base_only():
    assert points_for({"a": OK, "b": OK}, 600, 600) == 2 * CORRECT_POINTS


def test_instant_full_marks_earns_the_whole_bonus():
    assert points_for({"a": OK, "b": OK}, 0, 600) == 2 * (CORRECT_POINTS + SPEED_BONUS)


def test_half_the_clock_is_half_the_bonus_and_wrong_earns_nothing():
    assert points_for({"a": OK, "b": NO}, 300, 600) == CORRECT_POINTS + SPEED_BONUS // 2


def test_hardcoded_is_half_marks_and_no_bonus():
    assert points_for({"a": HC}, 0, 600) == HARDCODED_POINTS
    assert points_for({"a": HC, "b": OK}, 0, 600) == HARDCODED_POINTS + CORRECT_POINTS + SPEED_BONUS


def test_overtime_and_a_zero_clock_do_not_go_negative():
    assert points_for({"a": OK}, 900, 600) == CORRECT_POINTS
    assert points_for({"a": OK}, 10, 0) == CORRECT_POINTS


def test_rank_is_by_points_then_score_then_time():
    rows = [
        {"user_id": "slow", "score": 2, "points": 200, "started_at": "2026-01-01T00:00:00+00:00", "submitted_at": "2026-01-01T00:10:00+00:00"},
        {"user_id": "fast", "score": 2, "points": 290, "started_at": "2026-01-01T00:00:00+00:00", "submitted_at": "2026-01-01T00:01:00+00:00"},
        {"user_id": "walk", "score": None, "points": None, "started_at": "2026-01-01T00:00:00+00:00", "submitted_at": None},
    ]
    ranked = rank_sessions(rows)
    assert [r["user_id"] for r in ranked] == ["fast", "slow", "walk"]
    assert [r["rank"] for r in ranked] == [1, 2, 3]


def test_verdict_bands():
    assert verdict(None) is None
    assert verdict(REVIEW_LOW - 0.01) == "hardcoded"
    assert verdict(REVIEW_LOW) == "review"
    assert verdict(REVIEW_HIGH) == "genuine"
