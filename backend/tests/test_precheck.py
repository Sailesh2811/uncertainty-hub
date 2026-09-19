from datetime import datetime, timedelta, timezone

from app.services.precheck import MIN_GAP_SECONDS, cached_run, code_of, fingerprint, stale

NOW = datetime(2026, 9, 20, 12, tzinfo=timezone.utc)
CODE = "print(1)"
ENTRY = {"hash": fingerprint(CODE), "at": NOW.isoformat(), "stdout": "1", "error": None, "approach": "genuine"}


def test_same_code_is_never_stale_and_is_served_from_cache():
    assert not stale(ENTRY, CODE, NOW + timedelta(hours=1))
    assert cached_run(ENTRY, CODE) == ("1", None, {"approach": "genuine"})


def test_new_code_waits_out_the_gap_then_runs():
    assert not stale(ENTRY, "print(2)", NOW + timedelta(seconds=MIN_GAP_SECONDS - 1))
    assert stale(ENTRY, "print(2)", NOW + timedelta(seconds=MIN_GAP_SECONDS))
    assert cached_run(ENTRY, "print(2)") is None


def test_missing_or_broken_entry_runs():
    assert stale(None, CODE, NOW)
    assert stale({"hash": "x", "at": "not a time"}, CODE, NOW)


def test_code_of_accepts_both_answer_shapes():
    assert code_of({"code": " x "}) == " x "
    assert code_of("y") == "y"
    assert code_of({"code": "  "}) is None and code_of(None) is None
