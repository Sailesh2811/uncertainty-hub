"""
The free tier, and the route that enforces it.

Every lesson is free right now (`ALL_LESSONS_FREE`), so the first job here is
proving the course really is open: a lesson still gated on this side is refused
at the route with a 403 while the UI, reading its own mirror, draws no sign-in
card and shows the generic "is the backend running" banner instead.

The second job is keeping the machinery honest so the tier can come back. The
per-track table is still tested, and the route is still tested against a gated
lesson with the flag patched off, because that path has no other coverage while
the course is open.

The two ways this can be wrong are asymmetric. Gating a lesson that should be
free costs a signup that never happens; ungating one that should be paid gives
the course away. Neither shows up as an error in the UI, so the roster is
checked against the real content tree rather than a fixture.

The ordering assertion is the one with history: the free list used to be the
first N ids of each folder in file-name order, which is not teaching order.
Alphabetically the beginner track starts at `entanglement`, so a count of three
handed out the last two lessons of the track and gated the first two.
"""

import pytest
from fastapi import HTTPException

import app.routes.lessons as lessons_route

from app.routes.lessons import get_lesson
from app.services import access as access_service
from app.services.access import (
    ALL_LESSONS_FREE,
    FREE_LESSONS,
    TRACK_ORDER,
    get_all_free_lessons,
    get_free_count,
    is_lesson_free,
)
from app.services.lesson_content import LEVELS, _lesson_paths


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


def test_roster_matches_the_content_tree():
    index = _lesson_paths()

    for level in LEVELS:
        on_disk = {lid for lid, (lvl, _) in index.items() if lvl == level}
        assert set(TRACK_ORDER[level]) == on_disk, f"{level} roster has drifted"


def test_free_lessons_are_the_first_of_each_track_in_curriculum_order():
    for track, ids in TRACK_ORDER.items():
        count = get_free_count(track)
        assert [lid for lid in ids if is_lesson_free(lid)] == ids[:count]


def test_every_lesson_is_free_while_the_tier_is_off():
    assert ALL_LESSONS_FREE is True

    free = get_all_free_lessons()
    every_id = [lid for ids in TRACK_ORDER.values() for lid in ids]

    assert free == every_id
    assert all(is_lesson_free(lid) for lid in every_id)


def test_the_stored_tier_is_still_a_minority_of_the_course():
    """The table under the flag, so turning it back on is one line.

    FREE_LESSONS is not consulted while ALL_LESSONS_FREE is True, which is
    exactly why it needs checking here: an unexercised table drifts, and the
    drift only surfaces the day the tier comes back.
    """
    total = sum(len(ids) for ids in TRACK_ORDER.values())

    assert 0 < sum(FREE_LESSONS.values()) < total / 2
    assert set(FREE_LESSONS) == set(TRACK_ORDER)
    for track, count in FREE_LESSONS.items():
        assert 0 < count <= len(TRACK_ORDER[track])


def test_an_unknown_id_is_gated_rather_than_free():
    assert is_lesson_free("not_a_lesson") is False
    assert is_lesson_free(None) is False


def test_a_signed_out_reader_gets_a_free_lesson():
    lesson = get_lesson(DummyRequest(), "qubits_states")
    assert lesson


def test_a_signed_out_reader_gets_every_lesson_while_the_tier_is_off():
    for ids in TRACK_ORDER.values():
        for lesson_id in ids:
            assert get_lesson(DummyRequest(), lesson_id)["id"] == lesson_id


def test_a_signed_out_reader_is_refused_a_gated_lesson(monkeypatch):
    """The gate itself, with the tier patched back on.

    Nothing is gated today, so without this the route's only refusal path
    would go uncovered until the day it is needed again.
    """
    monkeypatch.setattr(access_service, "ALL_LESSONS_FREE", False)
    monkeypatch.setattr(
        lessons_route, "is_lesson_free", lambda lid: lid != "grovers_algorithm"
    )

    with pytest.raises(HTTPException) as excinfo:
        get_lesson(DummyRequest(), "grovers_algorithm")

    assert excinfo.value.status_code == 403


def test_a_signed_in_reader_gets_a_gated_lesson(monkeypatch):
    """The path that broke in the browser.

    The gate reads the caller off the Authorization header, and there is no
    global axios interceptor on the frontend: every authenticated call has to
    pass the header itself. Lesson.jsx did not, so a signed-in reader opening
    lesson three of a track was refused here and shown the generic "is the
    backend running" banner, since the client-side mirror had already decided
    they had access and so drew no sign-in card.
    """
    monkeypatch.setattr(lessons_route, "get_optional_user", lambda request: object())

    lesson = get_lesson(
        DummyRequest({"Authorization": "Bearer valid-token"}),
        "quantum_teleportation",
    )

    assert lesson["id"] == "quantum_teleportation"
