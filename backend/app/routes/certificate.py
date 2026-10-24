"""
/api/certificate — is this user's course certificate earned, and if so when.

Reads three of the user's own tables through RLS and hands them to
services/mastery.py. Nothing is written: the certificate is a derived fact,
like XP. Plain `def`: the PostgREST client blocks (see progress.py).
"""

from fastapi import APIRouter, Request

from app.auth import get_authenticated_user
from app.db import user_db
from app.services.db_errors import run_query
from app.services.course_certificates import course_report
from app.services.mastery import build_report

router = APIRouter()


@router.get("/certificate")
def certificate(request: Request):
    user = get_authenticated_user(request)
    db = user_db(user)
    completed = run_query(
        db.table("lesson_progress").select("lesson_id, completed_at").eq("user_id", user.id),
        "load your progress",
    ).data
    review = run_query(
        db.table("review_items").select("lesson_id, streak, updated_at").eq("user_id", user.id),
        "load your review history",
    ).data
    attempts = run_query(
        db.table("challenge_attempts").select("challenge_id, passed, submitted_at").eq("user_id", user.id),
        "load your challenge results",
    ).data
    return build_report(user.id, completed, review, attempts)


@router.get("/certificate/courses")
def course_certificates(request: Request):
    """One entry per subject course: lessons done, and the certificate if earned."""
    user = get_authenticated_user(request)
    completed = run_query(
        user_db(user).table("lesson_progress").select("lesson_id, completed_at").eq("user_id", user.id),
        "load your progress",
    ).data
    return {"courses": course_report(user.id, completed)}
