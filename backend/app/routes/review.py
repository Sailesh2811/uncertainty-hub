"""
/api/review — the Daily Five.

GET  /review/today   seed the queue from the user's completed lessons, return
                     up to DAILY_COUNT due questions with their answers removed
POST /review/answer  grade one answer against the content file and reschedule

The client never sees an answer before it commits to one, and never tells the
server whether it was right: `services/review.py` grades against
backend/content and the route writes the outcome. The row itself is
user-writable through RLS (see 0010), because nothing downstream reads it.

Plain `def` on purpose: the PostgREST client blocks. See progress.py.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import user_db
from app.services.db_errors import run_query
from app.services.review import (
    DAILY_COUNT,
    grade,
    public_question,
    reschedule,
    review_questions,
)

router = APIRouter()

COLUMNS = "lesson_id, q_index, due_at, interval_days, streak, seen, correct"


class AnswerRequest(BaseModel):
    lesson_id: str = Field(..., min_length=1, max_length=100)
    q_index: int = Field(..., ge=0)
    option: str = Field(..., min_length=1, max_length=1000)


def _seed(db, user_id, existing):
    """Add a due-now row for every completed-lesson question not yet queued."""
    completed = run_query(
        db.table("lesson_progress").select("lesson_id").eq("user_id", user_id),
        "load your progress",
    ).data
    have = {(r["lesson_id"], r["q_index"]) for r in existing}
    rows = [
        {"user_id": user_id, "lesson_id": c["lesson_id"], "q_index": i}
        for c in completed
        for i, _ in enumerate(review_questions(c["lesson_id"]))
        if (c["lesson_id"], i) not in have
    ]
    if rows:
        run_query(
            db.table("review_items").upsert(
                rows, on_conflict="user_id,lesson_id,q_index", ignore_duplicates=True
            ),
            "build your review queue",
        )
    return rows


@router.get("/review/today")
def today(request: Request):
    user = get_authenticated_user(request)
    db = user_db(user)
    now = datetime.now(timezone.utc)

    existing = run_query(
        db.table("review_items").select(COLUMNS).eq("user_id", user.id).order("due_at"),
        "load your review queue",
    ).data
    seeded = _seed(db, user.id, existing)
    items = existing + [{**r, "due_at": now.isoformat()} for r in seeded]
    items.sort(key=lambda r: r["due_at"])

    due = [r for r in items if datetime.fromisoformat(r["due_at"]) <= now]
    # The 'daily-ten' perk (0012) doubles the day's queue. Read off the ledger
    # rather than a flag, because the ledger is the only record of the unlock.
    unlocked = run_query(
        db.table("credit_ledger").select("ref_id").eq("user_id", user.id)
        .eq("reason", "unlock").eq("ref_id", "daily-ten").limit(1),
        "check your perks",
    ).data
    limit = DAILY_COUNT * 2 if unlocked else DAILY_COUNT
    questions = []
    for r in due:
        qs = review_questions(r["lesson_id"])
        if r["q_index"] < len(qs):
            questions.append(public_question(r["lesson_id"], r["q_index"], qs[r["q_index"]]))
        if len(questions) == limit:
            break

    upcoming = [r["due_at"] for r in items if datetime.fromisoformat(r["due_at"]) > now]
    return {
        "questions": questions,
        "due": len(due),
        "total": len(items),
        "next_due_at": upcoming[0] if upcoming else None,
        "limit": limit,
    }


@router.post("/review/answer")
def answer(request: Request, req: AnswerRequest):
    user = get_authenticated_user(request)
    db = user_db(user)

    qs = review_questions(req.lesson_id)
    if req.q_index >= len(qs):
        raise HTTPException(status_code=404, detail="That question is not in the course")
    question = qs[req.q_index]

    rows = run_query(
        db.table("review_items")
        .select(COLUMNS)
        .eq("user_id", user.id)
        .eq("lesson_id", req.lesson_id)
        .eq("q_index", req.q_index)
        .limit(1),
        "load your review item",
    ).data
    if not rows:
        raise HTTPException(status_code=404, detail="That question is not in your queue")

    correct = grade(question, req.option)
    patch = reschedule(rows[0], correct)
    run_query(
        db.table("review_items")
        .update(patch)
        .eq("user_id", user.id)
        .eq("lesson_id", req.lesson_id)
        .eq("q_index", req.q_index),
        "save your answer",
    )
    return {
        "correct": correct,
        "answer": question["answer"],
        "explanation": question.get("explanation", ""),
        "next_due_at": patch["due_at"],
        "interval_days": patch["interval_days"],
    }
