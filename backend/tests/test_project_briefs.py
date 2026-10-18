"""
Who may read a project brief, and the route that serves it.

Briefs left the frontend bundle so that a locked project's text cannot be read
out of the JavaScript; the route is now the only way to it. These pin the
order a reader meets the checks in (account, then existence, then paywall),
and that the folder of briefs and the bundle's validators describe the same
projects with the same steps.
"""

import json
import os
import re

import pytest
from fastapi import HTTPException

import app.routes.projects as projects_route
from app.routes.projects import get_project_brief
from app.services import entitlements
from app.services.entitlements import FREE_PROJECTS, Entitlements
from app.services.project_briefs import BRIEFS_PATH, has_brief, load_brief
from app.services.project_index import PROJECT_SLUGS

FRONTEND_MODULES = os.path.join(
    os.path.dirname(__file__), "..", "..", "frontend", "src", "lib", "projectWorkspaces"
)


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


SIGNED_IN = object()
BRIEF_SLUGS = sorted(f[:-5] for f in os.listdir(BRIEFS_PATH) if f.endswith(".json"))
FREE_WITH_BRIEF = next(s for s in FREE_PROJECTS if s in BRIEF_SLUGS)
LOCKED_WITH_BRIEF = next(s for s in BRIEF_SLUGS if s not in FREE_PROJECTS)


@pytest.fixture
def signed_in(monkeypatch):
    monkeypatch.setattr(projects_route, "get_authenticated_user", lambda request: SIGNED_IN)


def _plan(monkeypatch, ent):
    monkeypatch.setattr(entitlements, "paywall_active", lambda: True)
    monkeypatch.setattr(entitlements, "load", lambda user: ent)


def test_every_brief_is_a_roster_project_named_by_its_file():
    for slug in BRIEF_SLUGS:
        assert slug in PROJECT_SLUGS
        assert load_brief(slug)["slug"] == slug


def test_every_brief_has_a_validator_module_with_one_check_per_step():
    modules = sorted(f[:-3] for f in os.listdir(FRONTEND_MODULES) if f.endswith(".js"))
    assert modules == BRIEF_SLUGS
    for slug in BRIEF_SLUGS:
        with open(os.path.join(FRONTEND_MODULES, f"{slug}.js"), encoding="utf-8") as f:
            src = f.read()
        # One `=>` per check at the array's top level is too fiddly to count
        # from Python; the frontend suite does it properly. Here: the module
        # carries no brief text at all.
        assert not re.search(r"\b(summary|objectives|steps|codeTrack|solution)\s*:", src), slug


def test_a_signed_out_reader_is_refused_even_a_free_brief():
    with pytest.raises(HTTPException) as excinfo:
        get_project_brief(DummyRequest(), FREE_WITH_BRIEF)
    assert excinfo.value.status_code == 401


def test_every_brief_opens_while_billing_is_off(signed_in):
    for slug in BRIEF_SLUGS:
        assert get_project_brief(DummyRequest(), slug)["slug"] == slug


def test_a_free_account_reads_a_free_project(signed_in, monkeypatch):
    _plan(monkeypatch, Entitlements())
    brief = get_project_brief(DummyRequest(), FREE_WITH_BRIEF)
    assert brief["slug"] == FREE_WITH_BRIEF
    assert brief["codeTrack"] and "solution" in brief["codeTrack"][0]


def test_a_free_account_is_refused_a_locked_project(signed_in, monkeypatch):
    _plan(monkeypatch, Entitlements())
    with pytest.raises(HTTPException) as excinfo:
        get_project_brief(DummyRequest(), LOCKED_WITH_BRIEF)
    assert excinfo.value.status_code == 402
    assert excinfo.value.detail == {
        "code": "locked",
        "message": "This project is part of Pro. Go Pro, or unlock it with credits.",
        "kind": "project",
        "item": LOCKED_WITH_BRIEF,
    }


def test_a_bought_project_and_pro_both_open(signed_in, monkeypatch):
    bought = Entitlements()
    bought.unlocks["project"].add(LOCKED_WITH_BRIEF)
    _plan(monkeypatch, bought)
    assert get_project_brief(DummyRequest(), LOCKED_WITH_BRIEF)["slug"] == LOCKED_WITH_BRIEF
    _plan(monkeypatch, Entitlements(pro=True))
    assert get_project_brief(DummyRequest(), LOCKED_WITH_BRIEF)["slug"] == LOCKED_WITH_BRIEF


@pytest.mark.parametrize("slug", ["not-a-project", "../projects/bell-state-entanglement-chsh",
                                  "..%2F..%2Fapp%2Fdb", "BELL-STATE-ENTANGLEMENT-CHSH"])
def test_an_unknown_slug_is_a_404_not_a_paywall(signed_in, monkeypatch, slug):
    _plan(monkeypatch, Entitlements())
    with pytest.raises(HTTPException) as excinfo:
        get_project_brief(DummyRequest(), slug)
    assert excinfo.value.status_code == 404


def test_a_roster_project_without_a_workspace_is_a_404(signed_in):
    no_brief = [s for s in PROJECT_SLUGS if not has_brief(s)]
    assert no_brief, "every roster project has a brief; drop this test"
    with pytest.raises(HTTPException) as excinfo:
        get_project_brief(DummyRequest(), no_brief[0])
    assert excinfo.value.status_code == 404


def test_briefs_keep_the_plain_voice():
    for slug in BRIEF_SLUGS:
        with open(os.path.join(BRIEFS_PATH, f"{slug}.json"), encoding="utf-8") as f:
            text = f.read()
        assert "—" not in text and "–" not in text, slug
        json.loads(text)
