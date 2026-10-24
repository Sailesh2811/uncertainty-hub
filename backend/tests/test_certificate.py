"""The certificate is earned on three facts the server owns, and on nothing else."""

from app.services.mastery import (
    MASTERED_STREAK,
    REQUIRED_CHALLENGES,
    build_report,
    required_lessons,
)

UID = "11111111-1111-1111-1111-111111111111"
LESSONS = ["a", "b"]
T = "2026-09-0{}T10:00:00+00:00"


def _done(ids, day=1):
    return [{"lesson_id": i, "completed_at": T.format(day)} for i in ids]


def _review(streaks, day=2, lesson="a"):
    return [{"lesson_id": lesson, "streak": s, "updated_at": T.format(day)} for s in streaks]


def _passed(ids, day=3):
    return [{"challenge_id": i, "passed": True, "submitted_at": T.format(day)} for i in ids]


def test_required_lessons_excludes_research_and_includes_hardware():
    req = required_lessons()
    assert "qubits_states" in req and "superconducting_chip" in req
    assert "quantum_machine_learning" not in req
    assert len(req) == 25


def test_a_new_lesson_does_not_widen_the_programme(monkeypatch):
    # A course added later must not take the certificate from anyone holding it.
    from app.services import mastery
    paths = dict(mastery._lesson_paths())
    paths["density_matrices"] = ("intermediate", "unused")
    monkeypatch.setattr(mastery, "_lesson_paths", lambda: paths)
    assert "density_matrices" not in mastery.required_lessons()
    assert len(mastery.required_lessons()) == 25


def test_review_items_outside_the_programme_do_not_count():
    full = _review([MASTERED_STREAK] * 4 + [0])
    fresh = _review([0] * 20, lesson="density_matrices")
    r = build_report(UID, _done(LESSONS), full + fresh, _passed(REQUIRED_CHALLENGES), LESSONS)
    assert r["eligible"] and r["mastery"]["total"] == 5


def test_all_three_requirements_must_hold():
    full = _review([MASTERED_STREAK] * 4 + [0])  # 80%
    assert build_report(UID, _done(LESSONS), full, _passed(REQUIRED_CHALLENGES), LESSONS)["eligible"]
    assert not build_report(UID, _done(["a"]), full, _passed(REQUIRED_CHALLENGES), LESSONS)["eligible"]
    assert not build_report(UID, _done(LESSONS), _review([1] * 5), _passed(REQUIRED_CHALLENGES), LESSONS)["eligible"]
    assert not build_report(UID, _done(LESSONS), full, _passed(REQUIRED_CHALLENGES[:-1]), LESSONS)["eligible"]


def test_no_review_history_is_not_mastery():
    r = build_report(UID, _done(LESSONS), [], _passed(REQUIRED_CHALLENGES), LESSONS)
    assert not r["mastery"]["ok"] and not r["eligible"]


def test_failed_attempts_and_foreign_challenges_do_not_count():
    attempts = [{"challenge_id": "bell", "passed": False, "submitted_at": T.format(1)},
                {"challenge_id": "somewhere-else", "passed": True, "submitted_at": T.format(1)}]
    r = build_report(UID, [], [], attempts, LESSONS)
    assert r["practice"]["passed"] == [] and r["practice"]["missing"] == list(REQUIRED_CHALLENGES)


def test_issue_date_is_the_last_requirement_and_serial_is_stable():
    r = build_report(UID, _done(LESSONS, 1), _review([2, 2], 2), _passed(REQUIRED_CHALLENGES, 5), LESSONS)
    assert r["issued_on"] == "2026-09-05"
    again = build_report(UID, _done(LESSONS, 1), _review([2, 2], 2), _passed(REQUIRED_CHALLENGES, 5), LESSONS)
    assert r["serial"] == again["serial"] and len(r["serial"]) == 12
    other = build_report("22222222-2222-2222-2222-222222222222", _done(LESSONS, 1), _review([2, 2], 2), _passed(REQUIRED_CHALLENGES, 5), LESSONS)
    assert other["serial"] != r["serial"]


def test_report_names_what_is_missing():
    r = build_report(UID, _done(["a"]), _review([2, 0]), _passed(["bell"]), LESSONS)
    assert r["lessons"]["missing"] == ["b"]
    assert r["mastery"] == {"mastered": 1, "total": 2, "fraction": 0.5, "bar": 0.8, "ok": False}
    assert r["practice"]["missing"] == ["entangled-correlation", "build-a-qpu-stack", "design-a-transmon-qubit"]
