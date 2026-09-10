"""
Bookmarks, achievements and the derived stats view.

Three small surfaces over supabase/migrations/0006_engagement.sql. What is
worth knowing is that they do not all trust the caller the same amount, and the
schema is what enforces the difference rather than these handlers:

  bookmarks     the user's own list. RLS lets them write it, and nothing here
                would be harmed if they wrote it by hand.
  achievements  read-only to the user; there is no insert policy at all. A
                client that could write here could award itself every badge, so
                the award path below is the one place in the API that uses the
                service-role client, and it re-derives the badge from the
                database rather than believing a request body.
  stats         a view. Nothing writes it, by construction -- see the note on
                why XP is derived in the migration.

These handlers are `def`, not `async def`, on purpose: the PostgREST client
blocks. See the note in progress.py.
"""

from typing import List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import service_db, user_db
from app.services.achievements import evaluate_achievements
from app.services.db_errors import run_query

router = APIRouter()

BOOKMARK_KINDS = ("lesson", "project", "tool")


class BookmarkRequest(BaseModel):
    kind: str
    ref_id: str = Field(min_length=1, max_length=80)


# ── stats ──────────────────────────────────────────────────────────────────

@router.get("/stats")
def get_stats(request: Request):
    """The dashboard's numbers: counts, streaks and XP, all derived.

    Every field comes from public.user_stats, which recomputes from the source
    tables on read. There is no counter to drift, so there is also nothing here
    that could need repairing.
    """
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user).table("user_stats").select("*").eq("user_id", user.id),
        "load your stats",
    )

    # The view left-joins from profiles, so a signed-in user always has a row.
    # An empty result therefore means the profile is missing -- an account whose
    # signup trigger did not fire. Reporting zeroes is right: the dashboard
    # renders, and the profile repairs itself on the next settings save.
    return {"stats": result.data[0] if result.data else None}


# ── bookmarks ──────────────────────────────────────────────────────────────

@router.get("/bookmarks")
def list_bookmarks(request: Request):
    """Everything the user has saved, newest first."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("bookmarks")
        .select("kind, ref_id, created_at")
        .eq("user_id", user.id)
        .order("created_at", desc=True),
        "load your bookmarks",
    )
    return {"bookmarks": result.data}


@router.post("/bookmarks")
def add_bookmark(request: Request, req: BookmarkRequest):
    """Save a lesson, project or tool. Saving twice is not an error."""
    user = get_authenticated_user(request)

    if req.kind not in BOOKMARK_KINDS:
        raise HTTPException(status_code=400, detail="Unknown bookmark kind")

    run_query(
        user_db(user)
        .table("bookmarks")
        .upsert(
            {"user_id": user.id, "kind": req.kind, "ref_id": req.ref_id},
            on_conflict="user_id,kind,ref_id",
        ),
        "save your bookmark",
    )
    return {"status": "ok"}


@router.delete("/bookmarks/{kind}/{ref_id}")
def remove_bookmark(request: Request, kind: str, ref_id: str):
    """Remove a bookmark. Removing one that is not there is not an error.

    Unlike the snippet and circuit routes, a missing row is not a 404 here.
    Those own something the user made and "it is gone" is news; a bookmark is a
    toggle, and the caller's intent -- that this is not bookmarked -- holds
    either way.
    """
    user = get_authenticated_user(request)

    run_query(
        user_db(user)
        .table("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("kind", kind)
        .eq("ref_id", ref_id),
        "remove your bookmark",
    )
    return {"status": "ok"}


# ── achievements ───────────────────────────────────────────────────────────

@router.get("/achievements")
def list_achievements(request: Request):
    """The badges this user has earned."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("user_achievements")
        .select("achievement_key, earned_at, context")
        .eq("user_id", user.id)
        .order("earned_at", desc=True),
        "load your achievements",
    )
    return {"achievements": result.data}


@router.post("/achievements/sync")
def sync_achievements(request: Request):
    """Award any badge the user has earned but does not yet hold.

    THE REQUEST BODY IS EMPTY, AND THAT IS THE DESIGN. The client does not name
    a badge; it asks the server to look. Every rule is evaluated against
    public.user_stats -- the same derived view the dashboard reads -- so a badge
    can only be awarded for work the database can already see. There is no
    request a client could send that awards something unearned.

    Idempotent, so the client can call it after any milestone (a lesson
    completed, a project finished) without tracking what it has already asked
    for.
    """
    user = get_authenticated_user(request)

    stats_result = run_query(
        user_db(user).table("user_stats").select("*").eq("user_id", user.id),
        "check your progress",
    )
    stats = stats_result.data[0] if stats_result.data else {}

    held_result = run_query(
        user_db(user)
        .table("user_achievements")
        .select("achievement_key")
        .eq("user_id", user.id),
        "load your achievements",
    )
    held = {row["achievement_key"] for row in held_result.data}

    earned = [key for key in evaluate_achievements(stats) if key not in held]
    if not earned:
        return {"status": "ok", "awarded": []}

    # The ONE service-role write in the API. user_achievements has no insert
    # policy -- deliberately, so a client cannot award itself anything -- which
    # means the user's own client cannot make this write however correct it is.
    # service_db() bypasses RLS, so the user_id comes from the verified token
    # above and from nowhere else.
    run_query(
        service_db()
        .table("user_achievements")
        .upsert(
            [{"user_id": user.id, "achievement_key": key} for key in earned],
            on_conflict="user_id,achievement_key",
        ),
        "record your achievements",
    )

    return {"status": "ok", "awarded": earned}
