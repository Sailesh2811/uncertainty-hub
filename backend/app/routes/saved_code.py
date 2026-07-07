"""
Saved code snippets endpoints for the compiler.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from app.db import supabase
from app.auth import get_authenticated_user

router = APIRouter()


class SaveCodeRequest(BaseModel):
    title: str
    code: str


class UpdateCodeRequest(BaseModel):
    title: Optional[str] = None
    code: Optional[str] = None


@router.post("/code/save")
async def save_code(request: Request, req: SaveCodeRequest):
    """Save a new code snippet for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("saved_code").insert({
        "user_email": user.email,
        "title": req.title,
        "code": req.code,
    }).execute()
    return {"status": "ok", "id": result.data[0]["id"] if result.data else None}


@router.get("/code")
async def get_saved_code(request: Request):
    """Get all saved snippets for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("saved_code") \
        .select("id, title, code, created_at, updated_at") \
        .eq("user_email", user.email) \
        .order("updated_at", desc=True) \
        .execute()
    return {"snippets": result.data}


@router.put("/code/{snippet_id}")
async def update_code(snippet_id: str, req: UpdateCodeRequest):
    """Update a saved snippet."""
    updates = {}
    if req.title is not None:
        updates["title"] = req.title
    if req.code is not None:
        updates["code"] = req.code

    if not updates:
        raise HTTPException(status_code=400, detail="Nothing to update")

    # updated_at is maintained by the DB trigger trg_saved_code_updated_at

    result = supabase.table("saved_code") \
        .update(updates) \
        .eq("id", snippet_id) \
        .execute()
    return {"status": "ok"}


@router.delete("/code/{snippet_id}")
async def delete_code(snippet_id: str):
    """Delete a saved snippet."""
    supabase.table("saved_code") \
        .delete() \
        .eq("id", snippet_id) \
        .execute()
    return {"status": "ok"}
