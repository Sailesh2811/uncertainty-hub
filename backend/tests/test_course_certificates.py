"""Course certificates: earned by every lesson of the course, dated by the last."""

from app.services.course_certificates import COURSES, course_report, serial_for
from app.services.lesson_content import _lesson_paths

UID = "11111111-1111-1111-1111-111111111111"


def rows(ids, day="2026-10-01"):
    return [{"lesson_id": i, "completed_at": f"{day}T10:00:00+00:00"} for i in ids]


def by_key(report):
    return {c["key"]: c for c in report}


# Looked up by key, not position: Course 0 (the toolkit) sits first.
LESSONS = {key: ids for key, _t, ids in COURSES}


def test_every_lesson_sits_in_exactly_one_course():
    ids = [lid for _k, _t, lessons in COURSES for lid in lessons]
    # Held to the content tree rather than to a count, so a new lesson fails
    # here until its course lists it, and needs no edit to this test.
    assert len(ids) == len(set(ids))
    assert set(ids) == set(_lesson_paths())


def test_a_course_is_earned_only_when_all_its_lessons_are_done():
    foundations = LESSONS["foundations"]
    almost = by_key(course_report(UID, rows(foundations[:-1])))["foundations"]
    assert not almost["eligible"] and almost["serial"] is None and almost["missing"] == [foundations[-1]]

    done = by_key(course_report(UID, rows(foundations)))["foundations"]
    assert done["eligible"] and done["done"] == done["total"] == 5


def test_issue_date_is_the_last_lesson_and_serial_is_stable_per_holder():
    lessons = LESSONS["search"]
    completed = rows(lessons[:-1], "2026-09-01") + rows(lessons[-1:], "2026-09-20")
    c = by_key(course_report(UID, completed))["search"]
    assert c["issued_on"] == "2026-09-20"
    assert c["serial"] == serial_for(UID, "search", "2026-09-20")
    assert c["serial"].startswith("QA-SRC-")
    assert serial_for("someone-else", "search", "2026-09-20") != c["serial"]


def test_an_unfinished_row_counts_for_nothing():
    lessons = LESSONS["fourier"]
    completed = rows(lessons) + [{"lesson_id": lessons[0], "completed_at": None}]
    completed = [r for r in completed if not (r["lesson_id"] == lessons[0] and r["completed_at"])] 
    assert not by_key(course_report(UID, completed))["fourier"]["eligible"]


def test_every_course_has_its_own_serial_code():
    from app.services.course_certificates import SERIAL_CODES
    assert set(SERIAL_CODES) == {k for k, _t, _l in COURSES}
    assert len(set(SERIAL_CODES.values())) == len(SERIAL_CODES)
