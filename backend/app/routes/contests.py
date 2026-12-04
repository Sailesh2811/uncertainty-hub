"""
The participant side of a contest: enter, answer, submit, see where you came.

THE ONE RULE THIS FILE EXISTS TO ENFORCE
----------------------------------------
Nothing the browser says about a score is believed. The client sends the raw
answers a participant chose -- an option id, a circuit, a program -- and the
server decides what they are worth, against the key in
backend/content/assessments/ that never left the machine.

That is the difference between this and /api/assessment/attempts, which records
a score the browser computed. Both are correct for what they do: an attempt is
a practice record, a contest session decides a ranking.

READS GO THROUGH THE CALLER, WRITES GO THROUGH service_role
-----------------------------------------------------------
Reads use `user_db(user)`, so the policies in 0009 are the boundary: a contest
the caller was not invited to simply is not there, and an uninvited GET returns
404 because the row did not exist *for them*, not because this file checked.

Writes to contest_sessions use `service_db()` and are filtered by hand. This is
the second justified caller of it in the codebase, alongside the achievement
award, and for the same reason: `contest_sessions` has no insert or update
policy for anyone, deliberately, because a client that could write there could
write itself a perfect score. Every query below therefore carries its own
`.eq("user_id", user.id)`, and those filters are load-bearing authorization
rather than index hints. See the header of supabase/migrations/0009_contests.sql.

`async def` on the submit path, `def` everywhere else. The PostgREST client
blocks (see progress.py), so the blocking handlers stay sync and run in the
threadpool; submit has to await the executor pool to run a code answer, so it
is async and pushes its database work into the threadpool by hand.
"""

import logging
import tempfile
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.auth import get_authenticated_user
from app.db import service_db, user_db
from app.services import contests as rules
from app.services.assessment_content import (
    PASS_FIDELITY,
    grade_circuit,
    grade_code,
    grade_mcq,
    load_test,
    public_question,
    question_map,
)
from app.services.circuit_grader import score_circuit_answer
from app.services.approach import genuine_probability, verdict
from app.services.credits import award_contest_credits
from app.services import precheck
from app.services.db_errors import require_rows, run_query
from app.services.worker_pool import get_pool

logger = logging.getLogger(__name__)

router = APIRouter()

# Columns of `contests` a participant is allowed to see. `test_id` is absent on
# purpose: it names a file whose practice copy ships in the frontend bundle
# complete with answers, so handing it over during a live contest would point
# straight at the key.
PARTICIPANT_CONTEST_FIELDS = (
    "id, slug, title, description, duration_minutes, question_count, "
    "pass_mark, status, started_at, ends_at, results_released_at, visibility, proctored"
)

# What a proctored runner may report (0024's CHECK holds the same list), and
# how many rows one attempt may write. The cap is a bound on a client posting
# in a loop, far above any honest attempt; past it the count stops growing and
# the admin already has the story.
PROCTOR_KINDS = ("hidden", "blur", "fullscreen_exit", "copy", "paste", "context_menu")
MAX_PROCTOR_EVENTS = 500

# Fields the server needs and the participant must not see. `_load_contest`
# reads them -- the paper cannot be built without knowing which test it comes
# from -- and `_public` strips them from every response. Selecting only the
# participant fields was the first version, and Start then failed with a 500 on
# every contest because nothing in the handler knew which test to draw from.
SERVER_ONLY_FIELDS = ("test_id",)


def _public(contest: dict) -> dict:
    """A contest row as the participant may see it."""
    return {k: v for k, v in contest.items() if k not in SERVER_ONLY_FIELDS}

# How long a single code answer may run while being graded. Shorter than the
# Compiler's 30s: a submission with ten code questions in it must not hold a
# request for five minutes.
CODE_GRADE_TIMEOUT = 15


class AnswerSaveRequest(BaseModel):
    # Opaque, for the same reason saved_circuits' `circuit` is: the per-type
    # shape is the frontend's contract and mirroring it in pydantic would mean
    # two definitions of an mcq answer. Size is bounded by the column's own
    # CHECK, which is the copy that holds.
    answers: Dict[str, Any] = Field(default_factory=dict)


class SubmitRequest(BaseModel):
    answers: Dict[str, Any] = Field(default_factory=dict)


class ProctorEventRequest(BaseModel):
    kind: Literal[PROCTOR_KINDS]  # type: ignore[valid-type]


# ── shared lookups ─────────────────────────────────────────────────────────

def _load_contest(user, slug: str) -> dict:
    """The contest, as this caller can see it. 404 covers "no such contest" and
    "not invited" identically, which is the honest answer to both: an uninvited
    caller has no business learning that a contest exists."""
    result = run_query(
        user_db(user).table("contests")
        .select(PARTICIPANT_CONTEST_FIELDS + ", " + ", ".join(SERVER_ONLY_FIELDS))
        .eq("slug", slug),
        "load this contest",
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No contest here, or you are not on its list.")
    return result.data[0]


def _load_session(user, contest_id: str) -> Optional[dict]:
    result = run_query(
        user_db(user)
        .table("contest_sessions")
        .select("*")
        .eq("contest_id", contest_id)
        .eq("user_id", user.id),
        "load your contest session",
    )
    return result.data[0] if result.data else None


def _results_out(contest: dict) -> bool:
    """Released by an admin, or a public contest whose window has closed.

    Mirrors the gate on the contest_leaderboard view in 0011: the two must
    agree, or a participant would be told results are out and then read an
    empty board.
    """
    if contest.get("results_released_at"):
        return True
    return contest.get("visibility") == "public" and rules.contest_phase(contest) == "closed"


def _session_view(contest: dict, session: Optional[dict]) -> dict:
    """What the runner needs to draw a state, without the grade before release."""
    if not session:
        return {"status": "none"}
    released = _results_out(contest)
    # The effective expiry, not the stored one: an admin's End has to show up
    # on a participant's clock too. See rules.effective_expiry.
    expires = rules.effective_expiry(session, contest)
    view = {
        "status": session["status"],
        "started_at": session.get("started_at"),
        "expires_at": rules.iso(expires),
        "submitted_at": session.get("submitted_at"),
        "seconds_remaining": rules.seconds_remaining(expires) if session["status"] == "active" else 0,
    }
    if released:
        view.update({
            "score": session.get("score"),
            "total": session.get("total"),
            "passed": session.get("passed"),
            "points": session.get("points"),
            "detail": session.get("detail"),
        })
    return view


# ── the list ───────────────────────────────────────────────────────────────

@router.get("")
def list_contests(request: Request):
    """Every contest this caller is invited to, with its phase and their state.

    Draft contests are absent, and that is the database's answer rather than a
    filter here: the participant SELECT policy in 0009 excludes them, so an
    admin adding the first email address to a contest they are still writing
    does not publish it.
    """
    user = get_authenticated_user(request)

    result = run_query(
        user_db(user)
        .table("contests")
        .select(PARTICIPANT_CONTEST_FIELDS)
        .order("started_at", desc=True),
        "load your contests",
    )
    contests = result.data or []
    if not contests:
        return {"contests": []}

    sessions = run_query(
        user_db(user)
        .table("contest_sessions")
        .select("contest_id, status, started_at, expires_at, submitted_at, score, total, passed")
        .eq("user_id", user.id),
        "load your contest sessions",
    )
    by_contest = {s["contest_id"]: s for s in sessions.data or []}

    return {
        "contests": [
            {
                **contest,
                "phase": rules.contest_phase(contest),
                "session": _session_view(contest, by_contest.get(contest["id"])),
            }
            for contest in contests
        ]
    }


@router.get("/{slug}")
def get_contest(request: Request, slug: str):
    """One contest's briefing: the rules, the clock, and where this caller stands.

    No questions. They arrive only from /start, and only while the clock runs.
    """
    user = get_authenticated_user(request)
    contest = _load_contest(user, slug)
    session = _load_session(user, contest["id"])
    return {
        **_public(contest),
        "phase": rules.contest_phase(contest),
        "session": _session_view(contest, session),
    }


# ── entering ───────────────────────────────────────────────────────────────

@router.post("/{slug}/start")
def start_contest(request: Request, slug: str):
    """Open this caller's attempt, or hand back the one already open.

    A second Start is a resume, never a fresh clock. The unique constraint on
    (contest_id, user_id) is what makes that true even against two tabs racing:
    the loser of the race gets a conflict, re-reads, and resumes.
    """
    user = get_authenticated_user(request)
    contest = _load_contest(user, slug)
    phase = rules.contest_phase(contest)

    session = _load_session(user, contest["id"])

    if session:
        # An attempt already exists. Resuming it is allowed even after the
        # contest window shuts, because the runner needs to be able to render a
        # finished attempt; what it cannot do is take answers, which every write
        # route below re-checks for itself.
        return _resume_payload(user, contest, session)

    if phase == "scheduled":
        raise HTTPException(status_code=409, detail="This contest has not started yet.")
    if phase != "open":
        raise HTTPException(status_code=409, detail="This contest is closed.")

    test = _load_test_or_500(contest)
    question_ids = rules.pick_questions(contest, test.get("questions") or [], user.id)
    if not question_ids:
        raise HTTPException(status_code=500, detail="This contest's test has no questions.")

    started = rules.now_utc()
    expires = rules.session_expiry(contest, started)
    if expires <= started:
        raise HTTPException(status_code=409, detail="This contest is closed.")

    # service_role: contest_sessions has no insert policy for anyone. Filtered
    # by hand -- user_id is the verified uid off the token, never from the body.
    try:
        created = run_query(
            service_db().table("contest_sessions").insert({
                "contest_id": contest["id"],
                "user_id": user.id,
                "question_ids": question_ids,
                "started_at": rules.iso(started),
                "expires_at": rules.iso(expires),
                "status": "active",
            }),
            "start this contest",
        )
        session = require_rows(created, "start this contest")[0]
    except HTTPException:
        # Two tabs pressed Start together, or a retry after a timeout that
        # actually landed. Either way the attempt exists; resume it rather than
        # reporting a failure for a thing that worked.
        session = _load_session(user, contest["id"])
        if not session:
            raise

    _claim_invite(user, contest["id"])
    return _resume_payload(user, contest, session)


@router.get("/{slug}/session")
def resume_contest(request: Request, slug: str):
    """The open attempt: the questions, the saved answers, the time left."""
    user = get_authenticated_user(request)
    contest = _load_contest(user, slug)
    session = _load_session(user, contest["id"])
    if not session:
        raise HTTPException(status_code=404, detail="You have not started this contest.")
    return _resume_payload(user, contest, session)


def _resume_payload(user, contest: dict, session: dict) -> dict:
    """The runner's whole world: stripped questions, saved answers, the clock."""
    test = _load_test_or_500(contest)
    questions = question_map(test)

    # Driven off `question_ids`, not off the test roster: this participant's
    # paper is what they were given, and a question edited or removed from the
    # content since they started must not silently change it. An id that no
    # longer resolves is dropped here and scored wrong at submit, which is the
    # only safe reading -- but it is also a content bug, so it is logged.
    ordered = []
    for qid in session.get("question_ids") or []:
        question = questions.get(qid)
        if question is None:
            logger.error("Contest %s session references unknown question %s", contest["slug"], qid)
            continue
        ordered.append(public_question(question))

    expires = rules.effective_expiry(session, contest)
    return {
        "contest": {**_public(contest), "phase": rules.contest_phase(contest)},
        "session": _session_view(contest, session),
        "questions": ordered,
        "answers": session.get("answers") or {},
        "seconds_remaining": rules.seconds_remaining(expires) if session.get("status") == "active" else 0,
        "pass_fidelity": PASS_FIDELITY,
        # A reload must not reset the count the participant was shown.
        "proctor_events": _proctor_count(user, session["id"]) if contest.get("proctored") else 0,
    }


def _proctor_count(user, session_id: str) -> int:
    """How many leave events this attempt has on record, read through RLS."""
    result = run_query(
        user_db(user).table("contest_proctor_events")
        .select("id", count="exact").eq("session_id", session_id).limit(1),
        "load your proctoring record",
    )
    return result.count or 0


def _load_test_or_500(contest: dict) -> dict:
    try:
        return load_test(contest["test_id"])
    except (KeyError, FileNotFoundError):
        # The contest names a test that is not on this deployment. An admin
        # cannot fix that from the portal, so it is a 500 and a log line, not a
        # 404 at the participant.
        logger.error("Contest %s names a missing test %s", contest.get("slug"), contest.get("test_id"))
        raise HTTPException(status_code=500, detail="This contest's test is unavailable. Tell an administrator.")


def _claim_invite(user, contest_id: str) -> None:
    """Record which account turned out to be behind an invited address.

    Best-effort: it is a convenience for the admin's results screen and nothing
    depends on it, so a failure here must not cost the participant their start.
    The invite is found by address because that is the only handle it has.
    """
    if not user.email:
        return
    try:
        service_db().table("contest_invites").update({"user_id": user.id}) \
            .eq("contest_id", contest_id).eq("email", user.email.lower()).execute()
    except Exception:  # noqa: BLE001 - see the docstring
        logger.warning("Could not claim the invite for %s on contest %s", user.id, contest_id, exc_info=True)


# ── answering ──────────────────────────────────────────────────────────────

@router.post("/{slug}/answers")
def save_answers(request: Request, slug: str, req: AnswerSaveRequest, background: BackgroundTasks):
    """Autosave the draft, so a closed tab does not cost the paper.

    Draft only. Nothing here grades, and the stored blob is scored from scratch
    at submit -- so a participant who fiddles with this payload is fiddling with
    their own answers, which they are entitled to do right up until they submit.
    """
    user = get_authenticated_user(request)
    contest = _load_contest(user, slug)
    session = _load_session(user, contest["id"])
    if not session:
        raise HTTPException(status_code=404, detail="You have not started this contest.")
    if not rules.session_is_live(session, contest=contest):
        raise HTTPException(status_code=409, detail="Your time is up. This attempt no longer takes answers.")

    allowed = set(session.get("question_ids") or [])
    answers = {k: v for k, v in req.answers.items() if k in allowed}

    run_query(
        service_db().table("contest_sessions").update({"answers": answers})
        .eq("id", session["id"]).eq("user_id", user.id).eq("status", "active"),
        "save your answers",
    )
    # Code answers with new programs are run now, after the response, so that
    # Submit finds them already graded (0013). Nothing about the result reaches
    # the participant; it is a cache the grader consults.
    background.add_task(_precheck_code, contest, session, answers)
    return {"status": "ok", "seconds_remaining": rules.seconds_remaining(rules.effective_expiry(session, contest))}


@router.post("/{slug}/proctor")
def record_proctor_event(request: Request, slug: str, req: ProctorEventRequest):
    """Record that a proctored runner saw the participant leave the paper.

    Evidence for the organiser, never a grade: nothing reads these rows when
    scoring. Refused on an unproctored contest and on an attempt that no longer
    takes answers, so the record covers the time the clock ran and nothing
    else. service_role, because contest_proctor_events has no insert policy
    (0024); uid, session and contest all come from rows this caller already
    resolved, never from the body.
    """
    user = get_authenticated_user(request)
    contest = _load_contest(user, slug)
    if not contest.get("proctored"):
        raise HTTPException(status_code=409, detail="This contest is not proctored.")
    session = _load_session(user, contest["id"])
    if not session:
        raise HTTPException(status_code=404, detail="You have not started this contest.")
    if not rules.session_is_live(session, contest=contest):
        raise HTTPException(status_code=409, detail="This attempt is closed.")

    count = _proctor_count(user, session["id"])
    if count >= MAX_PROCTOR_EVENTS:
        return {"recorded": False, "count": count}

    run_query(
        service_db().table("contest_proctor_events").insert({
            "session_id": session["id"],
            "contest_id": contest["id"],
            "user_id": user.id,
            "kind": req.kind,
        }),
        "record this proctoring event",
    )
    return {"recorded": True, "count": count + 1}


async def _precheck_code(contest: dict, session: dict, answers: Dict[str, Any]) -> None:
    """Run each changed code answer once and cache the result on the session.

    Throttled per question by precheck.stale; one participant cannot take the
    pool by autosaving a new program every two seconds. Two autosaves racing
    for the same question may both run it; the second write wins and the cost
    is one spare run. ponytail: a per-session lock would remove that if the
    pool ever shows it.
    """
    try:
        test = await run_in_threadpool(_load_test_or_500, contest)
    except HTTPException:
        return
    questions = question_map(test)
    cache = dict(session.get("precheck") or {})
    changed = False
    for qid, answer in answers.items():
        question = questions.get(qid)
        if not question or question.get("type") != "code":
            continue
        code = precheck.code_of(answer)
        if code is None or not precheck.stale(cache.get(qid), code):
            continue
        stdout, error = await _run_code_answer(answer)
        entry = {"hash": precheck.fingerprint(code), "at": rules.iso(rules.now_utc()),
                 "stdout": stdout, "error": error}
        correct, _info = grade_code(question, stdout)
        if correct and not error:
            probability = await genuine_probability(question, code)
            if probability is not None:
                entry["approach"] = verdict(probability)
                entry["approach_p"] = round(probability, 3)
        cache[qid] = entry
        changed = True
    if not changed:
        return
    try:
        await run_in_threadpool(lambda: service_db().table("contest_sessions")
                                .update({"precheck": cache})
                                .eq("id", session["id"]).eq("status", "active").execute())
    except Exception:  # noqa: BLE001 - a cache miss at Submit is the only consequence
        logger.warning("Could not store precheck for session %s", session.get("id"), exc_info=True)


@router.post("/{slug}/submit")
async def submit_contest(request: Request, slug: str, req: SubmitRequest):
    """Grade this attempt on the server and lock it.

    One submission per attempt. The `.eq("status", "active")` on the update is
    what enforces that against a double-click: the second write matches no row
    and `require_rows` turns that into a refusal, rather than re-grading and
    overwriting a result that is already on a leaderboard.
    """
    user = get_authenticated_user(request)

    contest = await run_in_threadpool(_load_contest, user, slug)
    session = await run_in_threadpool(_load_session, user, contest["id"])
    if not session:
        raise HTTPException(status_code=404, detail="You have not started this contest.")
    if session.get("status") != "active":
        raise HTTPException(status_code=409, detail="This attempt has already been submitted.")
    if not rules.submission_allowed(session, contest=contest):
        # The clock beat them. The attempt is closed out and graded on whatever
        # was last autosaved, which is the honest outcome: the work exists, and
        # discarding it would punish the participant for the browser's timing.
        graded = await grade_session(contest, session, session.get("answers") or {})
        await run_in_threadpool(close_out, session, graded)
        raise HTTPException(status_code=409, detail="Your time ran out. Your last saved answers were submitted.")

    allowed = set(session.get("question_ids") or [])
    answers = {k: v for k, v in req.answers.items() if k in allowed}

    graded = await grade_session(contest, session, answers)
    await run_in_threadpool(close_out, session, {**graded, "answers": answers})

    released = bool(contest.get("results_released_at"))
    return {
        "status": "submitted",
        # Withheld until an admin releases results. A contest that tells the
        # first participant their score has told everyone behind them the paper.
        "score": graded["score"] if released else None,
        "total": graded["total"],
        "passed": graded["passed"] if released else None,
        "results_released": released,
    }


def close_out(session: dict, graded: dict) -> None:
    """Write the server's grade and lock the attempt.

    Keyed by the session's own id *and* its user_id, both read from a row the
    caller already had -- this is a service_role write, so those filters are the
    authorization. The admin release path calls this too, for attempts whose
    owner never came back; that is why it takes the session rather than a user.
    """
    now = rules.now_utc()
    started = rules.parse_time(session.get("started_at"))
    expires = rules.parse_time(session.get("expires_at"))
    allowed = (expires - started).total_seconds() if started and expires else 0
    # An abandoned attempt graded at release used its whole clock; min() says so.
    taken = min((now - started).total_seconds(), allowed) if started else allowed
    payload = {
        "status": "submitted",
        "submitted_at": rules.iso(now),
        "score": graded["score"],
        "total": graded["total"],
        "passed": graded["passed"],
        "points": rules.points_for(graded["detail"], taken, allowed),
        "detail": graded["detail"],
    }
    if "answers" in graded:
        payload["answers"] = graded["answers"]

    result = run_query(
        service_db().table("contest_sessions").update(payload)
        .eq("id", session["id"]).eq("user_id", session["user_id"]).eq("status", "active"),
        "submit this contest",
    )
    require_rows(result, "submit this contest")


async def grade_session(contest: dict, session: dict, answers: Dict[str, Any]) -> dict:
    """Score every question this participant was given, against the server key.

    Unanswered counts as wrong -- see `roll_up`. Code questions are run for
    real, one at a time rather than concurrently: the executor pool is shared
    with the Compiler, and a ten-question submission firing ten runs at once
    would be one participant taking the pool.
    """
    test = await run_in_threadpool(_load_test_or_500, contest)
    questions = question_map(test)
    detail: Dict[str, dict] = {}

    for qid in session.get("question_ids") or []:
        question = questions.get(qid)
        if question is None:
            detail[qid] = {"correct": False, "error": "This question is no longer in the test."}
            continue

        answer = answers.get(qid)
        kind = question.get("type")

        if kind == "mcq":
            correct, info = grade_mcq(question, answer)
        elif kind == "circuit":
            fidelity, error = await run_in_threadpool(score_circuit_answer, question, answer)
            correct, info = grade_circuit(question, fidelity)
            if error:
                info["error"] = error
        elif kind == "code":
            code = precheck.code_of(answer)
            hit = precheck.cached_run((session.get("precheck") or {}).get(qid), code) if code else None
            if hit:
                # Graded in the background on autosave (0013); same code, same
                # run. This is what keeps Submit cheap when a field finishes at
                # once.
                stdout, error, extra = hit
            else:
                stdout, error = await _run_code_answer(answer)
                extra = {}
            correct, info = grade_code(question, stdout)
            if error:
                info["error"] = error
            if correct and not extra and code:
                # Right output; was it computed? Only a correct answer is worth
                # asking about, and Jev being unreachable leaves it at genuine.
                probability = await genuine_probability(question, code)
                if probability is not None:
                    extra = {"approach": verdict(probability), "approach_p": round(probability, 3)}
            if correct:
                info.update(extra)
        else:
            logger.error("Contest %s has a question of unknown type %r", contest.get("slug"), kind)
            correct, info = False, {"error": "This question type cannot be graded."}

        detail[qid] = {"correct": correct, **info}

    total = len(session.get("question_ids") or [])
    score, total, passed = rules.roll_up(detail, total, contest.get("pass_mark") or 0.7)
    return {"score": score, "total": total, "passed": passed, "detail": detail}


async def _run_code_answer(answer: Any):
    """(stdout, error) from running a submitted program in the sandbox.

    The participant's *code* is what was submitted; whatever the browser claimed
    it printed is ignored entirely. A run that fails scores zero with the reason
    attached rather than failing the submission -- one broken program must not
    cost a participant the rest of their paper.
    """
    code = answer.get("code") if isinstance(answer, dict) else answer
    if not isinstance(code, str) or not code.strip():
        return None, "No program submitted."
    if len(code) > 100_000:
        return None, "Program too large to grade."

    plot_dir = tempfile.mkdtemp(prefix="qc_contest_")
    try:
        result = await get_pool().execute(code, plot_dir, timeout=CODE_GRADE_TIMEOUT)
    except TimeoutError:
        return None, "Your program did not finish in time."
    except Exception:  # noqa: BLE001 - see the docstring
        logger.warning("Contest code grading failed", exc_info=True)
        return None, "Your program could not be run."

    if not result.get("success"):
        return result.get("stdout") or "", (result.get("stderr") or "Your program raised an error.")[:500]
    return result.get("stdout") or "", None


# ── results ────────────────────────────────────────────────────────────────

async def _grade_abandoned(contest: dict) -> None:
    """Grade the attempts nobody submitted, once a public contest has closed.

    The admin Release route does this for invite contests; a weekly public
    contest has no admin at the door, so the first leaderboard read does it.
    service_role is the only reader that can see everyone's active sessions,
    and the write is close_out, the same path a live submit takes. Two readers
    racing here is harmless: close_out's `.eq("status", "active")` lets exactly
    one of them close each session and the other's write touches nothing.
    """
    sessions = await run_in_threadpool(lambda: run_query(
        service_db().table("contest_sessions").select("*")
        .eq("contest_id", contest["id"]).eq("status", "active"),
        "load the unfinished attempts",
    ))
    for session in sessions.data or []:
        if not rules.is_abandoned(session, contest=contest):
            continue
        graded = await grade_session(contest, session, session.get("answers") or {})
        try:
            await run_in_threadpool(close_out, session, graded)
        except HTTPException:
            logger.info("Session %s was closed by its owner during auto-release", session.get("id"))


@router.get("/{slug}/leaderboard")
async def get_leaderboard(request: Request, slug: str):
    """The standings, once an admin has released them.

    Sealed until then, and sealed by this route rather than by the policy,
    because the policy's job is "may this person read their own row" and the
    leaderboard is everybody's. A participant reading it before release would
    be reading the paper of anyone who finished ahead of them.

    It reads `contest_leaderboard`, not `contest_sessions`. The participant
    policy on the sessions table is `user_id = auth.uid()`, so selecting from it
    here would return a leaderboard of one. The view is the schema's answer to
    "these columns, to these people, once results are out" -- see the header
    above it in 0009. No names: it carries an opaque uuid, which is enough to
    mark which row is yours and nothing else.
    """
    user = await run_in_threadpool(get_authenticated_user, request)
    contest = await run_in_threadpool(_load_contest, user, slug)
    if not _results_out(contest):
        raise HTTPException(status_code=409, detail="Results are not out yet.")
    if not contest.get("results_released_at"):
        await _grade_abandoned(contest)

    result = await run_in_threadpool(lambda: run_query(
        user_db(user)
        .table("contest_leaderboard")
        .select("user_id, score, total, points, passed, started_at, submitted_at, status")
        .eq("contest_id", contest["id"]),
        "load the leaderboard",
    ))

    ranked = rules.rank_sessions(result.data or [])
    # Results are out, so the placings are final: pay them. Idempotent by the
    # ledger's unique key, so every read after the first offers nothing new.
    await run_in_threadpool(award_contest_credits, contest, ranked)
    return {
        "contest": {"slug": contest["slug"], "title": contest["title"]},
        "entries": [
            {
                "rank": row["rank"],
                "score": row.get("score"),
                "total": row.get("total"),
                "passed": row.get("passed"),
                "points": row.get("points"),
                "seconds_taken": row.get("seconds_taken"),
                "is_you": row["user_id"] == user.id,
            }
            for row in ranked
        ],
    }
