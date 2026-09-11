"""
Assessment test and challenge attempts.

Grading already happened client-side by the time either route here is called
— against content that ships with the build (lib/assessment/tests.js,
challenges.js, hardwareChallenges.js), the same trust boundary the Circuit
Sandbox's Challenge panel already relies on (see the note above CHALLENGES in
lib/quantum/challenges.js). There is no server-side re-simulation to check a
score against, so these routes do what /api/circuits does: validate the
request shape, then record it as the authenticated caller.

`def`, not `async def` — same reason as saved_circuits.py and progress.py:
the PostgREST client blocks, and declaring these async would run them on the
event loop and serialize every other request behind them.
"""

from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import user_db
from app.services.db_errors import require_rows, run_query

router = APIRouter()


class AssessmentAttemptRequest(BaseModel):
    test_id: str = Field(min_length=1, max_length=80)
    score: int = Field(ge=0)
    total: int = Field(gt=0, le=200)
    # Per-question answers, for a future review screen. Opaque here for the
    # same reason saved_circuits' `circuit` field is: the shape is the
    # frontend's contract, kept in one place rather than mirrored in pydantic.
    answers: Optional[Dict[str, Any]] = None


class ChallengeAttemptRequest(BaseModel):
    challenge_id: str = Field(min_length=1, max_length=80)
    challenge_type: str
    score: float = Field(ge=0, le=1)
    passed: bool


@router.post("/assessment/attempts")
def submit_assessment_attempt(request: Request, req: AssessmentAttemptRequest):
    """Record a test attempt, passing or not — every attempt is stored."""
    user = get_authenticated_user(request)

    # Clamped for the same reason submit_quiz clamps: the insert below is also
    # refused outright by assessment_attempts_score_in_range, which is the
    # copy that holds if something reaches PostgREST without coming through
    # here — this clamp is what keeps the *response* honest about the attempt.
    score = min(req.score, req.total)

    result = run_query(
        user_db(user).table("assessment_attempts").insert({
            "user_id": user.id,
            "test_id": req.test_id,
            "score": score,
            "total": req.total,
            "answers": req.answers,
        }),
        "save your test result",
    )
    row = require_rows(result, "save your test result")[0]
    return {"status": "ok", "passed": row["passed"]}


@router.get("/assessment/attempts")
def get_assessment_attempts(request: Request):
    """Every test attempt for the authenticated user, newest first."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("assessment_attempts")
        .select("test_id, score, total, passed, submitted_at")
        .eq("user_id", user.id)
        .order("submitted_at", desc=True),
        "load your test results",
    )
    return {"attempts": result.data}


@router.post("/assessment/challenge-attempts")
def submit_challenge_attempt(request: Request, req: ChallengeAttemptRequest):
    """Record a challenge attempt (circuit, code or hardware-stack)."""
    user = get_authenticated_user(request)

    if req.challenge_type not in ("circuit", "code", "hardware"):
        raise HTTPException(status_code=400, detail="Unknown challenge type.")

    result = run_query(
        user_db(user).table("challenge_attempts").insert({
            "user_id": user.id,
            "challenge_id": req.challenge_id,
            "challenge_type": req.challenge_type,
            "score": req.score,
            "passed": req.passed,
        }),
        "save your challenge result",
    )
    require_rows(result, "save your challenge result")
    return {"status": "ok"}


@router.get("/assessment/challenge-attempts")
def get_challenge_attempts(request: Request):
    """Every challenge attempt for the authenticated user, newest first."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("challenge_attempts")
        .select("challenge_id, challenge_type, score, passed, submitted_at")
        .eq("user_id", user.id)
        .order("submitted_at", desc=True),
        "load your challenge results",
    )
    return {"attempts": result.data}
