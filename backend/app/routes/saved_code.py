"""
Saved code snippets endpoints for the compiler.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.db import supabase

router = APIRouter()


class SaveCodeRequest(BaseModel):
    user_email: str
    title: str
    code: str


class UpdateCodeRequest(BaseModel):
    title: Optional[str] = None
    code: Optional[str] = None


@router.post("/code/save")
async def save_code(req: SaveCodeRequest):
    """Save a new code snippet."""
    result = supabase.table("saved_code").insert({
        "user_email": req.user_email,
        "title": req.title,
        "code": req.code,
    }).execute()
    return {"status": "ok", "id": result.data[0]["id"] if result.data else None}


@router.get("/code/{user_email}")
async def get_saved_code(user_email: str):
    """Get all saved snippets for a user."""
    result = supabase.table("saved_code") \
        .select("id, title, code, created_at, updated_at") \
        .eq("user_email", user_email) \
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
