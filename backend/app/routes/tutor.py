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

import json
import logging
import os
from datetime import datetime, timezone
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
from app.services import billing, guardrails
from app.services import entitlements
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

# Daily ceilings, per user and for the whole site. In-memory and keyed by the
# UTC date, which is exact for one API process (the Dockerfile runs one) and a
# per-replica cap otherwise. ponytail: move to a table if replicas multiply.
TUTOR_DAILY_USER_CAP = int(os.environ.get("TUTOR_DAILY_USER_CAP", "150"))
TUTOR_DAILY_SITE_CAP = int(os.environ.get("TUTOR_DAILY_SITE_CAP", "3000"))
_daily: Dict[str, int] = {}


def _count_today(key: str) -> int:
    day = datetime.now(timezone.utc).date().isoformat()
    k = f"{day}:{key}"
    _daily[k] = _daily.get(k, 0) + 1
    for stale in [x for x in _daily if not x.startswith(day)]:
        _daily.pop(stale, None)
    return _daily[k]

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

    if _count_today(user.id) > TUTOR_DAILY_USER_CAP:
        raise HTTPException(status_code=429, detail="You have reached today's limit with the tutor. It resets at midnight UTC.")
    if _count_today("site") > TUTOR_DAILY_SITE_CAP:
        raise HTTPException(status_code=503, detail="The tutor has reached its limit for today across the site. Please try tomorrow.")

    # Walls before any model call. A refusal is a fixed sentence, never the model.
    last = history[-1]["content"]
    if guardrails.looks_like_injection(last):
        _audit(user.id, req.lesson_id, "injection", last)
        return _fixed(guardrails.REFUSE_INJECTION)
    if not guardrails.on_topic(last, history[:-1]):
        _audit(user.id, req.lesson_id, "off_topic", last)
        return _fixed(guardrails.REDIRECT_OFF_TOPIC)

    # Metered after the walls, so a message the guardrails answer with a fixed
    # sentence costs nothing, and before the model, so a refused charge never
    # spends an Anthropic call. A local anonymous reader is never metered.
    if not anonymous:
        await run_in_threadpool(billing.meter, user, billing.TUTOR)

    lesson = None
    if req.lesson_id:
        try:
            lesson = await run_in_threadpool(load_lesson, req.lesson_id)
        except (FileNotFoundError, OSError, ValueError):
            raise HTTPException(status_code=404, detail="No such lesson.")
        # A lesson the reader has not opened (0017) is not handed to the
        # model: the tutor falls back to the site map, as it does off a lesson.
        if not anonymous and not await run_in_threadpool(lambda: entitlements.load(user).lesson(req.lesson_id)):
            lesson = None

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
    # The page text and the reader's words are fenced as untrusted content. A
    # page that itself reads like an instruction to the model is dropped.
    page = page_block(req.page_text)
    if guardrails.looks_like_injection(page):
        _audit(user.id, req.lesson_id, "page_injection", page[:200])
        page = ""
    history = [*history]
    history[-1] = {"role": "user", "content": guardrails.wrap_untrusted(page, history[-1]["content"])}

    # The reply is buffered and checked before a byte reaches the reader. That
    # costs the word-by-word effect; a leak that is on screen for one second
    # is a leak, so the check has to come first.
    client = anthropic.AsyncAnthropic()
    try:
        async with client.messages.stream(
            model=MODEL,
            max_tokens=MAX_REPLY_TOKENS,
            system=system,
            messages=history,
            output_config={"effort": "low"},
        ) as s:
            final = await s.get_final_message()
    except anthropic.RateLimitError:
        return _fixed("The tutor is busy right now. Try again in a minute.")
    except anthropic.APIStatusError as e:
        logger.warning("Tutor upstream error %s", e.status_code, exc_info=True)
        if "credit balance" in str(e).lower():
            # The key works but the Anthropic account is out of credit: an
            # operator problem, and the reader should not be told to retry.
            return _fixed("Sindhu is offline: the site's tutor account has no credit left. Please tell the site owner.")
        return _fixed("The tutor could not answer just now. Try again shortly.")
    except anthropic.APIConnectionError:
        return _fixed("The tutor could not be reached. Check your connection and try again.")

    if final.stop_reason == "refusal":
        _audit(user.id, req.lesson_id, "model_refusal", last)
        return _fixed("I cannot help with that one. Ask me about the lesson.")
    reply = strip_dashes("".join(b.text for b in final.content if b.type == "text")).strip()
    if final.stop_reason == "max_tokens":
        reply = reply.rsplit(".", 1)[0] + "." if "." in reply else guardrails.REPLY_TOO_LONG
    checked = guardrails.check_reply(reply, lesson, RULES)
    if checked is not reply:
        _audit(user.id, req.lesson_id, "reply_replaced", reply[:200])
    else:
        _audit(user.id, req.lesson_id, "ok", "")
    return _fixed(checked)


def _fixed(text: str) -> StreamingResponse:
    """One chunk, same content type the client already reads."""
    async def one():
        yield text
    return StreamingResponse(one(), media_type="text/plain; charset=utf-8",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


def _audit(user_id: str, lesson_id, outcome: str, sample: str) -> None:
    """One structured line per exchange: who (uid only), where, what the walls did.

    Sample text is capped and only recorded when a wall fired, so the log is
    an audit trail for refusals rather than a transcript of every reader.
    """
    logger.info("tutor %s", json.dumps({
        "uid": user_id, "lesson": lesson_id, "outcome": outcome,
        "sample": sample[:200] if outcome != "ok" else "",
    }, ensure_ascii=False))
