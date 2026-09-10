"""
One place to turn a database failure into an HTTP response.

Note on this library version: postgrest 2.x `APIResponse` carries only `data`
and `count` — there is no `.error` attribute to check. A failed query *raises*
`APIError` instead. Left unhandled that becomes a bare 500 whose body is the
raw Postgres message, which names tables, columns and constraints to anyone who
can provoke one. Routes therefore run their queries through `run_query`, which
logs the real error server-side and returns something safe and actionable to
the caller.

Deliberately narrow: only APIError and transport errors are converted. A
TypeError or AttributeError from a mistake in route code is a bug, not a
database outage, and should keep surfacing as a loud 500 rather than being
dressed up as "the database is unavailable".
"""

import logging

import httpx
from fastapi import HTTPException
from postgrest.exceptions import APIError

logger = logging.getLogger(__name__)

# Postgres SQLSTATE 54000 (program_limit_exceeded), raised by the
# public.enforce_row_quota() trigger in supabase/migrations/0001_foundation.sql
# when a user is already at a table's per-user cap.
#
# It needs its own branch because it is the one database error here that is the
# *caller's* to fix. Left in the generic bucket it becomes "Could not save your
# circuit. Please try again." — advice that can only ever fail, since retrying
# is exactly what will not work.
QUOTA_EXCEEDED = "54000"


def run_query(query, action):
    """
    Execute a supabase-py query chain and return its response.

    `action` completes the sentence "Could not ..." in the message shown to the
    caller, so phrase it from their point of view ("save your snippet"), not
    the schema's ("insert into saved_code").
    """
    try:
        return query.execute()
    except APIError as exc:
        if exc.code == QUOTA_EXCEEDED:
            # The trigger's own message names the table and the cap, which is
            # not something to hand a user; its `hint` is the actionable half
            # and is safe, so that is what goes out.
            logger.info("Quota refused a write while trying to %s: %s", action, exc.message)
            raise HTTPException(
                status_code=409,
                detail=exc.hint or "You have reached the saved-item limit. "
                                   "Delete something you no longer need, then try again.",
            ) from exc

        # exc.details and exc.hint routinely contain column and constraint
        # names, so they go to the log and never into the response body.
        logger.error(
            "Database error while trying to %s: code=%s message=%s details=%s hint=%s",
            action, exc.code, exc.message, exc.details, exc.hint,
        )
        raise HTTPException(
            status_code=502,
            detail=f"Could not {action}. Please try again.",
        ) from exc
    except httpx.HTTPError as exc:
        # Supabase unreachable, DNS failure, timeout. Distinct from the above:
        # nothing is wrong with the request, so a retry may well succeed.
        logger.error("Could not reach the database while trying to %s: %s", action, exc)
        raise HTTPException(
            status_code=502,
            detail=f"Could not {action} — the database is unreachable. Please try again.",
        ) from exc


def require_rows(response, action):
    """
    Return `response.data`, or fail if the write reported no rows.

    A write that affects zero rows is not a success with nothing to show: it
    means the row was not created. Returning `{"status": "ok"}` for it, as the
    save route used to, tells the user their work is stored when it is not.
    """
    if not response.data:
        logger.error("Query to %s reported success but affected no rows", action)
        raise HTTPException(
            status_code=502,
            detail=f"Could not {action}. Please try again.",
        )
    return response.data
