"""
Database access, as the caller.

WHAT CHANGED, AND WHY IT MATTERS
--------------------------------
This module used to export a single `supabase` client built from the
service_role key. service_role bypasses Row Level Security, which meant every
`.eq("user_id", user.id)` in a route was load-bearing *authorization*, not a
narrowing of a result the database had already limited. Forget one on a new
route -- and a route is added every few weeks -- and any signed-in caller can
read or delete any other user's row by id, with nothing in the schema, the
policies or the type system to stop them. The RLS policies were written, and
then bypassed on every single request.

Now a request talks to PostgREST as the user who made it, carrying their own
access token. The policies in supabase/migrations are the boundary, they are
tested in supabase/tests/01_schema_assertions.sql, and a missing filter is a
bug that returns too little rather than a hole that returns too much.

The `.eq("user_id", ...)` filters stay anyway. They are how the query finds its
index (every table leads with user_id), and they document intent. They are just
no longer the only thing standing between two users.

WHAT STILL NEEDS service_role
-----------------------------
One kind of thing: writing rows the user must not be able to write for
themselves. Two tables are like that, for the same reason:

  * `user_achievements` -- a client that could insert there could award itself
    every badge, so the award path uses `service_db()`.
  * `contest_sessions` -- a client that could write there could write itself a
    perfect contest score, so starting, autosaving and grading an attempt all go
    through `service_db()` in routes/contests.py (see migration 0009).

Anything reached that way is filtered by hand, because nothing else is
filtering it. Reach for it only when a policy genuinely cannot express the
rule, and say why at the call site.

CLIENT LIFETIME
---------------
A PostgREST client is built per request, because the token it carries is. That
is cheap (~0.4 ms, measured) and, more importantly, it is thread-safe: FastAPI
runs these blocking handlers in a threadpool, so mutating one shared client's
auth header per request would let two concurrent requests swap identities.

The underlying httpx client is shared, so connection pooling and TLS session
reuse survive. httpx.Client is documented thread-safe.
"""

import os

import httpx
from dotenv import load_dotenv
from postgrest import SyncPostgrestClient

load_dotenv()

SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").rstrip("/")

# The anon key. It grants nothing on its own -- it identifies the project, and
# the user's bearer token is what says who is asking. Publishable by design:
# this is the same key the browser ships with.
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")

# The service_role key. Bypasses RLS entirely. See "WHAT STILL NEEDS
# service_role" above; SUPABASE_KEY is accepted as the old name so an existing
# deployment does not break on the rename.
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY") or os.getenv("SUPABASE_KEY")

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL must be set in backend/.env")
if not SUPABASE_ANON_KEY:
    raise RuntimeError(
        "SUPABASE_ANON_KEY must be set in backend/.env. It is the project's "
        "public key (Dashboard -> Settings -> API -> anon/public); requests are "
        "authorized by the caller's own access token, not by this key."
    )
if not SUPABASE_SERVICE_KEY:
    raise RuntimeError("SUPABASE_SERVICE_KEY must be set in backend/.env")

REST_URL = f"{SUPABASE_URL}/rest/v1"

# One connection pool for the process. The timeout is deliberately finite: a
# hung database connection would otherwise hold a threadpool worker forever and
# take the API down with it.
_http = httpx.Client(
    timeout=httpx.Timeout(15.0, connect=5.0),
    limits=httpx.Limits(max_connections=50, max_keepalive_connections=20),
)


def _client(api_key: str, bearer: str) -> SyncPostgrestClient:
    return SyncPostgrestClient(
        REST_URL,
        headers={"apikey": api_key, "Authorization": f"Bearer {bearer}"},
        http_client=_http,
    )


def user_db(user) -> SyncPostgrestClient:
    """PostgREST as the authenticated caller. RLS applies.

    Takes the `AuthenticatedUser` from `get_authenticated_user(request)`, whose
    `token` is the access token that was already verified in app/auth.py. This
    is the client every route should use.
    """
    if not user.token:
        # Only reachable if a caller was constructed by hand rather than from a
        # request. Failing loudly beats silently falling back to a client with
        # no identity, which RLS would answer with an empty result -- a bug that
        # looks like "the user has no data".
        raise RuntimeError("Cannot build a user database client without an access token")
    return _client(SUPABASE_ANON_KEY, user.token)


def service_db() -> SyncPostgrestClient:
    """PostgREST as service_role. BYPASSES RLS -- filter every query by hand.

    See the module docstring. If you are reaching for this because a policy is
    inconvenient, write the policy instead.
    """
    return _client(SUPABASE_SERVICE_KEY, SUPABASE_SERVICE_KEY)


def anon_db() -> SyncPostgrestClient:
    """PostgREST as the anon role. RLS applies, and sees only public rows.

    For a public route that reads a table everyone may read (the tool price
    list on /api/billing), so it need not reach for service_db().
    """
    return _client(SUPABASE_ANON_KEY, SUPABASE_ANON_KEY)
