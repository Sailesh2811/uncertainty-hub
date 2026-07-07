import asyncio
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.auth import get_authenticated_user


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


def test_requires_bearer_token():
    req = DummyRequest()

    with pytest.raises(HTTPException) as exc:
        asyncio.run(get_authenticated_user(req))

    assert exc.value.status_code == 401


def test_returns_user_for_valid_bearer_token():
    req = DummyRequest({"authorization": "Bearer valid-token"})

    with patch("app.auth.supabase.auth.get_user", return_value=SimpleNamespace(user=SimpleNamespace(id="u1", email="student@example.com"))):
        user = asyncio.run(get_authenticated_user(req))

    assert user.email == "student@example.com"
