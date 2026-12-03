"""
The admin side of a contest: write it, invite people, open the door, close it.

A sixth admin surface, mounted under the same /api/admin prefix and behind the
same `require_admin`. It is a separate module from admin.py only because
admin.py is already five screens long and this is a lifecycle rather than a
report.

IT USES `user_db(user)`, LIKE EVERY OTHER ADMIN ROUTE. The "Admins manage
contests" and "Admins manage contest invites" policies in 0009 are what widen
what an admin may write, so a handler here that forgot a filter would touch too
much of what an admin is *already allowed* to touch rather than opening a hole.
`contest_sessions` is read the same way (admins have a SELECT policy on it) and
is never written by hand from here: an admin has no route that sets a score,
because a contest an admin could re-score by hand would not be a contest. The
one write that reaches it is Release grading an abandoned attempt, and that
goes through `grade_session` + `close_out` in routes/contests.py -- the same
server-side grader and the same service_role write a participant's own submit
uses, so there is still exactly one way a score gets into that table.

THE LIFECYCLE, AND WHY IT IS FOUR BUTTONS AND NOT A SCHEDULE
------------------------------------------------------------
    draft --Start--> live --End--> ended --Release--> results out

The obvious alternative is to let an admin set a start time days ahead and have
something fire. That needs a scheduler, and a scheduler that fails to fire on
the morning of the contest is a worse failure than any it prevents. Start is a
button: an admin presses it, `started_at` is now, and `ends_at` is now plus the
window they chose. End is a button too, but it is not the only way a contest
closes -- `contest_phase()` derives "closed" from the clock, so a contest whose
window has passed is shut whether or not anybody pressed anything.

Release is deliberately separate from End. Results that appeared the moment the
window shut would be results nobody had looked at, and a contest is exactly the
place where a grading complaint arrives before the leaderboard should.
"""

import logging
import re
from datetime import datetime, timedelta, timezone
from typing import List, Literal, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.db import user_db
from app.routes.admin import require_admin
from app.routes.contests import close_out, grade_session
from app.services import contests as rules
from app.services.credits import award_contest_credits
from app.services.assessment_content import load_test, test_summaries
from app.services.db_errors import require_rows, run_query

logger = logging.getLogger(__name__)

router = APIRouter()

# Enough to paste a class list into the box, well short of a body that costs
# the database anything. An admin with more than this has a spreadsheet, and
# pasting it in two halves is a smaller problem than an unbounded insert.
MAX_INVITES_PER_REQUEST = 500

# Bounds on the window an admin may open in one press. Twelve hours is already
# far past any contest this platform runs; the cap exists so a typo in a text
# box cannot leave a contest open for a year.
MIN_WINDOW_MINUTES = 1
MAX_WINDOW_MINUTES = 720

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

CONTEST_FIELDS = (
    "id, slug, title, description, test_id, duration_minutes, question_count, "
    "shuffle, pass_mark, status, started_at, ends_at, results_released_at, visibility, "
    "proctored, created_at, updated_at"
)


class ContestCreateRequest(BaseModel):
    slug: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=160)
    test_id: str = Field(min_length=1, max_length=80)
    duration_minutes: int = Field(ge=1, le=600)
    description: Optional[str] = Field(default=None, max_length=2000)
    question_count: Optional[int] = Field(default=None, ge=1, le=200)
    shuffle: bool = True
    pass_mark: float = Field(default=0.70, gt=0, le=1)
    # 'public' is the weekly contest: any signed-in account may enter, results
    # unseal on their own when the window closes (0011). 'invite' is 0009.
    visibility: Literal["invite", "public"] = "invite"
    # A proctored contest's runner asks for fullscreen and logs leave events
    # (0024). Evidence for this screen, never a grade.
    proctored: bool = False
    # Scheduling. A contest with `starts_at` is created live with its window
    # already set, so it opens on its own: contest_phase reads 'scheduled'
    # until then. Without it the contest is a draft an admin starts by hand.
    starts_at: Optional[datetime] = None
    window_minutes: Optional[int] = Field(default=None, ge=1, le=7 * 24 * 60)


class ContestUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, max_length=2000)
    test_id: Optional[str] = Field(default=None, min_length=1, max_length=80)
    duration_minutes: Optional[int] = Field(default=None, ge=1, le=600)
    question_count: Optional[int] = Field(default=None, ge=1, le=200)
    shuffle: Optional[bool] = None
    pass_mark: Optional[float] = Field(default=None, gt=0, le=1)
    proctored: Optional[bool] = None


class InviteRequest(BaseModel):
    # One textarea, pasted. Split and validated below rather than by pydantic,
    # because an admin who pastes forty addresses and one typo wants the
    # thirty-nine to land and the typo named -- not a 422 for the whole box.
    emails: List[str] = Field(default_factory=list, max_length=MAX_INVITES_PER_REQUEST)


class StartRequest(BaseModel):
    window_minutes: int = Field(ge=MIN_WINDOW_MINUTES, le=MAX_WINDOW_MINUTES)


# ── helpers ────────────────────────────────────────────────────────────────

def _check_test(test_id: str) -> None:
    """Refuse a contest pointed at a test that is not on this deployment.

    The database cannot check this -- `test_id` has a shape constraint and no
    foreign key, because the roster lives in git (see 0001). So the check lives
    here, at the one moment it can be acted on: an admin typing the id, who can
    fix it. A participant discovering it at Start cannot.
    """
    try:
        load_test(test_id)
    except FileNotFoundError:
        known = ", ".join(t["id"] for t in test_summaries()) or "none"
        raise HTTPException(status_code=400, detail=f"No test called '{test_id}'. Available: {known}.")


def _load_contest(user, contest_id: str) -> dict:
    result = run_query(
        user_db(user).table("contests").select(CONTEST_FIELDS).eq("id", contest_id),
        "load this contest",
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No such contest.")
    return result.data[0]


def _proctor_summary(user, contest_id: str) -> dict:
    """{uid: {"total": n, "by_kind": {kind: n}}} for one proctored contest.

    Read as the calling admin, through 0024's admin policy. Counted here
    rather than in a view for the reason get_contest merges in Python: one
    screen, usually a few hundred rows.
    shortcut: one unpaginated select, so PostgREST's max-rows can undercount a
    big contest full of noisy attempts; move to a grouped view if one does.
    """
    result = run_query(
        user_db(user).table("contest_proctor_events").select("user_id, kind").eq("contest_id", contest_id),
        "load the proctoring record",
    )
    summary: dict = {}
    for row in result.data or []:
        entry = summary.setdefault(row["user_id"], {"total": 0, "by_kind": {}})
        entry["total"] += 1
        entry["by_kind"][row["kind"]] = entry["by_kind"].get(row["kind"], 0) + 1
    return summary


def _clean_emails(raw: List[str]) -> tuple[list, list]:
    """(accepted, rejected) from whatever was pasted into the box.

    Lowercased, de-duplicated, order preserved so the admin sees their own list
    back. The shape test is the same one the column's CHECK applies; doing it
    here as well is what turns "constraint violation" into "line 12 is not an
    address".
    """
    seen = set()
    accepted, rejected = [], []
    for value in raw:
        email = str(value or "").strip().lower()
        if not email:
            continue
        if len(email) > 254 or not EMAIL_RE.match(email):
            rejected.append(value)
            continue
        if email in seen:
            continue
        seen.add(email)
        accepted.append(email)
    return accepted, rejected


# ── the roster of tests to build a contest from ────────────────────────────

@router.get("/assessment-tests")
def list_assessment_tests(request: Request):
    """Every test a contest can be pointed at, with its question count and types.

    Types matter to the admin, not just as trivia: a test with a `code` question
    is graded by actually running each participant's program, which is slower
    and needs the executor pool up. Saying so here is cheaper than having them
    find out during the contest.
    """
    require_admin(request)
    return {"tests": test_summaries()}


# ── contests ───────────────────────────────────────────────────────────────

@router.get("/contests")
def list_contests(request: Request):
    """Every contest, newest first, with its derived phase and its counts.

    `phase` is derived rather than read off `status` for the reason in
    services/contests.py: a contest whose window has passed is closed whether or
    not anyone pressed End, and a list that showed it as live would be lying
    about the one thing an operator opens this screen to check.
    """
    user = require_admin(request)

    result = run_query(
        user_db(user).table("contests").select(CONTEST_FIELDS).order("created_at", desc=True),
        "load the contests",
    )
    contests = result.data or []
    if not contests:
        return {"contests": []}

    ids = [c["id"] for c in contests]
    invites = run_query(
        user_db(user).table("contest_invites").select("contest_id").in_("contest_id", ids),
        "load the contest invites",
    )
    sessions = run_query(
        user_db(user).table("contest_sessions").select("contest_id, status").in_("contest_id", ids),
        "load the contest sessions",
    )

    invite_counts, started_counts, submitted_counts = {}, {}, {}
    for row in invites.data or []:
        invite_counts[row["contest_id"]] = invite_counts.get(row["contest_id"], 0) + 1
    for row in sessions.data or []:
        started_counts[row["contest_id"]] = started_counts.get(row["contest_id"], 0) + 1
        if row["status"] == "submitted":
            submitted_counts[row["contest_id"]] = submitted_counts.get(row["contest_id"], 0) + 1

    return {
        "contests": [
            {
                **contest,
                "phase": rules.contest_phase(contest),
                "invited": invite_counts.get(contest["id"], 0),
                "started": started_counts.get(contest["id"], 0),
                "submitted": submitted_counts.get(contest["id"], 0),
            }
            for contest in contests
        ]
    }


@router.post("/contests")
def create_contest(request: Request, req: ContestCreateRequest):
    """Create a contest, as a draft. It is invisible to participants until Start."""
    user = require_admin(request)
    _check_test(req.test_id)

    row = {
        "slug": req.slug.strip().lower(),
        "title": req.title.strip(),
        "description": (req.description or "").strip() or None,
        "test_id": req.test_id,
        "duration_minutes": req.duration_minutes,
        "question_count": req.question_count,
        "shuffle": req.shuffle,
        "pass_mark": req.pass_mark,
        "visibility": req.visibility,
        "proctored": req.proctored,
        "created_by": user.id,
    }
    if req.starts_at is not None:
        if req.window_minutes is None:
            raise HTTPException(status_code=400, detail="A scheduled contest needs a window length.")
        starts = req.starts_at if req.starts_at.tzinfo else req.starts_at.replace(tzinfo=timezone.utc)
        if starts <= rules.now_utc():
            raise HTTPException(status_code=400, detail="The start time must be in the future.")
        row.update({
            "status": "live",
            "started_at": rules.iso(starts),
            "ends_at": rules.iso(starts + timedelta(minutes=req.window_minutes)),
        })

    result = run_query(
        user_db(user).table("contests").insert(row),
        "create this contest",
    )
    return {"contest": require_rows(result, "create this contest")[0]}


@router.get("/contests/{contest_id}")
def get_contest(request: Request, contest_id: str):
    """One contest, its invite roster, and how everyone on it is doing.

    Rows are joined here rather than in the database because there are three
    strands and PostgREST cannot GROUP BY (the same reason 0008's reports are
    views). Thirty rows merged in Python is cheaper than a fifth view for one
    screen.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)

    invites = run_query(
        user_db(user)
        .table("contest_invites")
        .select("id, email, user_id, invited_at")
        .eq("contest_id", contest_id)
        .order("email"),
        "load the invite list",
    )
    sessions = run_query(
        user_db(user)
        .table("contest_sessions")
        .select("user_id, status, started_at, expires_at, submitted_at, score, total, passed, points")
        .eq("contest_id", contest_id),
        "load the attempts",
    )

    by_user = {s["user_id"]: s for s in sessions.data or []}
    ranked = {row["user_id"]: row for row in rules.rank_sessions(sessions.data or [])}
    proctor = _proctor_summary(user, contest_id) if contest.get("proctored") else {}

    # Names come from profiles, which an admin has a read policy on. A
    # participant who was invited but never signed in has no uid yet, so they
    # appear as the address the admin typed and nothing else.
    uids = [uid for uid in by_user if uid]
    names = {}
    if uids:
        profiles = run_query(
            user_db(user).table("profiles").select("id, full_name, email").in_("id", uids),
            "load the participants",
        )
        names = {p["id"]: p for p in profiles.data or []}

    # An invite's user_id is filled in best-effort when the participant enters
    # (see _claim_invite in routes/contests.py). If that write failed, fall
    # back to the address on the profile of whoever holds a session, so a
    # participant who is plainly on the list is not shown as "not started" with
    # their attempt listed as an orphan beneath.
    uid_by_email = {
        (p.get("email") or "").lower(): uid for uid, p in names.items() if p.get("email")
    }

    def entry(email, uid, invited_at):
        session = by_user.get(uid) if uid else None
        profile = names.get(uid) or {}
        rank_row = ranked.get(uid) or {}
        return {
            "email": email,
            "user_id": uid,
            "name": profile.get("full_name"),
            "invited_at": invited_at,
            # "timed out" is not a stored status: it is an attempt still marked
            # active whose clock has run out and whose owner never came back.
            # Release grades these; until then the operator should see them
            # for what they are rather than as somebody still answering.
            "status": (
                "not started" if not session
                else "timed out" if rules.is_abandoned(session, contest=contest)
                else session["status"]
            ),
            "started_at": session.get("started_at") if session else None,
            "submitted_at": session.get("submitted_at") if session else None,
            "score": session.get("score") if session else None,
            "total": session.get("total") if session else None,
            "passed": session.get("passed") if session else None,
            "points": session.get("points") if session else None,
            "rank": rank_row.get("rank"),
            "seconds_taken": rank_row.get("seconds_taken"),
            "proctor": proctor.get(uid) if uid else None,
        }

    # A public contest has no invite list: anyone signed in may enter (0011),
    # so the roster is whoever started. Building it from invites showed the
    # weekly contest as nobody invited and every attempt as an orphan.
    if contest.get("visibility") == "public":
        roster = sorted(
            (entry((names.get(uid) or {}).get("email"), uid, None) for uid in by_user if uid),
            key=lambda r: (r["rank"] is None, r["rank"] or 0, (r["email"] or "").lower()),
        )
        orphans = []
    else:
        roster = [
            entry(invite["email"], invite.get("user_id") or uid_by_email.get(invite["email"]), invite["invited_at"])
            for invite in invites.data or []
        ]
        # An attempt with no invite row behind it should be impossible -- the
        # policy requires an invite to start -- so if one appears it is surfaced
        # rather than silently dropped, as the lesson report surfaces orphans.
        invited_uids = {row["user_id"] for row in roster if row.get("user_id")}
        orphans = [uid for uid in by_user if uid not in invited_uids]

    return {
        "contest": {**contest, "phase": rules.contest_phase(contest)},
        "participants": roster,
        "orphan_sessions": orphans,
    }


@router.patch("/contests/{contest_id}")
def update_contest(request: Request, contest_id: str, req: ContestUpdateRequest):
    """Edit a contest's rules.

    Refused once it is live, and that is the fairness rule rather than a
    technicality: `duration_minutes` is read when a participant starts, so
    shortening it mid-contest would give whoever started first a longer paper
    than whoever started second. Title and description are the same refusal for
    a simpler reason -- everyone should be reading the same instructions.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)
    if contest["status"] != "draft":
        raise HTTPException(status_code=409, detail="A contest that has started cannot be edited.")

    patch = {k: v for k, v in req.model_dump(exclude_unset=True).items() if v is not None}
    if not patch:
        return {"contest": contest}
    if "test_id" in patch:
        _check_test(patch["test_id"])
    if "title" in patch:
        patch["title"] = patch["title"].strip()

    result = run_query(
        user_db(user).table("contests").update(patch).eq("id", contest_id),
        "update this contest",
    )
    return {"contest": require_rows(result, "update this contest")[0]}


@router.delete("/contests/{contest_id}")
def delete_contest(request: Request, contest_id: str):
    """Delete a contest, and with it every invite and attempt (ON DELETE CASCADE).

    Refused for anything that has run. Deleting a finished contest destroys the
    only record of what its participants did, and "I meant to delete the draft"
    is a mistake with no undo.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)
    if contest["status"] != "draft":
        raise HTTPException(
            status_code=409,
            detail="Only a draft contest can be deleted. A contest that has run is a record.",
        )
    run_query(user_db(user).table("contests").delete().eq("id", contest_id), "delete this contest")
    return {"status": "deleted"}


# ── invites ────────────────────────────────────────────────────────────────

@router.post("/contests/{contest_id}/invites")
def add_invites(request: Request, contest_id: str, req: InviteRequest):
    """Add addresses to the roster.

    Already-invited addresses are not an error: an admin pasting an updated list
    over the old one is doing the obvious thing, and a 409 would make them diff
    the two by hand. The insert ignores duplicates and the response reports what
    actually landed.

    An address with no account behind it is accepted. The invite is a claim on
    whoever signs in with that address, which is exactly how an admin invites
    somebody who has not joined yet.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)

    accepted, rejected = _clean_emails(req.emails)
    if not accepted:
        raise HTTPException(status_code=400, detail="No valid email addresses in that list.")

    existing = run_query(
        user_db(user).table("contest_invites").select("email").eq("contest_id", contest_id),
        "load the invite list",
    )
    already = {row["email"] for row in existing.data or []}
    fresh = [email for email in accepted if email not in already]

    if fresh:
        run_query(
            user_db(user).table("contest_invites").insert([
                {"contest_id": contest["id"], "email": email, "invited_by": user.id}
                for email in fresh
            ]),
            "add these invites",
        )

    return {
        "added": fresh,
        "already_invited": [e for e in accepted if e in already],
        "rejected": rejected,
        "total": len(already | set(accepted)),
    }


@router.delete("/contests/{contest_id}/invites")
def remove_invite(request: Request, contest_id: str, email: str):
    """Remove one address from the roster.

    The address is a query parameter, not a path segment: an email contains
    characters (`.`, `+`, sometimes `%`) that a path has to escape, and one
    proxy in the chain that normalises them differently would delete the wrong
    row or nothing at all.

    It does not remove an attempt that is already under way. Withdrawing an
    invite closes the door for next time; it is not a way to erase a result.
    """
    user = require_admin(request)
    _load_contest(user, contest_id)

    address = (email or "").strip().lower()
    if not address:
        raise HTTPException(status_code=400, detail="No address given.")

    run_query(
        user_db(user).table("contest_invites").delete()
        .eq("contest_id", contest_id).eq("email", address),
        "remove this invite",
    )
    return {"status": "removed", "email": address}


# ── the lifecycle ──────────────────────────────────────────────────────────

@router.post("/contests/{contest_id}/start")
def start_contest(request: Request, contest_id: str, req: StartRequest):
    """Open the door. `started_at` is now; `ends_at` is now plus the window.

    Refused with an empty roster. A contest nobody can enter is not a contest,
    and the mistake it catches -- pressing Start before pasting the list -- is
    the one an admin actually makes.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)
    if contest["status"] != "draft":
        raise HTTPException(status_code=409, detail="This contest has already been started.")

    if contest.get("visibility") != "public":
        invites = run_query(
            user_db(user).table("contest_invites").select("id").eq("contest_id", contest_id).limit(1),
            "check the invite list",
        )
        if not invites.data:
            raise HTTPException(status_code=409, detail="Invite somebody before starting this contest.")

    started = rules.now_utc()
    ends = started + timedelta(minutes=req.window_minutes)

    result = run_query(
        user_db(user).table("contests").update({
            "status": "live",
            "started_at": rules.iso(started),
            "ends_at": rules.iso(ends),
        }).eq("id", contest_id).eq("status", "draft"),
        "start this contest",
    )
    contest = require_rows(result, "start this contest")[0]
    return {"contest": {**contest, "phase": rules.contest_phase(contest)}}


@router.post("/contests/{contest_id}/end")
def end_contest(request: Request, contest_id: str):
    """Shut the door now, before the window was due to close.

    `ends_at` is moved to now as well as the status being set, because
    `session_expiry` caps a participant's clock at the window: leaving the old
    end time behind would close the contest to new entrants while letting
    whoever was already inside keep the time they had.

    Attempts in flight are left as they are. A participant mid-answer has until
    their own `expires_at`, which this has just pulled in -- their next write is
    refused by the clock, and their last autosave is what gets graded.
    """
    user = require_admin(request)
    contest = _load_contest(user, contest_id)
    if contest["status"] == "draft":
        raise HTTPException(status_code=409, detail="This contest has not started.")
    if contest["status"] == "ended":
        return {"contest": {**contest, "phase": rules.contest_phase(contest)}}

    now = rules.now_utc()
    started = rules.parse_time(contest.get("started_at"))
    # The window must stay ordered (contests_window_ordered). Ending a contest
    # in the same second it started is a mis-click, and the constraint is what
    # would otherwise turn it into a 502.
    ends = max(now, (started + timedelta(seconds=1)) if started else now)

    result = run_query(
        user_db(user).table("contests").update({
            "status": "ended",
            "ends_at": rules.iso(ends),
        }).eq("id", contest_id),
        "end this contest",
    )
    contest = require_rows(result, "end this contest")[0]
    return {"contest": {**contest, "phase": rules.contest_phase(contest)}}


@router.post("/contests/{contest_id}/release")
async def release_results(request: Request, contest_id: str):
    """Grade anyone who walked away, then publish the scores and the leaderboard.

    Only once the contest is closed. Releasing mid-contest would show a
    participant still answering what the questions were worth, and the
    leaderboard view reads `results_released_at` as its gate.

    ABANDONED ATTEMPTS ARE GRADED HERE. A participant who closed the tab and
    never returned has a session still marked `active`, with whatever autosave
    last reached the server and no score. Nothing else would ever grade it --
    there is no scheduler, on purpose (see the module docstring) -- so this is
    the last moment it can happen before the leaderboard is fixed. They are
    graded by exactly the path a live submit takes, `grade_session`, against the
    same key, so a walked-away attempt and a submitted one cannot be scored by
    two different rules.

    Async because grading a code answer awaits the executor pool; the database
    work is pushed into the threadpool by hand, the same arrangement as the
    participant submit route.
    """
    user = await run_in_threadpool(require_admin, request)
    contest = await run_in_threadpool(_load_contest, user, contest_id)
    if rules.contest_phase(contest) not in ("closed",):
        raise HTTPException(status_code=409, detail="Close the contest before releasing results.")
    if contest.get("results_released_at"):
        return {"contest": {**contest, "phase": rules.contest_phase(contest)}, "graded_abandoned": 0}

    sessions = await run_in_threadpool(
        lambda: run_query(
            user_db(user).table("contest_sessions").select("*")
            .eq("contest_id", contest_id).eq("status", "active"),
            "load the unfinished attempts",
        )
    )

    finalised = 0
    for session in sessions.data or []:
        if not rules.is_abandoned(session, contest=contest):
            continue
        graded = await grade_session(contest, session, session.get("answers") or {})
        try:
            await run_in_threadpool(close_out, session, graded)
            finalised += 1
        except HTTPException:
            # The participant's own late submit landed between the read and
            # this write, and the `.eq("status", "active")` guard let theirs
            # win. That is the right winner; nothing to do.
            logger.info("Session %s was closed by its owner during release", session.get("id"))

    result = await run_in_threadpool(
        lambda: run_query(
            user_db(user).table("contests")
            .update({"results_released_at": rules.iso(rules.now_utc())})
            .eq("id", contest_id),
            "release these results",
        )
    )
    contest = require_rows(result, "release these results")[0]

    board = await run_in_threadpool(lambda: run_query(
        user_db(user).table("contest_leaderboard")
        .select("user_id, score, total, points, started_at, submitted_at")
        .eq("contest_id", contest_id),
        "load the leaderboard",
    ))
    paid = await run_in_threadpool(award_contest_credits, contest, rules.rank_sessions(board.data or []))
    return {"contest": {**contest, "phase": rules.contest_phase(contest)}, "graded_abandoned": finalised, "credits_paid": paid}
