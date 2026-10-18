"""
Daily activity — the days a user opened the app, for the dashboard calendar.

Only login days live here. Lesson completions are NOT duplicated into this
table: the calendar reads them from lesson_progress.completed_at, which is
already the record of when a lesson was finished. Storing them twice would let
the calendar and the progress list disagree about the same event, and there is
no version of that bug that is easy to notice.

Days are UTC dates. A user in UTC+13 rolls over early; that is a known and
accepted simplification for a streak display, and it is written down in
006_completion_rules_and_activity.sql next to the column.

These handlers are `def`, not `async def`, on purpose: supabase-py blocks.
See the note in progress.py.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Query, Request
from app.db import service_db, user_db
from app.auth import get_authenticated_user
from app.services.db_errors import run_query

router = APIRouter()

# A year of history is what the calendar can show. The cap exists so a crafted
# `days` value cannot ask for an unbounded scan.
MAX_WINDOW_DAYS = 400


def _today():
    return datetime.now(timezone.utc).date()


@router.post("/activity/ping")
def ping_activity(request: Request):
    """Record that the user was here today.

    Idempotent by primary key, so the client can call this on every app load
    without checking whether it already did — which is the point, since it has
    no reliable way to know when the UTC day rolled over.
    """
    user = get_authenticated_user(request)
    today = _today().isoformat()

    # As service_role: login_days has no user write policy since 0018, because
    # it feeds the streak in user_stats and a client could otherwise insert a
    # year of days it never visited. The uid and the day are both the server's.
    run_query(
        service_db().table("login_days").upsert(
            {"user_id": user.id, "day": today},
            on_conflict="user_id,day",
        ),
        "record your activity",
    )
    return {"status": "ok", "day": today}


@router.get("/activity")
def get_activity(
    request: Request,
    days: int = Query(default=365, ge=1, le=MAX_WINDOW_DAYS),
):
    """The user's login days within the last `days` days, newest first."""
    user = get_authenticated_user(request)

    today = _today()
    since = today.toordinal() - (days - 1)
    since_date = datetime.fromordinal(since).date().isoformat()

    result = run_query(
        user_db(user)
        .table("login_days")
        .select("day")
        .eq("user_id", user.id)
        .gte("day", since_date)
        .order("day", desc=True),
        "load your activity",
    )

    return {
        "days": [row["day"] for row in result.data],
        "today": today.isoformat(),
        "window_days": days,
    }
