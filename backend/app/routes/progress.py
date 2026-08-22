"""
Lesson progress and quiz scores endpoints.
"""

from fastapi import APIRouter, Request
from pydantic import BaseModel
from app.db import supabase
from app.auth import get_authenticated_user
from app.services.db_errors import run_query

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
    # Keyed by auth uid, not email: an email is mutable in Supabase, and a user
    # who changed theirs would silently reappear as a new person with no
    # progress. See supabase/migrations/004_user_id_backfill.sql.
    run_query(
        supabase.table("lesson_progress").upsert({
            "user_id": user.id,
            "lesson_id": req.lesson_id,
        }, on_conflict="user_id,lesson_id"),
        "save your progress",
    )
    return {"status": "ok"}


@router.get("/progress")
async def get_progress(request: Request):
    """Get all completed lessons for the authenticated user."""
    user = await get_authenticated_user(request)
    result = run_query(
        supabase.table("lesson_progress")
        .select("lesson_id, completed_at")
        .eq("user_id", user.id),
        "load your progress",
    )
    return {"lessons": result.data}


@router.post("/quiz/submit")
async def submit_quiz(request: Request, req: QuizScoreRequest):
    """Save a quiz score for the authenticated user."""
    user = await get_authenticated_user(request)
    run_query(
        supabase.table("quiz_scores").insert({
            "user_id": user.id,
            "lesson_id": req.lesson_id,
            "score": req.score,
            "total": req.total,
        }),
        "save your quiz score",
    )
    return {"status": "ok"}


@router.get("/quiz")
async def get_quiz_scores(request: Request):
    """Get all quiz scores for the authenticated user."""
    user = await get_authenticated_user(request)
    result = run_query(
        supabase.table("quiz_scores")
        .select("lesson_id, score, total, submitted_at")
        .eq("user_id", user.id)
        .order("submitted_at", desc=True),
        "load your quiz scores",
    )
    return {"scores": result.data}
