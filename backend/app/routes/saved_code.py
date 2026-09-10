"""
Saved code snippets endpoints for the compiler.

These handlers are `def`, not `async def`, on purpose: the PostgREST client
blocks. See the note in progress.py.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from app.db import user_db
from app.auth import get_authenticated_user
from app.services.db_errors import require_rows, run_query

router = APIRouter()


class SaveCodeRequest(BaseModel):
    title: str
    code: str


class UpdateCodeRequest(BaseModel):
    title: Optional[str] = None
    code: Optional[str] = None


@router.post("/code/save")
def save_code(request: Request, req: SaveCodeRequest):
    """Save a new code snippet for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user).table("saved_code").insert({
            "user_id": user.id,
            "title": req.title,
            "code": req.code,
        }),
        "save your snippet",
    )
    # Previously this returned {"status": "ok", "id": None} when the insert
    # came back empty — telling the editor the snippet was stored while giving
    # it no id to update later.
    rows = require_rows(result, "save your snippet")
    return {"status": "ok", "id": rows[0]["id"]}


@router.get("/code")
def get_saved_code(request: Request):
    """Get all saved snippets for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("saved_code")
        .select("id, title, code, language, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", desc=True),
        "load your snippets",
    )
    return {"snippets": result.data}


@router.put("/code/{snippet_id}")
def update_code(request: Request, snippet_id: str, req: UpdateCodeRequest):
    """Update a saved snippet owned by the authenticated user."""
    user = get_authenticated_user(request)

    updates = {}
    if req.title is not None:
        updates["title"] = req.title
    if req.code is not None:
        updates["code"] = req.code

    if not updates:
        raise HTTPException(status_code=400, detail="Nothing to update")

    # updated_at is maintained by the DB trigger trg_saved_code_updated_at,
    # defined in supabase/migrations/0004_workbench.sql.
    #
    # The user_id filter is not authorization any more: app/db.py talks to
    # PostgREST as the caller, so RLS has already limited this to their rows.
    # It stays because it is how the query finds its index, and because a query
    # that says what it means is easier to review than one that relies on a
    # policy two files away.
    result = run_query(
        user_db(user)
        .table("saved_code")
        .update(updates)
        .eq("id", snippet_id)
        .eq("user_id", user.id),
        "update your snippet",
    )

    # Postgres reports zero affected rows for both "no such snippet" and
    # "someone else's snippet" — under RLS the latter is simply not visible.
    # Collapsing them into one 404 is deliberate: a distinct 403 would confirm
    # the id exists to a caller probing for it.
    # (Note this is why the update path cannot use require_rows: here an empty
    # result is a client error, not a database failure.)
    if not result.data:
        raise HTTPException(status_code=404, detail="Snippet not found")

    return {"status": "ok"}


@router.delete("/code/{snippet_id}")
def delete_code(request: Request, snippet_id: str):
    """Delete a saved snippet owned by the authenticated user."""
    user = get_authenticated_user(request)

    result = run_query(
        user_db(user)
        .table("saved_code")
        .delete()
        .eq("id", snippet_id)
        .eq("user_id", user.id),
        "delete your snippet",
    )

    if not result.data:
        raise HTTPException(status_code=404, detail="Snippet not found")

    return {"status": "ok"}
