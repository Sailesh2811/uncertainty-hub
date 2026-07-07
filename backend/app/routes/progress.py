"""
Lesson progress and quiz scores endpoints.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.db import supabase
from app.auth import get_authenticated_user

router = APIRouter()


class ProgressRequest(BaseModel):
    lesson_id: str


class QuizScoreRequest(BaseModel):
    lesson_id: str
    score: int
    total: int


@router.post("/progress/mark")
async def mark_lesson(request: Request, req: ProgressRequest):
    """Mark a lesson as completed for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("lesson_progress").upsert({
        "user_email": user.email,
        "lesson_id": req.lesson_id,
    }, on_conflict="user_email,lesson_id").execute()
    return {"status": "ok"}


@router.get("/progress")
async def get_progress(request: Request):
    """Get all completed lessons for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("lesson_progress") \
        .select("lesson_id, completed_at") \
        .eq("user_email", user.email) \
        .execute()
    return {"lessons": result.data}


@router.post("/quiz/submit")
async def submit_quiz(request: Request, req: QuizScoreRequest):
    """Save a quiz score for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("quiz_scores").insert({
        "user_email": user.email,
        "lesson_id": req.lesson_id,
        "score": req.score,
        "total": req.total,
    }).execute()
    return {"status": "ok"}


@router.get("/quiz")
async def get_quiz_scores(request: Request):
    """Get all quiz scores for the authenticated user."""
    user = await get_authenticated_user(request)
    result = supabase.table("quiz_scores") \
        .select("lesson_id, score, total, submitted_at") \
        .eq("user_email", user.email) \
        .order("submitted_at", desc=True) \
        .execute()
    return {"scores": result.data}
