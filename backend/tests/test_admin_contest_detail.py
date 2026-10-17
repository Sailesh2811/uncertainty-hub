"""Admin contest detail: whose attempts the roster lists, by contest kind."""

from types import SimpleNamespace
from unittest.mock import patch

from app.routes import admin_contests as routes

ADMIN = SimpleNamespace(id="a", email="admin@example.com")
A, B = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"


class Q:
    def __init__(self, rows): self.rows = rows
    def __getattr__(self, _): return lambda *a, **k: self
    def execute(self): return SimpleNamespace(data=self.rows)


def session(uid, score, points):
    return {"user_id": uid, "status": "submitted", "started_at": "2026-10-01T10:00:00+00:00",
            "expires_at": "2026-10-01T11:00:00+00:00", "submitted_at": "2026-10-01T10:30:00+00:00",
            "score": score, "total": 3, "passed": True, "points": points}


def detail(visibility, invites):
    contest = {"id": "c", "slug": "weekly", "visibility": visibility, "status": "live",
               "starts_at": None, "ends_at": None, "duration_minutes": 60}
    tables = {
        "contest_invites": invites,
        "contest_sessions": [session(A, 2, 220), session(B, 3, 340)],
        "profiles": [{"id": A, "full_name": "Ada", "email": "ada@example.com"},
                     {"id": B, "full_name": "Bo", "email": "bo@example.com"}],
    }
    db = SimpleNamespace(table=lambda n: Q(tables[n]))
    with patch.object(routes, "require_admin", return_value=ADMIN), \
         patch.object(routes, "_load_contest", return_value=contest), \
         patch.object(routes, "user_db", return_value=db), \
         patch.object(routes.rules, "contest_phase", return_value="live"):
        return routes.get_contest(None, "c")


def test_a_public_contest_lists_whoever_entered_with_points_and_no_orphans():
    out = detail("public", [])
    assert [p["email"] for p in out["participants"]] == ["bo@example.com", "ada@example.com"]
    assert [p["points"] for p in out["participants"]] == [340, 220]
    assert out["orphan_sessions"] == []


def test_an_invite_contest_still_lists_the_invites_and_surfaces_an_uninvited_attempt():
    out = detail("invite", [{"id": 1, "email": "ada@example.com", "user_id": A, "invited_at": "x"}])
    assert [p["email"] for p in out["participants"]] == ["ada@example.com"]
    assert out["participants"][0]["points"] == 220
    assert out["orphan_sessions"] == [B]
