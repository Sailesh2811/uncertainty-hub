"""
Lesson progress and quiz scores endpoints.

Completion is decided here, not by the client. A lesson is complete when:

  * tracks 1-3 — the user scores at least PASS_MARK on the knowledge check.
    /quiz/submit records the score and, if it passes, writes the completion in
    the same request. There is no client-facing way to say "mark this
    complete"; the score is the only input.

  * research   — the user reads to the end of the lesson. /progress/explored
    is the only route that writes a completion directly, and it refuses any
    lesson that is not on the research track (which is the only track without
    a quiz to pass).

Both halves matter. If /progress/explored accepted any lesson id, a client
could complete the entire course without answering a question.

These handlers are deliberately `def`, not `async def`. supabase-py is
synchronous: `.execute()` is a blocking httpx call. Declared `async`, it runs
*on* the event loop and stalls every other request in the process for its whole
duration — measured at an 11.7x slowdown across 10 concurrent requests, i.e.
fully serialized. As plain `def`, FastAPI runs them in its threadpool and they
overlap properly. Do not add `async` back here without also making every
database call non-blocking.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from app.db import supabase
from app.auth import get_authenticated_user
from app.services.db_errors import run_query
from app.services.lesson_index import completes_by_exploring, lesson_level

router = APIRouter()

# The knowledge-check pass mark, as a fraction. Repeated in
# supabase/migrations/006_completion_rules_and_activity.sql, which had to
# recompute historical rows by the same rule; if you change it here, that file
# records what the old data was built against.
PASS_MARK = 0.7


class ExploredRequest(BaseModel):
    lesson_id: str


class QuizScoreRequest(BaseModel):
    lesson_id: str
    score: int = Field(ge=0)
    total: int = Field(gt=0)


def _record_completion(user_id, lesson_id, source):
    """Upsert the completion. Idempotent — re-passing a quiz is not an error."""
    # Keyed by auth uid, not email: an email is mutable in Supabase, and a user
    # who changed theirs would silently reappear as a new person with no
    # progress. See supabase/migrations/004_user_id_backfill.sql.
    run_query(
        supabase.table("lesson_progress").upsert({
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

    _record_completion(user.id, req.lesson_id, "explored")
    return {"status": "ok", "completed": True, "source": "explored"}


@router.get("/progress")
def get_progress(request: Request):
    """Get all completed lessons for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        supabase.table("lesson_progress")
        .select("lesson_id, completed_at, source")
        .eq("user_id", user.id),
        "load your progress",
    )
    return {"lessons": result.data}


@router.post("/quiz/submit")
def submit_quiz(request: Request, req: QuizScoreRequest):
    """Record a knowledge-check attempt, completing the lesson if it passes."""
    user = get_authenticated_user(request)

    if lesson_level(req.lesson_id) is None:
        raise HTTPException(status_code=404, detail="Lesson not found")

    # Every attempt is stored, passing or not — the dashboard shows the best of
    # them, and a history of near-misses is the useful signal for the learner.
    run_query(
        supabase.table("quiz_scores").insert({
            "user_id": user.id,
            "lesson_id": req.lesson_id,
            "score": req.score,
            "total": req.total,
        }),
        "save your quiz score",
    )

    # `total > 0` is enforced by the request model, so this cannot divide by
    # zero — but the score is clamped anyway, since a client sending
    # score > total would otherwise pass every lesson with one request.
    fraction = min(req.score, req.total) / req.total
    passed = fraction >= PASS_MARK

    if passed:
        _record_completion(user.id, req.lesson_id, "quiz")

    return {
        "status": "ok",
        "passed": passed,
        "pass_mark": PASS_MARK,
        "completed": passed,
    }


@router.get("/quiz")
def get_quiz_scores(request: Request):
    """Get all quiz scores for the authenticated user."""
    user = get_authenticated_user(request)
    result = run_query(
        supabase.table("quiz_scores")
        .select("lesson_id, score, total, submitted_at")
        .eq("user_id", user.id)
        .order("submitted_at", desc=True),
        "load your quiz scores",
    )
    return {"scores": result.data}
