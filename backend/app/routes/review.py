"""
/api/review — the Daily Five.

GET  /review/today   seed the queue from the user's completed lessons, return
                     up to DAILY_COUNT due questions with their answers removed
POST /review/answer  grade one answer against the content file and reschedule

An item is a multiple choice question or, when its quiz item carries one, a
drill (a circuit to build, a number to work out, steps to order); the rules
for both are services/review.py.

The client never sees an answer before it commits to one, and never tells the
server whether it was right: `services/review.py` grades against
backend/content and the route writes the outcome. The certificate reads the
streaks (services/mastery.py), so since 0018 the user can only read
review_items and every write here is service_role with the uid by hand. A
question is answered once per due date: answering one that is not due is
refused, or one could be answered twice in a minute and called mastered.

Plain `def` on purpose: the PostgREST client blocks. See progress.py.
"""

from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import service_db, user_db
from app.services.db_errors import run_query
from app.services.review import (
    DAILY_COUNT,
    MalformedAnswer,
    grade,
    public_question,
    reschedule,
    review_questions,
    reward_for,
)

router = APIRouter()

COLUMNS = "lesson_id, q_index, due_at, interval_days, streak, seen, correct"


class AnswerRequest(BaseModel):
    lesson_id: str = Field(..., min_length=1, max_length=100)
    q_index: int = Field(..., ge=0)
    # The picked option of a multiple choice question. Kept beside `answer`
    # so a tab opened before drills existed can still answer.
    option: Optional[str] = Field(None, min_length=1, max_length=1000)
    # Anything else: a circuit, a number, a list of step ids.
    answer: Any = None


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
            service_db().table("review_items").upsert(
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
    limit = _daily_limit(db, user.id)
    questions = []
    for r in due:
        qs = review_questions(r["lesson_id"])
        if r["q_index"] < len(qs):
            questions.append(public_question(r["lesson_id"], r["q_index"], qs[r["q_index"]]))
        if len(questions) == limit:
            break

    upcoming = [r["due_at"] for r in items if datetime.fromisoformat(r["due_at"]) > now]
    day = _review_day(db, user.id, now)
    return {
        "questions": questions,
        "due": len(due),
        "total": len(items),
        "next_due_at": upcoming[0] if upcoming else None,
        "limit": limit,
        "today": {
            "answered": day.get("answered", 0),
            "correct": day.get("correct", 0),
            "rewarded": day.get("rewarded"),
            "max_reward": reward_for(limit, limit, limit),
        },
    }


def _daily_limit(db, user_id):
    """Five a day, or ten with the 'daily-ten' perk (0012). Read off the
    ledger rather than a flag, because the ledger is the only record of it."""
    unlocked = run_query(
        db.table("credit_ledger").select("ref_id").eq("user_id", user_id)
        .eq("reason", "unlock").eq("ref_id", "daily-ten").limit(1),
        "check your perks",
    ).data
    return DAILY_COUNT * 2 if unlocked else DAILY_COUNT


def _review_day(db, user_id, now):
    rows = run_query(
        db.table("review_days").select("answered, correct, rewarded")
        .eq("user_id", user_id).eq("day", now.date().isoformat()),
        "load today's review",
    ).data
    return rows[0] if rows else {}


def _count_and_reward(db, user_id, correct, now):
    """Count one graded answer for today and, once the day's queue is clear,
    pay the reward (0017).

    Written as service_role: review_days and the ledger have no write policy,
    because the client must never be what pays (review_items, too, has been
    read-only to the user since 0018).
    The ledger's unique (user, reason, ref) key makes the day pay once even
    if two answers race here.
    """
    day = now.date().isoformat()
    svc = service_db()
    current = _review_day(db, user_id, now)
    answered = current.get("answered", 0) + 1
    right = current.get("correct", 0) + (1 if correct else 0)
    run_query(
        svc.table("review_days").upsert(
            {"user_id": user_id, "day": day, "answered": answered, "correct": right},
            on_conflict="user_id,day",
        ),
        "count your answer",
    )
    if current.get("rewarded"):
        return None

    limit = _daily_limit(db, user_id)
    still_due = run_query(
        db.table("review_items").select("lesson_id").eq("user_id", user_id)
        .lte("due_at", now.isoformat()).limit(1),
        "check what is still due",
    ).data
    if answered < limit and still_due:
        return None

    credits = reward_for(answered, right, limit)
    paid = run_query(
        svc.table("credit_ledger").upsert(
            {"user_id": user_id, "amount": credits, "reason": "review_reward",
             "ref_id": f"review-{now.strftime('%Y%m%d')}"},
            on_conflict="user_id,reason,ref_id", ignore_duplicates=True,
        ),
        "pay your review reward",
    ).data
    if not paid:
        return None
    run_query(
        svc.table("review_days").update({"rewarded": credits})
        .eq("user_id", user_id).eq("day", day),
        "record your review reward",
    )
    return credits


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
    now = datetime.now(timezone.utc)
    if datetime.fromisoformat(rows[0]["due_at"]) > now:
        raise HTTPException(status_code=409, detail="That question is not due yet. It comes back on its next review day.")

    given = req.answer if req.answer is not None else req.option
    try:
        correct, reveal = grade(question, given)
    except MalformedAnswer as err:
        # Refused before anything is written: a client bug must not cost a streak.
        raise HTTPException(status_code=422, detail=str(err)) from err
    patch = reschedule(rows[0], correct, now)
    run_query(
        service_db().table("review_items")
        .update(patch)
        .eq("user_id", user.id)
        .eq("lesson_id", req.lesson_id)
        .eq("q_index", req.q_index),
        "save your answer",
    )
    reward = _count_and_reward(db, user.id, correct, now)
    return {
        "correct": correct,
        "reward": reward,
        **reveal,
        "next_due_at": patch["due_at"],
        "interval_days": patch["interval_days"],
    }
