"""
Project progress endpoints.

Projects had no persistence at all before this: closing the tab lost the editor
buffer and the validated steps, and nothing counted a finished project towards
anything. `public.project_progress` (supabase/migrations/0003_learning.sql) is
the table; this is the API over it.

A project is not a lesson, and the difference shapes both routes:

  * There is no quiz, so there is no score to decide completion from. The
    client says when the brief's last step validated. That is a weaker claim
    than a quiz pass and it is accepted as such -- a project is practice, not
    an assessment, and the only person a false completion misleads is the one
    who sent it.
  * It is worked over more than one sitting, so the row is working state
    (`code`, `completed_steps`) that is updated, not an append-only stamp.

What is NOT taken on trust is which projects exist: an unknown slug is a 404
here, exactly as an unknown lesson id is in progress.py. Without that check the
table accepts any string a client sends and becomes a scratchpad.

These handlers are `def`, not `async def`, on purpose: the PostgREST client
blocks. See the note in progress.py.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import service_db, user_db
from app.services.db_errors import require_rows, run_query
from app.services.entitlements import require_project
from app.services.project_briefs import load_brief
from app.services.project_index import project_exists

router = APIRouter()

# Mirrors project_progress_code_len in the migration. Checked here so an
# oversized buffer gets a 413 that names the problem rather than a 502 from a
# constraint violation three layers down.
MAX_CODE_CHARS = 200_000


class ProjectProgressRequest(BaseModel):
    """A partial update. Every field is optional: the editor saves the buffer
    far more often than it completes a step, and sending the whole row each
    time would let a stale tab overwrite steps it does not know about."""

    code: Optional[str] = Field(default=None, max_length=MAX_CODE_CHARS)
    completed_steps: Optional[List[str]] = None
    completed: Optional[bool] = None


def _require_known_project(slug: str) -> None:
    if not project_exists(slug):
        raise HTTPException(status_code=404, detail="Project not found")


@router.get("/projects/progress")
def list_project_progress(request: Request):
    """Every project the authenticated user has opened.

    Deliberately does not return `code`. This is the dashboard/roster query, it
    is asked for on pages that show a grid of cards, and shipping every saved
    editor buffer to render a progress bar would be megabytes for nothing. The
    buffer comes back from the single-project route below.
    """
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("project_progress")
        .select("project_slug, status, completed_steps, started_at, completed_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", desc=True),
        "load your project progress",
    )
    return {"projects": result.data}


@router.get("/projects/{slug}/brief")
def get_project_brief(request: Request, slug: str):
    """One project's brief: prose, steps, starter code and solutions.

    The same order as a lesson: an account first (401), then an unknown slug or
    a roster project without a workspace is a 404, so a missing brief does not
    read as a paywall, and only then the paywall (402, services/entitlements).
    """
    user = get_authenticated_user(request)
    try:
        brief = load_brief(slug)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Project not found")
    require_project(user, slug)
    return brief


@router.get("/projects/{slug}/progress")
def get_project_progress(request: Request, slug: str):
    """One project's saved state, including the editor buffer."""
    user = get_authenticated_user(request)
    _require_known_project(slug)

    result = run_query(
        user_db(user)
        .table("project_progress")
        .select("project_slug, status, completed_steps, code, started_at, completed_at, updated_at")
        .eq("user_id", user.id)
        .eq("project_slug", slug),
        "load your project progress",
    )

    # No row is not an error: it means the user has not opened this project.
    # A 404 here would make the client special-case "never started" as a
    # failure, which is the normal case on first open.
    return {"progress": result.data[0] if result.data else None}


@router.put("/projects/{slug}/progress")
def save_project_progress(request: Request, slug: str, req: ProjectProgressRequest):
    """Create or update the user's state for one project."""
    user = get_authenticated_user(request)
    _require_known_project(slug)
    # Saving is refused on a project the caller has not opened (Pro, free, or
    # bought); reading one's own old row stays allowed.
    require_project(user, slug)

    row: Dict[str, Any] = {"user_id": user.id, "project_slug": slug}

    if req.code is not None:
        row["code"] = req.code
    if req.completed_steps is not None:
        # De-duplicated and bounded before it reaches the column's own check, so
        # a client that appends the same step twice does not slowly fill it.
        seen, steps = set(), []
        for raw in req.completed_steps:
            step = str(raw).strip()[:80]
            if step and step not in seen:
                seen.add(step)
                steps.append(step)
            if len(steps) >= 100:
                break
        row["completed_steps"] = steps

    if req.completed is not None:
        # status and completed_at are one fact, and the table has a CHECK that
        # refuses to hold them in disagreement. They are therefore always
        # written together, never one at a time.
        if req.completed:
            row["status"] = "completed"
            # An ISO instant, not the string "now()": this goes over PostgREST
            # as JSON, so a SQL expression would arrive as a literal and fail to
            # parse as a timestamp.
            row["completed_at"] = datetime.now(timezone.utc).isoformat()
        else:
            row["status"] = "in_progress"
            row["completed_at"] = None

    # Written as service_role: since 0018 project_progress has no user write
    # policy, because a row written straight through PostgREST skipped the
    # require_project check above. The uid is the verified token's and is in
    # the row, so the upsert's (user_id, project_slug) key is the filter.
    result = run_query(
        service_db()
        .table("project_progress")
        .upsert(row, on_conflict="user_id,project_slug"),
        "save your project progress",
    )
    rows = require_rows(result, "save your project progress")
    return {"status": "ok", "progress": rows[0]}
