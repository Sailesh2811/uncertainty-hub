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
        db.table("review_items").select("streak, updated_at").eq("user_id", user.id),
        "load your review history",
    ).data
    attempts = run_query(
        db.table("challenge_attempts").select("challenge_id, passed, submitted_at").eq("user_id", user.id),
        "load your challenge results",
    ).data
    return build_report(user.id, completed, review, attempts)
