"""
Which accounts are suspended, known to the API without a query per request.

0008 made a suspension session-level: the browser signs the account out on
its next page load and the admin guard refuses it, but a token already in
flight kept working against every other route until it expired. 0018 closes
the PostgREST side with restrictive policies; this closes the API side.

`get_authenticated_user` verifies tokens locally and deliberately does no I/O,
because async routes (/api/execute, /api/tutor) call it on the event loop.
So the check is a set lookup: the suspended uids are held in memory and a
daemon thread refreshes them from `profiles` at most every REFRESH_SECONDS,
started by whichever request finds the set stale and never waited on. The
admin route updates the set the moment it suspends or restores someone, so on
one API process the effect is immediate; with several replicas the others
catch up within REFRESH_SECONDS.

Read as service_role because the question is about every account, not the
caller's own: a suspended user's policies are exactly what cannot be trusted
to answer it. The query reads one column of one table and writes nothing.

Fails open. A refresh that errors keeps the last set it had (empty at start),
because refusing every request while the database blips would turn a
moderation feature into an outage; the restrictive policies still hold for
everything written through PostgREST.
"""

import logging
import threading
import time

logger = logging.getLogger(__name__)

REFRESH_SECONDS = 60

_lock = threading.Lock()
_ids = frozenset()
_loaded_at = None  # monotonic seconds of the last attempt, None before the first
_refreshing = False


def _refresh():
    global _ids, _loaded_at, _refreshing
    try:
        from app.db import service_db  # late: importing app.auth stays free of the client

        rows = (
            service_db().table("profiles").select("id")
            .not_.is_("suspended_at", "null")
            .execute()
            .data
        )
        with _lock:
            _ids = frozenset(r["id"] for r in rows)
    except Exception:  # noqa: BLE001 -- fail open, see the module docstring
        logger.warning("Could not refresh the suspended account list", exc_info=True)
    finally:
        with _lock:
            _loaded_at = time.monotonic()
            _refreshing = False


def _maybe_refresh():
    global _refreshing
    with _lock:
        fresh = _loaded_at is not None and time.monotonic() - _loaded_at < REFRESH_SECONDS
        if fresh or _refreshing:
            return
        _refreshing = True
    threading.Thread(target=_refresh, name="suspension-refresh", daemon=True).start()


def is_suspended(uid):
    """True if this uid is known to be suspended. Never blocks."""
    _maybe_refresh()
    return uid in _ids


def note(uid, suspended):
    """Record a suspension or restore made by this process, at once."""
    global _ids
    with _lock:
        _ids = _ids | {uid} if suspended else _ids - {uid}
