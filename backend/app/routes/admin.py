"""
The admin portal's API.

FIVE SURFACES, ONE BOUNDARY
---------------------------
Dashboard, users, lessons, projects and content. All five read through
`user_db(user)` -- PostgREST as the calling admin, carrying their own token --
and never through `service_db()`. The policies in
supabase/migrations/0008_admin.sql are what widen what an admin can see, so a
handler here that forgot a filter would return too much of what an admin is
*already allowed* to see rather than opening a hole. That is the same trade
db.py made for the learner routes, and it is why there is no service-role
client in this file.

The consequence worth knowing: these handlers cannot see saved_code,
saved_circuits, notebook_notes or bookmarks, because no policy grants an admin
read on them. That is deliberate, it is the database's answer rather than this
module's, and adding a screen that needs one of them means writing the policy
and defending it, not reaching for a different client.

WHY `require_admin` COSTS A QUERY
---------------------------------
The role is not in the JWT. It could be -- Supabase can stamp custom claims --
but then a demotion or a suspension only takes effect when the user's access
token next refreshes, which is up to an hour of an ex-admin still holding the
portal. Reading `profiles` on each admin request is one indexed primary-key
lookup and it is correct the moment the row changes.

`is_admin()` in the database enforces the same rule independently, so a bug in
this dependency cannot by itself hand a learner an admin's view: the queries
below would come back empty rather than full. This check exists to give an
honest 403 instead of a screen of zeroes.

These handlers are `def`, not `async def`, on purpose: the PostgREST client
blocks. See the note in progress.py.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, Field

from app.auth import AuthenticatedUser, get_authenticated_user
from app.db import user_db
from app.services.db_errors import run_query
from app.services.lesson_content import LEVELS, lesson_summaries
from app.services.project_index import PROJECT_SLUGS
from app.services import suspension

logger = logging.getLogger(__name__)

router = APIRouter()

ROLES = ("learner", "admin")

# The users list is paged rather than streamed whole. 200 is well past what a
# single screen renders and well short of a query that hurts.
MAX_PAGE = 200
DEFAULT_PAGE = 50

# How many rows each "recent activity" strand contributes to the dashboard
# feed before it is merged and cut. Small on purpose: the feed answers "what
# happened lately", and a hundred rows of it answers nothing better than ten.
FEED_PER_SOURCE = 25
FEED_SIZE = 30


# ── the guard ──────────────────────────────────────────────────────────────

def require_admin(request: Request) -> AuthenticatedUser:
    """Resolve the caller and refuse anyone who is not an active admin.

    A learner and a suspended admin both get 403, not 404: the route is not a
    secret, and pretending it does not exist would make a genuine outage
    indistinguishable from a permissions problem. (The *frontend* does hide
    /admin from non-admins, which is a different question -- it is about not
    advertising the portal, not about protecting it.)
    """
    user = get_authenticated_user(request)

    result = run_query(
        user_db(user)
        .table("profiles")
        .select("role, suspended_at")
        .eq("id", user.id),
        "check your permissions",
    )

    row = result.data[0] if result.data else None
    if not row:
        # A signed-in account with no profile row: the signup trigger did not
        # fire. Not an admin, by definition of a column that does not exist.
        logger.warning("Admin check for %s found no profile row", user.id)
        raise HTTPException(status_code=403, detail="Administrator access required")

    if row.get("suspended_at"):
        raise HTTPException(status_code=403, detail="This account is suspended")

    if row.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required")

    return user


# ── request bodies ─────────────────────────────────────────────────────────

class RoleRequest(BaseModel):
    role: str


class SuspendRequest(BaseModel):
    suspended: bool
    # Shown to nobody but another admin today. Bounded to match the column's
    # CHECK so an over-long reason is a 422 from here rather than a 502 from
    # three layers down.
    reason: Optional[str] = Field(default=None, max_length=500)


# ── dashboard ──────────────────────────────────────────────────────────────

@router.get("/overview")
def get_overview(request: Request):
    """The five numbers the dashboard leads with, plus a recent-activity feed.

    Totals come from `admin_platform_stats`, a single row the database
    computes. The feed is assembled here instead, from three tables, because
    the three have nothing in common to UNION on beyond a timestamp and it is
    cheaper to merge thirty rows in Python than to teach the database a shape
    only this screen wants.
    """
    user = require_admin(request)
    db = user_db(user)

    totals_result = run_query(
        db.table("admin_platform_stats").select("*").limit(1),
        "load the platform totals",
    )
    totals = totals_result.data[0] if totals_result.data else {}

    lessons_result = run_query(
        db.table("lesson_progress")
        .select("user_id, lesson_id, source, completed_at")
        .order("completed_at", desc=True)
        .limit(FEED_PER_SOURCE),
        "load recent lesson completions",
    )

    projects_result = run_query(
        db.table("project_progress")
        .select("user_id, project_slug, status, updated_at")
        .order("updated_at", desc=True)
        .limit(FEED_PER_SOURCE),
        "load recent project activity",
    )

    signups_result = run_query(
        db.table("profiles")
        .select("id, full_name, email, created_at")
        .order("created_at", desc=True)
        .limit(FEED_PER_SOURCE),
        "load recent signups",
    )

    feed = []
    for row in lessons_result.data or []:
        feed.append({
            "kind": "lesson_completed",
            "at": row["completed_at"],
            "user_id": row["user_id"],
            "ref": row["lesson_id"],
            "detail": row["source"],
        })
    for row in projects_result.data or []:
        feed.append({
            "kind": "project_progress",
            "at": row["updated_at"],
            "user_id": row["user_id"],
            "ref": row["project_slug"],
            "detail": row["status"],
        })
    for row in signups_result.data or []:
        feed.append({
            "kind": "signup",
            "at": row["created_at"],
            "user_id": row["id"],
            "ref": row.get("full_name") or row.get("email") or row["id"],
            "detail": None,
        })

    # Timestamps arrive as ISO-8601 strings in UTC from PostgREST, so a string
    # sort is a chronological sort. Parsing them to compare would cost a
    # round trip through datetime for an ordering the format already gives.
    feed.sort(key=lambda item: item["at"] or "", reverse=True)

    return {
        "totals": totals,
        "activity": feed[:FEED_SIZE],
        # The denominators the percentages on this screen are drawn against.
        # They come off disk with the rest of the roster, so they cannot
        # disagree with what the curriculum actually contains.
        "catalogue": {
            "lessons": len(lesson_summaries()),
            "projects": len(PROJECT_SLUGS),
        },
    }


# ── users ──────────────────────────────────────────────────────────────────

@router.get("/users")
def list_users(
    request: Request,
    q: str = Query(default="", max_length=200),
    role: str = Query(default="all"),
    status: str = Query(default="all"),
    limit: int = Query(default=DEFAULT_PAGE, ge=1, le=MAX_PAGE),
    offset: int = Query(default=0, ge=0),
):
    """The users list: identity, role, suspension and derived stats.

    Search matches name or email. It is `ilike` on both columns rather than a
    full-text index because the useful query here is "the person who emailed
    me", which is a prefix or a fragment of an address, and a tsvector would
    tokenise an address into something that fragment no longer matches.

    Note the search runs against `profiles.email`, the display-only copy from
    0002. That is right for a search box -- it is what the operator sees on the
    row -- and it is still never what anything is keyed on.
    """
    user = require_admin(request)

    if role not in ("all", *ROLES):
        raise HTTPException(status_code=400, detail="Unknown role filter")
    if status not in ("all", "active", "suspended"):
        raise HTTPException(status_code=400, detail="Unknown status filter")

    query = user_db(user).table("admin_user_overview").select("*", count="exact")

    term = q.strip()
    if term:
        # PostgREST's `or` takes a comma-separated filter list, and a comma or
        # a parenthesis inside the pattern would break out of it. Strip them
        # rather than escaping: neither appears in a name or an address worth
        # searching for, and a stripped term still matches.
        safe = term.replace(",", " ").replace("(", " ").replace(")", " ").strip()
        if safe:
            pattern = f"%{safe}%"
            query = query.or_(f"full_name.ilike.{pattern},email.ilike.{pattern}")

    if role != "all":
        query = query.eq("role", role)
    if status == "suspended":
        query = query.not_.is_("suspended_at", "null")
    elif status == "active":
        query = query.is_("suspended_at", "null")

    result = run_query(
        query.order("created_at", desc=True).range(offset, offset + limit - 1),
        "load the user list",
    )

    return {
        "users": result.data or [],
        "total": result.count,
        "limit": limit,
        "offset": offset,
    }


@router.get("/users/{user_id}")
def get_user_detail(request: Request, user_id: str):
    """One account: its overview row plus the history behind the numbers.

    Five queries rather than one join, because PostgREST cannot express the
    join and because each strand is independently useful to the screen. They
    are all bounded: an account with a thousand quiz attempts should not turn
    this into a thousand-row response.
    """
    admin = require_admin(request)
    db = user_db(admin)

    overview_result = run_query(
        db.table("admin_user_overview").select("*").eq("user_id", user_id),
        "load this user",
    )
    if not overview_result.data:
        # An admin can read every profile, so an empty result here genuinely
        # means no such account -- not a permissions problem in disguise.
        raise HTTPException(status_code=404, detail="No such user")

    lessons = run_query(
        db.table("lesson_progress")
        .select("lesson_id, source, completed_at")
        .eq("user_id", user_id)
        .order("completed_at", desc=True)
        .limit(200),
        "load this user's lesson progress",
    )

    quizzes = run_query(
        db.table("quiz_scores")
        .select("lesson_id, score, total, passed, submitted_at")
        .eq("user_id", user_id)
        .order("submitted_at", desc=True)
        .limit(100),
        "load this user's quiz history",
    )

    projects = run_query(
        db.table("project_progress")
        .select("project_slug, status, completed_steps, started_at, completed_at, updated_at")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .limit(100),
        "load this user's project progress",
    )

    logins = run_query(
        db.table("login_days")
        .select("day")
        .eq("user_id", user_id)
        .order("day", desc=True)
        .limit(120),
        "load this user's activity",
    )

    return {
        "user": overview_result.data[0],
        "lessons": lessons.data or [],
        "quizzes": quizzes.data or [],
        "projects": projects.data or [],
        # Just the dates. The calendar on the learner's own dashboard renders
        # the same source, so the two cannot disagree about which days count.
        "login_days": [row["day"] for row in (logins.data or [])],
    }


@router.post("/users/{user_id}/role")
def set_user_role(request: Request, user_id: str, req: RoleRequest):
    """Promote or demote an account.

    The self-edit refusal below is a courtesy, not the enforcement: the
    `trg_profiles_guard_privileges` trigger refuses it too, and would still
    refuse it if this check were deleted. It is here so the message says why in
    a sentence rather than arriving as a database error.
    """
    admin = require_admin(request)

    if req.role not in ROLES:
        raise HTTPException(status_code=400, detail="Unknown role")

    if user_id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own role. Ask another administrator.",
        )

    result = run_query(
        user_db(admin)
        .table("profiles")
        .update({"role": req.role})
        .eq("id", user_id),
        "change this user's role",
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No such user")

    logger.info("Admin %s set role of %s to %s", admin.id, user_id, req.role)
    return {"status": "ok", "user_id": user_id, "role": req.role}


@router.post("/users/{user_id}/suspend")
def set_user_suspension(request: Request, user_id: str, req: SuspendRequest):
    """Suspend or restore an account.

    WHAT A SUSPENSION ACTUALLY DOES, STATED PLAINLY: the app signs a suspended
    user out on their next page load, `is_admin()` stops returning true for
    them, and this API refuses them. It does not revoke their access token, and
    it does not stop the writes the browser makes straight to PostgREST -- the
    notebook does that. Making it airtight means `is_active()` in the WITH
    CHECK of every user-owned table's write policy, which is a schema change
    and is not what this is.

    So: it removes the account from the product, promptly, and it is not a ban
    at the database boundary. Do not describe it in the UI as more than that.

    Clearing `suspended_reason` alongside `suspended_at` is not tidiness --
    `profiles_suspended_reason_needs_suspension` refuses a reason with no
    suspension, so restoring an account without clearing it fails the check.
    """
    admin = require_admin(request)

    if user_id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot suspend your own account. Ask another administrator.",
        )

    if req.suspended:
        # The instant comes from the API's clock, not the database's. PostgREST
        # sends a value as a literal, so "now()" in a patch is a string that
        # fails the timestamptz cast rather than a function call -- and there is
        # no DEFAULT to fall back on, because the column's normal state is null.
        patch = {
            "suspended_at": datetime.now(timezone.utc).isoformat(),
            "suspended_reason": (req.reason or "").strip() or None,
        }
    else:
        patch = {"suspended_at": None, "suspended_reason": None}

    result = run_query(
        user_db(admin)
        .table("profiles")
        .update(patch)
        .eq("id", user_id),
        "update this user's suspension",
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No such user")
    suspension.note(user_id, req.suspended)

    logger.info(
        "Admin %s %s account %s",
        admin.id, "suspended" if req.suspended else "restored", user_id,
    )
    return {"status": "ok", "user": result.data[0]}


# ── lessons ────────────────────────────────────────────────────────────────

@router.get("/lessons")
def get_lesson_report(request: Request):
    """Every lesson in the roster, paired with what learners have done with it.

    THE ROSTER IS THE SPINE, NOT THE STATS TABLE. `admin_lesson_stats` has a
    row only for a lesson somebody has finished, so driving the list from it
    would silently hide exactly the lessons an operator most wants to see: the
    ones with no completions at all. The roster comes off disk (a lesson's
    canonical id is its content file name), every lesson gets a row, and a
    lesson with no stats gets zeroes.

    The reverse case is reported too. A `lesson_id` in the database that the
    roster does not contain is a lesson that was renamed or deleted with
    progress rows still pointing at it, and `orphans` is where it shows up
    instead of vanishing from both lists.
    """
    user = require_admin(request)

    stats_result = run_query(
        user_db(user).table("admin_lesson_stats").select("*"),
        "load the lesson report",
    )
    stats = {row["lesson_id"]: row for row in (stats_result.data or [])}

    rows = []
    for summary in lesson_summaries():
        stat = stats.pop(summary["slug"], None) or {}
        rows.append({
            "lesson_id": summary["slug"],
            "title": summary["title"],
            "level": summary["level"],
            "completions": stat.get("completions", 0),
            "passed_count": stat.get("passed_count", 0),
            "explored_count": stat.get("explored_count", 0),
            "quiz_attempts": stat.get("quiz_attempts", 0),
            "quiz_passes": stat.get("quiz_passes", 0),
            "quiz_learners": stat.get("quiz_learners", 0),
            "avg_score": stat.get("avg_score"),
            "last_completed_at": stat.get("last_completed_at"),
        })

    return {
        "lessons": rows,
        "levels": list(LEVELS),
        # Whatever is left in `stats` after the roster took its own.
        "orphans": sorted(stats.keys()),
    }


# ── projects ───────────────────────────────────────────────────────────────

@router.get("/projects")
def get_project_report(request: Request):
    """Every project on the roadmap, paired with progress across all learners.

    Same spine rule as the lesson report: the roster in `project_index.py` is
    the list, and a project nobody has opened is a row of zeroes rather than an
    absence. `stalled` is the view's proxy for a blocked learner -- started,
    validated at least one step, untouched for a fortnight -- because a
    validator that refuses a step writes nothing, so there is no failure to
    count.
    """
    user = require_admin(request)

    stats_result = run_query(
        user_db(user).table("admin_project_stats").select("*"),
        "load the project report",
    )
    stats = {row["project_slug"]: row for row in (stats_result.data or [])}

    rows = []
    for slug in PROJECT_SLUGS:
        stat = stats.pop(slug, None) or {}
        rows.append({
            "project_slug": slug,
            "learners": stat.get("learners", 0),
            "completed": stat.get("completed", 0),
            "in_progress": stat.get("in_progress", 0),
            "stalled": stat.get("stalled", 0),
            "no_steps_validated": stat.get("no_steps_validated", 0),
            "avg_steps_done": stat.get("avg_steps_done"),
            "last_activity_at": stat.get("last_activity_at"),
        })

    return {"projects": rows, "orphans": sorted(stats.keys())}


# ── content and moderation ─────────────────────────────────────────────────

@router.get("/content/shares")
def list_shares(
    request: Request,
    limit: int = Query(default=DEFAULT_PAGE, ge=1, le=MAX_PAGE),
    offset: int = Query(default=0, ge=0),
):
    """Published note shares, newest first.

    The `report` column is deliberately not selected. It is the whole flattened
    note -- up to 2 MB of it -- and this is a list. Opening one means following
    the public share URL, which is the same thing any reader would see and is
    the only view of it that exists.
    """
    user = require_admin(request)

    result = run_query(
        user_db(user)
        .table("notebook_shares")
        .select("slug, note_id, user_id, title, created_at, updated_at", count="exact")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1),
        "load the published shares",
    )

    return {
        "shares": result.data or [],
        "total": result.count,
        "limit": limit,
        "offset": offset,
    }


@router.delete("/content/shares/{slug}")
def revoke_share(request: Request, slug: str):
    """Unpublish a shared note.

    This removes the share row, not the note. The author keeps their work and
    loses the public URL, which is what moderating a publication means. Because
    the row is the only thing making it public, revoking is complete: there is
    no cached copy of the projection anywhere else.

    A slug that is already gone is a 404 rather than a shrug, unlike the
    bookmark route. A bookmark is a toggle and the caller's intent holds either
    way; here the admin is acting on a specific published thing, and "it was
    not there" is news.
    """
    admin = require_admin(request)

    result = run_query(
        user_db(admin)
        .table("notebook_shares")
        .delete()
        .eq("slug", slug),
        "revoke this share",
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No such share")

    logger.info("Admin %s revoked share %s", admin.id, slug)
    return {"status": "ok", "slug": slug}


# ── project submissions (0023) ─────────────────────────────────────────────

@router.get("/submissions")
def list_submissions(
    request: Request,
    limit: int = Query(default=DEFAULT_PAGE, ge=1, le=MAX_PAGE),
    offset: int = Query(default=0, ge=0),
):
    """Project files learners handed in from the assessment page, newest first.

    Read as the calling admin: the admin SELECT policy on project_submissions
    in 0023 is what widens this past the admin's own rows. The file itself is
    not served here. The page asks Storage for a one-minute signed link, which
    the admin read policy on the private bucket allows.
    """
    user = require_admin(request)

    result = run_query(
        user_db(user)
        .table("project_submissions")
        .select("id, user_id, title, note, file_path, file_name, file_size, mime_type, created_at", count="exact")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1),
        "load the project submissions",
    )
    rows = result.data or []

    uids = sorted({row["user_id"] for row in rows})
    names = {}
    if uids:
        profiles = run_query(
            user_db(user).table("profiles").select("id, full_name, email").in_("id", uids),
            "load the learners",
        )
        names = {p["id"]: p for p in profiles.data or []}

    return {
        "submissions": [
            {
                **row,
                "name": (names.get(row["user_id"]) or {}).get("full_name"),
                "email": (names.get(row["user_id"]) or {}).get("email"),
            }
            for row in rows
        ],
        "total": result.count,
        "limit": limit,
        "offset": offset,
    }
