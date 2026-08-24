"""
Token verification.

The token is checked locally against the project's signing key rather than by
calling the Supabase auth server, so these tests mint real tokens with a real
ES256 keypair and assert the verifier accepts exactly the valid ones. The
generated key never leaves the test — the point is to exercise the actual
signature path, not to mock it away.
"""

from unittest.mock import patch

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException

from app import auth as auth_module
from app.auth import EXPECTED_AUDIENCE, get_authenticated_user, verify_access_token

import datetime


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


@pytest.fixture(scope="module")
def keypair():
    private = ec.generate_private_key(ec.SECP256R1())
    return private, private.public_key()


def _token(private_key, *, sub="u1", email="student@example.com", audience=EXPECTED_AUDIENCE,
           expires_in=3600, algorithm="ES256", key=None):
    now = datetime.datetime.now(datetime.timezone.utc)
    claims = {
        "sub": sub,
        "email": email,
        "aud": audience,
        "exp": now + datetime.timedelta(seconds=expires_in),
        "iat": now,
    }
    return jwt.encode(claims, key or private_key, algorithm=algorithm)


@pytest.fixture
def trusted(keypair):
    """Point the verifier at the test keypair instead of the real JWKS."""
    _private, public = keypair

    class _Key:
        key = public

    class _Client:
        def get_signing_key_from_jwt(self, _token):
            return _Key()

    with patch.object(auth_module, "_jwk_client", lambda: _Client()):
        yield


# ── header handling ─────────────────────────────────────────────────────────

def test_requires_bearer_token():
    with pytest.raises(HTTPException) as exc:
        get_authenticated_user(DummyRequest())
    assert exc.value.status_code == 401


def test_rejects_empty_bearer_token():
    with pytest.raises(HTTPException) as exc:
        get_authenticated_user(DummyRequest({"authorization": "Bearer   "}))
    assert exc.value.status_code == 401


# ── signature verification ──────────────────────────────────────────────────

def test_returns_user_for_a_validly_signed_token(keypair, trusted):
    private, _public = keypair
    req = DummyRequest({"authorization": f"Bearer {_token(private)}"})

    user = get_authenticated_user(req)

    assert user.id == "u1"
    assert user.email == "student@example.com"


def test_rejects_a_token_signed_by_someone_else(trusted):
    impostor = ec.generate_private_key(ec.SECP256R1())

    with pytest.raises(HTTPException) as exc:
        verify_access_token(_token(impostor))

    assert exc.value.status_code == 401


def test_rejects_an_expired_token(keypair, trusted):
    private, _public = keypair

    with pytest.raises(HTTPException) as exc:
        verify_access_token(_token(private, expires_in=-60))

    assert exc.value.status_code == 401


def test_rejects_a_token_for_a_different_audience(keypair, trusted):
    private, _public = keypair

    with pytest.raises(HTTPException) as exc:
        verify_access_token(_token(private, audience="some-other-service"))

    assert exc.value.status_code == 401


def test_rejects_a_token_with_no_subject(keypair, trusted):
    private, _public = keypair

    with pytest.raises(HTTPException) as exc:
        verify_access_token(_token(private, sub=None))

    assert exc.value.status_code == 401


# ── algorithm confusion ─────────────────────────────────────────────────────

def test_rejects_hs256_when_no_shared_secret_is_configured(trusted):
    """The caller does not get to pick an algorithm we will accept unverified.

    An HS256 token signed with a guessed secret must be refused outright when
    the project has no shared secret configured — not fall through to the
    asymmetric path, and certainly not be trusted.
    """
    forged = jwt.encode(
        {"sub": "attacker", "aud": EXPECTED_AUDIENCE, "exp": 9999999999},
        "not-the-secret-but-long-enough-to-avoid-a-warning",
        algorithm="HS256",
    )

    with patch.object(auth_module, "SUPABASE_JWT_SECRET", None):
        with pytest.raises(HTTPException) as exc:
            verify_access_token(forged)

    assert exc.value.status_code == 401


def test_rejects_an_unsigned_token(trusted):
    unsigned = jwt.encode(
        {"sub": "attacker", "aud": EXPECTED_AUDIENCE, "exp": 9999999999},
        key=None,
        algorithm="none",
    )

    with pytest.raises(HTTPException) as exc:
        verify_access_token(unsigned)

    assert exc.value.status_code == 401


def test_rejects_a_malformed_token(trusted):
    with pytest.raises(HTTPException) as exc:
        verify_access_token("not-a-jwt")

    assert exc.value.status_code == 401


# ── failure modes never leak why ────────────────────────────────────────────

def test_the_reason_for_rejection_is_never_returned(keypair, trusted):
    private, _public = keypair

    with pytest.raises(HTTPException) as exc:
        verify_access_token(_token(private, expires_in=-60))

    # "expired" vs "bad signature" narrows the search for a forgery. One
    # message for every failure; the detail goes to the log.
    assert exc.value.detail == "Invalid authentication token"
