"""
Who may read a lesson, and the route that enforces it.

Since the paid tier (0017) every lesson needs an account, and past the first
two of the curriculum it needs Pro or its course bought with credits. The
rules live in services/entitlements.py; this suite drives them through the
lesson route, because the route is what a reader actually hits.

The two ways this can be wrong are asymmetric. Gating a lesson that should be
free costs a signup that never happens; ungating one that should be paid gives
the course away. Neither shows up as an error in the UI, so the roster is
checked against the real content tree rather than a fixture.
"""

import pytest
from fastapi import HTTPException

import app.routes.lessons as lessons_route
from app.routes.lessons import get_lesson
from app.services import entitlements
from app.services.access import TRACK_ORDER
from app.services.course_certificates import COURSES
from app.services.entitlements import COURSE_OF, FREE_LESSONS, Entitlements
from app.services.lesson_content import LEVELS, _lesson_paths


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


SIGNED_IN = object()


@pytest.fixture
def signed_in(monkeypatch):
    monkeypatch.setattr(lessons_route, "get_authenticated_user", lambda request: SIGNED_IN)


def _plan(monkeypatch, ent):
    monkeypatch.setattr(entitlements, "paywall_active", lambda: True)
    monkeypatch.setattr(entitlements, "load", lambda user: ent)


def test_roster_matches_the_content_tree():
    index = _lesson_paths()
    for level in LEVELS:
        on_disk = {lid for lid, (lvl, _) in index.items() if lvl == level}
        assert set(TRACK_ORDER[level]) == on_disk, f"{level} roster has drifted"


def test_the_free_lessons_open_the_curriculum():
    # The first two lessons, then the whole Mathematical Toolkit (Course 0).
    assert FREE_LESSONS[:2] == ("qubits_states", "single_gates")
    assert TRACK_ORDER["beginner"][:2] == list(FREE_LESSONS[:2])
    assert FREE_LESSONS[2:] == {key: ids for key, _c, _t, ids, _p in COURSES}["toolkit"]


def test_every_lesson_belongs_to_a_course():
    every_id = {lid for ids in TRACK_ORDER.values() for lid in ids}
    assert set(COURSE_OF) == every_id


def test_a_signed_out_reader_is_refused_even_a_free_lesson():
    with pytest.raises(HTTPException) as excinfo:
        get_lesson(DummyRequest(), "qubits_states")
    assert excinfo.value.status_code == 401


def test_everything_opens_while_billing_is_off(signed_in):
    for ids in TRACK_ORDER.values():
        for lesson_id in ids:
            assert get_lesson(DummyRequest(), lesson_id)["id"] == lesson_id


def test_a_free_account_reads_the_free_two(signed_in, monkeypatch):
    _plan(monkeypatch, Entitlements())
    for lesson_id in FREE_LESSONS:
        assert get_lesson(DummyRequest(), lesson_id)["id"] == lesson_id


def test_a_free_account_is_refused_the_third_lesson_with_its_course(signed_in, monkeypatch):
    _plan(monkeypatch, Entitlements())
    with pytest.raises(HTTPException) as excinfo:
        get_lesson(DummyRequest(), "superposition")
    assert excinfo.value.status_code == 402
    assert excinfo.value.detail["code"] == "locked"
    assert excinfo.value.detail["kind"] == "course"
    assert excinfo.value.detail["item"] == "foundations"


def test_an_unknown_lesson_is_a_404_not_a_paywall(signed_in, monkeypatch):
    _plan(monkeypatch, Entitlements())
    with pytest.raises(HTTPException) as excinfo:
        get_lesson(DummyRequest(), "not_a_lesson")
    assert excinfo.value.status_code == 404


def test_a_bought_course_opens_its_lessons_and_no_others(signed_in, monkeypatch):
    ent = Entitlements()
    ent.unlocks["course"].add("search")
    _plan(monkeypatch, ent)
    assert get_lesson(DummyRequest(), "grovers_algorithm")["id"] == "grovers_algorithm"
    with pytest.raises(HTTPException) as excinfo:
        get_lesson(DummyRequest(), "qft")
    assert excinfo.value.status_code == 402


def test_pro_and_admin_open_everything(signed_in, monkeypatch):
    for ent in (Entitlements(pro=True), Entitlements(admin=True)):
        _plan(monkeypatch, ent)
        assert get_lesson(DummyRequest(), "surface_code")["id"] == "surface_code"
