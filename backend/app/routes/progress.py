"""
Lesson progress and quiz scores endpoints.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.db import supabase

router = APIRouter()


class ProgressRequest(BaseModel):
    user_email: str
    lesson_id: str


class QuizScoreRequest(BaseModel):
    user_email: str
    lesson_id: str
    score: int
    total: int


@router.post("/progress/mark")
async def mark_lesson(req: ProgressRequest):
    """Mark a lesson as completed for a user."""
    result = supabase.table("lesson_progress").upsert({
        "user_email": req.user_email,
        "lesson_id": req.lesson_id,
    }, on_conflict="user_email,lesson_id").execute()
    return {"status": "ok"}


@router.get("/progress/{user_email}")
async def get_progress(user_email: str):
    """Get all completed lessons for a user."""
    result = supabase.table("lesson_progress") \
        .select("lesson_id, completed_at") \
        .eq("user_email", user_email) \
        .execute()
    return {"lessons": result.data}


@router.post("/quiz/submit")
async def submit_quiz(req: QuizScoreRequest):
    """Save a quiz score."""
    result = supabase.table("quiz_scores").insert({
        "user_email": req.user_email,
        "lesson_id": req.lesson_id,
        "score": req.score,
        "total": req.total,
    }).execute()
    return {"status": "ok"}


@router.get("/quiz/{user_email}")
async def get_quiz_scores(user_email: str):
    """Get all quiz scores for a user."""
    result = supabase.table("quiz_scores") \
        .select("lesson_id, score, total, submitted_at") \
        .eq("user_email", user_email) \
        .order("submitted_at", desc=True) \
        .execute()
    return {"scores": result.data}
