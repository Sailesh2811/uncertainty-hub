"""
A suspended account's token stops working at the API (services/suspension.py).

0008 left this as a known gap: a suspension signed the browser out and closed
the admin portal, but a token already issued kept working on every other route
until it expired. The check is a set lookup inside get_authenticated_user, so
these tests pin both halves: the 403, and how the set is kept.
"""

from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.auth import get_authenticated_user
from app.services import suspension

UID = "11111111-1111-1111-1111-111111111111"
OTHER = "22222222-2222-2222-2222-222222222222"
USER = SimpleNamespace(id=UID, email="a@example.com", token="t")


class DummyRequest:
    headers = {"authorization": "Bearer valid-token"}


def _call():
    with patch("app.auth.verify_access_token", return_value=USER):
        return get_authenticated_user(DummyRequest())


def test_an_active_account_passes():
    assert _call() is USER


def test_a_suspended_account_is_refused_with_403():
    suspension.note(UID, True)
    with pytest.raises(HTTPException) as e:
        _call()
    assert e.value.status_code == 403
    assert "suspended" in e.value.detail


def test_restoring_an_account_lets_it_back_in_at_once():
    suspension.note(UID, True)
    suspension.note(UID, False)
    assert _call() is USER


def test_one_suspension_does_not_touch_another_account():
    suspension.note(OTHER, True)
    assert _call() is USER


class _Profiles:
    def __init__(self, rows=None, error=None):
        self.rows, self.error = rows, error

    def __getattr__(self, _name):
        return lambda *a, **k: self

    @property
    def not_(self):
        return self

    def execute(self):
        if self.error:
            raise self.error
        return SimpleNamespace(data=self.rows)


def test_a_refresh_replaces_the_set_from_profiles():
    suspension.note(OTHER, True)
    client = SimpleNamespace(table=lambda _n: _Profiles(rows=[{"id": UID}]))
    with patch("app.db.service_db", return_value=client):
        suspension._refresh()
    assert suspension.is_suspended(UID)
    assert not suspension.is_suspended(OTHER), "a restore made elsewhere is picked up"


def test_a_failed_refresh_keeps_the_last_known_set():
    # Fails open on purpose: a database blip must not refuse every request.
    suspension.note(UID, True)
    client = SimpleNamespace(table=lambda _n: _Profiles(error=RuntimeError("down")))
    with patch("app.db.service_db", return_value=client):
        suspension._refresh()
    assert suspension.is_suspended(UID)
    assert suspension._refreshing is False, "a failure must not wedge future refreshes"
