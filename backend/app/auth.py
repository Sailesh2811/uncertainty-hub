"""
Request authentication.

The caller's identity comes from the Supabase access token in the Authorization
header, and that token is verified *locally* against the project's published
signing keys.

It used to be checked by calling `supabase.auth.get_user(jwt=token)`, which is
an HTTP round-trip to the Supabase auth server on every single request —
measured at ~165 ms, on top of the ~170 ms the route's own query costs. Nothing
in that response was used except the uid, and a Supabase access token is a
signed JWT that already carries the uid in its `sub` claim. The round-trip was
fetching a value we were already holding.

Verifying locally is a signature check: CPU-only, microseconds, and safe to
call from an async handler without stalling the event loop. The one network
fetch is the JWKS document, which PyJWKClient caches for the process and
refetches only when a token arrives signed by a key it has not seen — i.e.
after a key rotation, which is exactly when a refetch is correct.

Two signing schemes are supported, because Supabase projects come both ways:

  * asymmetric (ES256/RS256), published at `/auth/v1/.well-known/jwks.json`.
    This is what this project uses.
  * the legacy shared secret (HS256), used when SUPABASE_JWT_SECRET is set.

If an HS256 token arrives and no secret is configured, it is rejected rather
than trusted — the alternative is the `alg: none`/algorithm-confusion family of
bugs, where an attacker picks the algorithm the verifier will accept.
"""

import logging
import os
from dataclasses import dataclass
from functools import lru_cache
from typing import Optional

import jwt
from fastapi import HTTPException, Request
from jwt import PyJWKClient

from app.services import suspension

logger = logging.getLogger(__name__)

SUPABASE_URL = (os.environ.get("SUPABASE_URL") or "").rstrip("/")

# Set only on legacy projects. Absent here; see the module docstring.
SUPABASE_JWT_SECRET = os.environ.get("SUPABASE_JWT_SECRET")

# Supabase stamps every user access token with this audience. Verifying it
# stops a token minted for some other audience by the same issuer from being
# replayed here.
EXPECTED_AUDIENCE = "authenticated"

ASYMMETRIC_ALGORITHMS = ("ES256", "RS256")
SYMMETRIC_ALGORITHMS = ("HS256",)

# How long a cached JWKS document is reused before PyJWKClient refetches it.
# An unknown `kid` forces a refetch regardless, so this only bounds how long a
# *revoked* key stays cached.
JWKS_CACHE_SECONDS = 600


@dataclass(frozen=True)
class AuthenticatedUser:
    """The caller, as far as the API is concerned.

    Rows are keyed by `id` (the uid from the `sub` claim) and never by email —
    see CLAUDE.md and supabase/migrations/0001_foundation.sql for why.

    `token` is the verified access token this user presented, carried so that
    `app.db.user_db()` can talk to PostgREST *as them* and let the RLS policies
    do the authorizing. It is the same string that was just checked a few lines
    below; keeping it here is what stops every route re-reading the header.

    Never log it and never put it in a response: it is a bearer credential for
    the whole of this user's data until it expires.
    """

    id: str
    email: Optional[str] = None
    token: Optional[str] = None


@lru_cache(maxsize=1)
def _jwk_client() -> PyJWKClient:
    """The JWKS client, built once per process.

    The document is public — it is the public half of the signing keypair — so
    no apikey header is needed to fetch it.
    """
    if not SUPABASE_URL:
        raise RuntimeError("SUPABASE_URL must be set to verify access tokens")
    return PyJWKClient(
        f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json",
        cache_keys=True,
        cache_jwk_set=True,
        lifespan=JWKS_CACHE_SECONDS,
        timeout=10,
    )


def verify_access_token(token: str) -> AuthenticatedUser:
    """Verify a Supabase access token and return who it belongs to.

    Raises HTTPException(401) for anything that is not a currently valid token
    for this project. The reason is logged but never returned: telling a caller
    *why* their token failed narrows the search for a forgery.
    """
    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError as exc:
        raise _unauthenticated("malformed token header", exc)

    algorithm = header.get("alg")

    if algorithm in ASYMMETRIC_ALGORITHMS:
        try:
            key = _jwk_client().get_signing_key_from_jwt(token).key
        except Exception as exc:
            # An unreachable JWKS endpoint is not the caller's fault, but the
            # only safe answer is still "not authenticated" — we cannot confirm
            # the signature, so we must not act on the token.
            raise _unauthenticated("could not resolve the signing key", exc)
        algorithms = list(ASYMMETRIC_ALGORITHMS)
    elif algorithm in SYMMETRIC_ALGORITHMS:
        if not SUPABASE_JWT_SECRET:
            raise _unauthenticated(
                f"token signed with {algorithm} but SUPABASE_JWT_SECRET is not configured",
                None,
            )
        key = SUPABASE_JWT_SECRET
        algorithms = list(SYMMETRIC_ALGORITHMS)
    else:
        # Includes `alg: none`. Never negotiate the algorithm with the token.
        raise _unauthenticated(f"unsupported token algorithm {algorithm!r}", None)

    try:
        claims = jwt.decode(
            token,
            key,
            algorithms=algorithms,
            audience=EXPECTED_AUDIENCE,
            # Signature, expiry and audience are all verified. `iss` is not
            # pinned: self-hosted and custom-domain projects issue under a
            # different host than SUPABASE_URL, and the signing key already
            # establishes who minted this.
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError as exc:
        raise _unauthenticated("token failed verification", exc)

    subject = claims.get("sub")
    if not subject:
        raise _unauthenticated("token carries no subject", None)

    return AuthenticatedUser(id=subject, email=claims.get("email"), token=token)


def _unauthenticated(reason: str, exc: Optional[BaseException]) -> HTTPException:
    logger.info("Rejected access token: %s%s", reason, f" ({exc})" if exc else "")
    return HTTPException(status_code=401, detail="Invalid authentication token")


def get_authenticated_user(request: Request) -> AuthenticatedUser:
    """Resolve the caller from the request's Authorization header.

    Synchronous on purpose. It no longer performs any I/O on the hot path, so
    there is nothing to await, and keeping it sync is what lets the DB routes
    be plain `def` handlers that FastAPI runs in its threadpool.
    """
    authorization = request.headers.get("authorization", "")
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")

    user = verify_access_token(token)
    # A set lookup, not a query: see services/suspension.py. A suspended
    # account's token stops working here within one refresh of the list, and
    # at once on the process that suspended it.
    if suspension.is_suspended(user.id):
        raise HTTPException(status_code=403, detail="This account is suspended.")
    return user


def get_optional_user(request: Request) -> Optional[AuthenticatedUser]:
    """The caller if they presented a valid token, otherwise None.

    For endpoints that are open to signed-out visitors but still want to know
    who is calling — /api/simulate/custom runs inside the free lessons, so it
    cannot require a token, but it can rate-limit a known account by uid
    instead of lumping it in with everyone behind the same IP.

    A bad token is treated as no token, not as an error: the caller was not
    claiming anything the endpoint needs.
    """
    try:
        return get_authenticated_user(request)
    except HTTPException:
        return None
