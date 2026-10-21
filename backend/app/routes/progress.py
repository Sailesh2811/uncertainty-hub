"""
Lesson progress and quiz scores endpoints.

Completion is decided here, not by the client. A lesson is complete when:

  * quiz tracks — the user scores at least PASS_MARK on the knowledge check.
    /quiz/submit takes the options the reader chose, grades them against the
    content file, records the score and, if it passes, writes the completion
    in the same request. The client never sends a score and never sees an
    answer before it has committed to one (the lesson route strips them).

  * research   — the user reads to the end of the lesson. /progress/explored
    is the only route that writes a completion directly, and it refuses any
    lesson that is not on the research track (which is the only track without
    a quiz to pass).

Both halves matter. If /progress/explored accepted any lesson id, a client
could complete the entire course without answering a question.

lesson_progress and quiz_scores have no write policy for users (0018): a row
here completes a lesson, opens a course certificate and counts toward the
programme one, so only this route writes them, as service_role, with the uid
taken from the verified token and put in every row by hand.

These handlers are deliberately `def`, not `async def`. The PostgREST client is
synchronous: `.execute()` is a blocking httpx call. Declared `async`, it runs
*on* the event loop and stalls every other request in the process for its whole
duration — measured at an 11.7x slowdown across 10 concurrent requests, i.e.
fully serialized. As plain `def`, FastAPI runs them in its threadpool and they
overlap properly. Do not add `async` back here without also making every
database call non-blocking.
"""

from typing import List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from app.db import service_db, user_db
from app.auth import get_authenticated_user
from app.services.db_errors import run_query
from app.services.entitlements import require_lesson
from app.services.lesson_index import completes_by_exploring, lesson_level
from app.services.review import grade_option, review_questions

router = APIRouter()

# The knowledge-check pass mark, as a fraction. Repeated in
# supabase/migrations/0003_learning.sql, as the expression behind the generated
# `quiz_scores.passed` column. The duplication is deliberate and unavoidable:
# this route has to answer "did I pass?" in the same response that records the
# attempt, and it cannot read a generated column it has not inserted yet. If you
# change one, change both.
PASS_MARK = 0.7


class ExploredRequest(BaseModel):
    lesson_id: str


class QuizSubmitRequest(BaseModel):
    lesson_id: str = Field(..., min_length=1, max_length=100)
    # The option text chosen for each question, by its index in the lesson's
    # quiz; None (or a short list) for a question left unanswered.
    answers: List[Optional[str]] = Field(..., max_length=100)


def _record_completion(user_id, lesson_id, source):
    """Upsert the completion. Idempotent — re-passing a quiz is not an error.

    The idempotency is the table's, not this function's: (user_id, lesson_id) is
    the primary key of lesson_progress, which is what `on_conflict` names.
    """
    # Keyed by auth uid, not email: an email is mutable in Supabase, and a user
    # who changed theirs would silently reappear as a new person with no
    # progress. See the ownership rule in supabase/migrations/0001_foundation.sql.
    run_query(
        service_db().table("lesson_progress").upsert({
            "user_id": user_id,
            "lesson_id": lesson_id,
            "source": source,
        }, on_conflict="user_id,lesson_id"),
        "save your progress",
    )


@router.post("/progress/explored")
def mark_explored(request: Request, req: ExploredRequest):
    """Complete a research lesson the user has read to the end of."""
    user = get_authenticated_user(request)

    if lesson_level(req.lesson_id) is None:
        raise HTTPException(status_code=404, detail="Lesson not found")

    if not completes_by_exploring(req.lesson_id):
        # Not a 403: nothing about the user is wrong. This lesson simply has a
        # knowledge check, and passing it is the only way to complete it.
        raise HTTPException(
            status_code=409,
            detail="This lesson is completed by passing its knowledge check.",
        )
    # A lesson the caller cannot open cannot be completed either, or a locked
    # course could be finished (and certified) without being bought.
    require_lesson(user, req.lesson_id)

    _record_completion(user.id, req.lesson_id, "explored")
    return {"status": "ok", "completed": True, "source": "explored"}


@router.get("/progress")
def get_progress(request: Request):
    """Get all completed lessons for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("lesson_progress")
        .select("lesson_id, completed_at, source")
        .eq("user_id", user.id),
        "load your progress",
    )
    return {"lessons": result.data}


@router.post("/quiz/submit")
def submit_quiz(request: Request, req: QuizSubmitRequest):
    """Grade a knowledge-check attempt, record it, and complete the lesson if
    it passes. Answers and explanations come back only now, after the reader
    has committed to every choice."""
    user = get_authenticated_user(request)

    if lesson_level(req.lesson_id) is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
    questions = review_questions(req.lesson_id)
    if not questions:
        raise HTTPException(status_code=409, detail="This lesson has no knowledge check.")
    require_lesson(user, req.lesson_id)
    if len(req.answers) > len(questions):
        raise HTTPException(status_code=400, detail="More answers than the knowledge check has questions.")

    chosen = list(req.answers) + [None] * (len(questions) - len(req.answers))
    results = [
        {
            "correct": pick is not None and grade_option(q, pick),
            "answer": q["answer"],
            "explanation": q.get("explanation", ""),
        }
        for q, pick in zip(questions, chosen)
    ]
    score = sum(r["correct"] for r in results)
    total = len(questions)
    passed = score / total >= PASS_MARK

    # Every attempt is stored, passing or not: the dashboard shows the best of
    # them, and a history of near-misses is the useful signal for the learner.
    run_query(
        service_db().table("quiz_scores").insert({
            "user_id": user.id,
            "lesson_id": req.lesson_id,
            "score": score,
            "total": total,
        }),
        "save your quiz score",
    )
    if passed:
        _record_completion(user.id, req.lesson_id, "quiz")

    return {
        "status": "ok",
        "score": score,
        "total": total,
        "passed": passed,
        "pass_mark": PASS_MARK,
        "completed": passed,
        "results": results,
    }


@router.get("/quiz")
def get_quiz_scores(request: Request):
    """Get all quiz scores for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("quiz_scores")
        .select("lesson_id, score, total, passed, submitted_at")
        .eq("user_id", user.id)
        .order("submitted_at", desc=True),
        "load your quiz scores",
    )
    return {"scores": result.data}
