"""
Who the admin API lets in.

The negative cases are the ones that matter, exactly as in
test_completion_rules.py. `require_admin` is the only thing standing between a
signed-in learner and every other learner's progress at the API level -- the
database's own `public.is_admin()` would still refuse the queries, but a guard
that let the wrong caller through would turn every admin handler into a screen
of zeroes at best and a rewritten policy away from a leak at worst.

So: a learner is refused, a suspended admin is refused, an account with no
profile row is refused, and only an active admin gets through.
"""

from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.routes.admin import ROLES, require_admin, set_user_role, set_user_suspension
from app.routes.admin import RoleRequest, SuspendRequest
from conftest import resolve

UID = "11111111-1111-1111-1111-111111111111"
OTHER = "22222222-2222-2222-2222-222222222222"
ADMIN = SimpleNamespace(id=UID, email="qualium.ai@gmail.com", token="valid-token")
AUTHED = {"authorization": "Bearer valid-token"}


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


class FakeQuery:
    """A postgrest chain that ignores every filter and answers in order.

    `answers` is one row-set per execute() call, because a write route runs two
    queries against the same table: require_admin reads the caller's own
    profile first, then the handler updates someone else's. A fake that gave
    both the same answer would either refuse the admin or report the update
    against the guard's row.
    """

    def __init__(self, answers):
        self.answers = list(answers)
        self.updated = None

    def select(self, *args, **kwargs):
        return self

    def update(self, patch):
        self.updated = patch
        return self

    def eq(self, *args):
        return self

    def execute(self):
        rows = self.answers.pop(0) if self.answers else []
        return SimpleNamespace(data=rows, count=len(rows))


def patch_profile(*answers):
    """Stand in for `user_db(user).table(...)`, answering each query in turn."""
    query = FakeQuery(answers)
    return patch(
        "app.routes.admin.user_db",
        return_value=SimpleNamespace(table=lambda _name: query),
    ), query


ACTIVE_ADMIN = [{"role": "admin", "suspended_at": None}]


def authenticate(user=ADMIN):
    return patch("app.routes.admin.get_authenticated_user", return_value=user)


# ── require_admin ──────────────────────────────────────────────────────────

def test_active_admin_is_allowed_through():
    db, _ = patch_profile(ACTIVE_ADMIN)
    with authenticate(), db:
        assert require_admin(DummyRequest(AUTHED)) is ADMIN


def test_learner_is_refused():
    db, _ = patch_profile([{"role": "learner", "suspended_at": None}])
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            require_admin(DummyRequest(AUTHED))
    assert exc.value.status_code == 403


def test_suspended_admin_is_refused():
    # The role alone is not enough. `public.is_admin()` says the same thing in
    # SQL, so a suspended admin is refused at both boundaries rather than at
    # one of them.
    db, _ = patch_profile([{"role": "admin", "suspended_at": "2026-01-01T00:00:00Z"}])
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            require_admin(DummyRequest(AUTHED))
    assert exc.value.status_code == 403
    assert "suspended" in exc.value.detail.lower()


def test_account_with_no_profile_row_is_refused():
    # An account whose signup trigger did not fire. Not an admin, by definition
    # of a column that does not exist -- and treating a missing row as anything
    # but a refusal is how a broken trigger becomes a privilege.
    db, _ = patch_profile([])
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            require_admin(DummyRequest(AUTHED))
    assert exc.value.status_code == 403


def test_an_unauthenticated_caller_never_reaches_the_role_check():
    # get_authenticated_user raises first, so no profile query is made at all.
    def refuse(_request):
        raise HTTPException(status_code=401, detail="Authentication required")

    with patch("app.routes.admin.get_authenticated_user", side_effect=refuse):
        with pytest.raises(HTTPException) as exc:
            require_admin(DummyRequest())
    assert exc.value.status_code == 401


# ── the two write actions ──────────────────────────────────────────────────

def test_role_must_be_one_the_schema_allows():
    # profiles_role_known is a CHECK constraint, so an unknown role would come
    # back as an opaque 502 from db_errors. Refusing it here says what is wrong.
    db, _ = patch_profile(ACTIVE_ADMIN)
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            resolve(set_user_role(DummyRequest(AUTHED), OTHER, RoleRequest(role="superuser")))
    assert exc.value.status_code == 400
    assert set(ROLES) == {"learner", "admin"}


def test_an_admin_cannot_change_their_own_role():
    # The database trigger refuses this too. This check exists so the operator
    # gets a sentence instead of a constraint violation.
    db, _ = patch_profile(ACTIVE_ADMIN)
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            resolve(set_user_role(DummyRequest(AUTHED), UID, RoleRequest(role="learner")))
    assert exc.value.status_code == 400


def test_an_admin_cannot_suspend_themselves():
    db, _ = patch_profile(ACTIVE_ADMIN)
    with authenticate(), db:
        with pytest.raises(HTTPException) as exc:
            resolve(set_user_suspension(DummyRequest(AUTHED), UID, SuspendRequest(suspended=True)))
    assert exc.value.status_code == 400


def test_restoring_an_account_clears_the_reason():
    # profiles_suspended_reason_needs_suspension refuses a reason with no
    # suspension, so an un-suspend that left the reason behind would fail the
    # constraint -- and, if it did not, would show the account as suspended.
    db, query = patch_profile(ACTIVE_ADMIN, [{"id": OTHER, "suspended_at": None, "suspended_reason": None}])
    with authenticate(), db:
        resolve(set_user_suspension(DummyRequest(AUTHED), OTHER, SuspendRequest(suspended=False)))
    assert query.updated == {"suspended_at": None, "suspended_reason": None}


def test_suspending_records_an_instant_and_the_reason():
    db, query = patch_profile(ACTIVE_ADMIN, [{"id": OTHER, "suspended_at": None, "suspended_reason": None}])
    with authenticate(), db:
        resolve(set_user_suspension(
            DummyRequest(AUTHED), OTHER, SuspendRequest(suspended=True, reason="  spam  "),
        ))
    assert query.updated["suspended_reason"] == "spam"
    assert query.updated["suspended_at"] is not None


def test_a_blank_reason_is_stored_as_no_reason():
    # An empty string would satisfy the "reason needs a suspension" constraint
    # and then render as an empty Reason line on the detail page.
    db, query = patch_profile(ACTIVE_ADMIN, [{"id": OTHER, "suspended_at": None, "suspended_reason": None}])
    with authenticate(), db:
        resolve(set_user_suspension(
            DummyRequest(AUTHED), OTHER, SuspendRequest(suspended=True, reason="   "),
        ))
    assert query.updated["suspended_reason"] is None
