"""
/api/tutor — the Socratic tutor inside a lesson.

GET  /tutor/status   {enabled}: whether ANTHROPIC_API_KEY is configured
POST /tutor          stream a reply as plain text chunks

The browser sends the lesson id, the text of the page it is showing, and the
conversation so far. The server adds what the browser must not: the lesson's
questions (without answers), and the reader's own record read through RLS.
It never trusts the browser for who the reader is or what they have passed.

Streaming, because a reply that appears word by word is the difference
between a tutor and a loading spinner. Rate limited per user, because every
message costs money and one script must not spend the month's budget.
"""

import logging
import os
from types import SimpleNamespace
from typing import Any, Dict, List, Optional

import anthropic
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.auth import get_authenticated_user
from app.db import user_db
from app.services.db_errors import run_query
from app.services.lesson_content import load_lesson
from app.services.rate_limit import RateLimiter
from app.services.tutor import (
    MODEL, RULES, lesson_context, page_block, reader_context, site_context, strip_dashes, trim_history,
)

logger = logging.getLogger(__name__)
router = APIRouter()

TUTOR_RATE_LIMIT = int(os.environ.get("TUTOR_RATE_LIMIT", "40"))
TUTOR_RATE_WINDOW = int(os.environ.get("TUTOR_RATE_WINDOW", "3600"))
_rate_limiter = RateLimiter(capacity=TUTOR_RATE_LIMIT, window_seconds=TUTOR_RATE_WINDOW)

MAX_REPLY_TOKENS = 800  # a tutor turn is a few sentences; this is a hard ceiling, not a target


class TutorRequest(BaseModel):
    lesson_id: Optional[str] = Field(default=None, max_length=100)
    page_text: str = Field(default="", max_length=60_000)
    messages: List[Dict[str, Any]] = Field(default_factory=list, max_length=60)


def enabled() -> bool:
    return bool(os.getenv("ANTHROPIC_API_KEY"))


def anon_allowed() -> bool:
    """Local development only: let a signed-out browser talk to the tutor.

    Off by default and never set in a deployed environment: with it on, the
    rate limit is per client address instead of per account, and the tutor
    knows nothing about the reader. It exists so the panel can be seen and
    tried on a machine where sign-in is unavailable.
    """
    return os.getenv("TUTOR_ALLOW_ANON") == "true"


@router.get("/tutor/status")
def status():
    return {"enabled": enabled(), "anon": anon_allowed()}


def _reader_rows(user, lesson_id: str):
    db = user_db(user)
    completed = run_query(db.table("lesson_progress").select("lesson_id").eq("user_id", user.id), "load your progress").data
    scores = run_query(
        db.table("quiz_scores").select("lesson_id, score, total").eq("user_id", user.id)
        .eq("lesson_id", lesson_id).order("submitted_at", desc=True).limit(1),
        "load your quiz scores",
    ).data
    review = run_query(
        db.table("review_items").select("lesson_id, q_index, streak").eq("user_id", user.id).eq("lesson_id", lesson_id),
        "load your review items",
    ).data
    return completed, scores, review


@router.post("/tutor")
async def tutor(request: Request, req: TutorRequest):
    if not enabled():
        raise HTTPException(status_code=503, detail="The tutor is not configured on this server.")
    anonymous = False
    try:
        user = await run_in_threadpool(get_authenticated_user, request)
    except HTTPException:
        if not anon_allowed():
            raise
        anonymous = True
        host = request.client.host if request.client else "local"
        user = SimpleNamespace(id=f"anon:{host}", email=None)

    allowed, retry_after = await _rate_limiter.take(user.id)
    if not allowed:
        raise HTTPException(status_code=429, detail=f"You have asked a lot in the last hour. Try again in about {int(retry_after) + 1} seconds.")

    history = trim_history(req.messages)
    if not history:
        raise HTTPException(status_code=400, detail="Ask the tutor something first.")

    lesson = None
    if req.lesson_id:
        try:
            lesson = await run_in_threadpool(load_lesson, req.lesson_id)
        except (FileNotFoundError, OSError, ValueError):
            raise HTTPException(status_code=404, detail="No such lesson.")

    if anonymous:
        completed, scores, review = [], [], []
    else:
        completed, scores, review = await run_in_threadpool(_reader_rows, user, req.lesson_id or "")

    # Stable first, volatile last, so the rules and the lesson (or the site
    # map) cache across every reader; the reader's record and the page vary.
    context = lesson_context(lesson) if lesson else site_context()
    system = [
        {"type": "text", "text": RULES, "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": context, "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": reader_context(req.lesson_id or "", completed, scores, review)},
    ]
    page = page_block(req.page_text)
    if page:
        history = [*history]
        history[-1] = {"role": "user", "content": f"{page}\n\nReader: {history[-1]['content']}"}

    async def stream():
        client = anthropic.AsyncAnthropic()
        try:
            async with client.messages.stream(
                model=MODEL,
                max_tokens=MAX_REPLY_TOKENS,
                system=system,
                messages=history,
                output_config={"effort": "low"},
            ) as s:
                async for text in s.text_stream:
                    yield strip_dashes(text)
                final = await s.get_final_message()
                if final.stop_reason == "refusal":
                    yield "\n\nI cannot help with that one. Ask me about the lesson."
        except anthropic.RateLimitError:
            yield "The tutor is busy right now. Try again in a minute."
        except anthropic.APIStatusError as e:
            logger.warning("Tutor upstream error %s", e.status_code, exc_info=True)
            if "credit balance" in str(e).lower():
                # The key works but the Anthropic account is out of credit: an
                # operator problem, and the reader should not be told to retry.
                yield "Sindhu is offline: the site's tutor account has no credit left. Please tell the site owner."
            else:
                yield "The tutor could not answer just now. Try again shortly."
        except anthropic.APIConnectionError:
            yield "The tutor could not be reached. Check your connection and try again."

    return StreamingResponse(stream(), media_type="text/plain; charset=utf-8",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})
