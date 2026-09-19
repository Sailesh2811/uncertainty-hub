"""
Contest rules, as pure functions over a contest row and the clock.

Everything here is decidable from a row and a timestamp, so it is testable
without a database and without a request. The routes do the I/O; this module
answers "is this contest open", "which questions does this person get", "what
is this attempt worth". `backend/tests/test_contest_rules.py` is the whole
specification of the timing, and it is short because the rules are.

TWO CLOCKS
----------
A contest has a window -- [started_at, ends_at], opened when an admin presses
Start. A participant has a duration -- `duration_minutes`, counted from their
own Start. `session_expiry` is the earlier of the two, and that is the rule
that makes the window mean something: a participant who enters five minutes
before the window shuts gets five minutes, not the full paper.

WHY THE SERVER OWNS THE CLOCK
-----------------------------
The countdown in the browser is a rendering of `expires_at`, not the thing
being enforced. A participant can pause their JavaScript, change their system
clock, or keep the tab open overnight. Every route that accepts an answer
re-reads `now()` against the stored `expires_at`, so a late submission is
refused by the server whatever the browser believed.
"""

import random
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple

# How long past `expires_at` a submission is still accepted. Network latency
# and a one-second render tick mean a participant who pressed Submit on the
# last second arrives after it; refusing them would turn a rendering detail
# into a lost paper. Short enough that it buys nobody an extra question.
SUBMIT_GRACE_SECONDS = 10


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def parse_time(value: Any) -> Optional[datetime]:
    """A PostgREST timestamptz string as an aware datetime, or None.

    PostgREST renders `+00:00` as a literal `Z` on some versions and as an
    offset on others, and fromisoformat only learned `Z` in 3.11. Normalising
    here means no caller has to know which server it is talking to.
    """
    if value is None:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value).strip()
    if not text:
        return None
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def iso(value: Optional[datetime]) -> Optional[str]:
    return value.astimezone(timezone.utc).isoformat() if value else None


# ── the contest's own state ────────────────────────────────────────────────

def contest_phase(contest: dict, at: Optional[datetime] = None) -> str:
    """One of draft | open | closed, from the row and the clock.

    Distinct from `contests.status`, which is what an admin last set. A contest
    an admin started an hour ago with a one-hour window is `status = 'live'` and
    phase `closed`: the door shut on its own, and nothing had to run to close
    it. That is the point of deriving it -- a scheduled job that failed to fire
    would otherwise leave a contest open forever.
    """
    at = at or now_utc()
    if contest.get("status") == "draft":
        return "draft"
    if contest.get("status") == "ended":
        return "closed"
    started = parse_time(contest.get("started_at"))
    ends = parse_time(contest.get("ends_at"))
    if not started or not ends:
        return "draft"
    if at < started:
        return "scheduled"
    if at >= ends:
        return "closed"
    return "open"


def session_expiry(contest: dict, started_at: datetime) -> datetime:
    """When this participant's clock runs out: their duration, capped by the window."""
    own = started_at + timedelta(minutes=int(contest["duration_minutes"]))
    window_end = parse_time(contest.get("ends_at"))
    return min(own, window_end) if window_end else own


def seconds_remaining(expires_at: Optional[datetime], at: Optional[datetime] = None) -> int:
    if not expires_at:
        return 0
    return max(0, int((expires_at - (at or now_utc())).total_seconds()))


def effective_expiry(session: dict, contest: Optional[dict] = None) -> Optional[datetime]:
    """When this attempt actually stops taking answers.

    The session's own `expires_at` was fixed when it started, capped by the
    window as it stood *then*. An admin who presses End afterwards moves the
    contest's `ends_at` to now, and that has to reach attempts already under
    way -- otherwise End would shut the door on new entrants while everyone
    inside kept their full paper. So the window is re-read here, every time,
    rather than trusted from the moment the session was created.
    """
    expires = parse_time(session.get("expires_at")) if session else None
    window_end = parse_time(contest.get("ends_at")) if contest else None
    if expires and window_end:
        return min(expires, window_end)
    return expires or window_end


def session_is_live(session: dict, at: Optional[datetime] = None, contest: Optional[dict] = None) -> bool:
    """True while this attempt may still take answers."""
    if not session or session.get("status") != "active":
        return False
    expires = effective_expiry(session, contest)
    return bool(expires and (at or now_utc()) < expires)


def submission_allowed(session: dict, at: Optional[datetime] = None, contest: Optional[dict] = None) -> bool:
    """As `session_is_live`, plus the grace window. See SUBMIT_GRACE_SECONDS."""
    if not session or session.get("status") != "active":
        return False
    expires = effective_expiry(session, contest)
    if not expires:
        return False
    return (at or now_utc()) < expires + timedelta(seconds=SUBMIT_GRACE_SECONDS)


def is_abandoned(session: dict, at: Optional[datetime] = None, contest: Optional[dict] = None) -> bool:
    """Still marked active, but past every deadline including the grace window.

    The participant closed the tab and never came back, so nothing ever
    submitted. These are graded on their last autosave when results are
    released: the work exists, and leaving it off the leaderboard would rank
    somebody who answered nine questions below somebody who answered none.
    """
    return bool(session) and session.get("status") == "active" and not submission_allowed(session, at, contest)


# ── which questions this participant gets ──────────────────────────────────

def pick_questions(contest: dict, questions: Sequence[dict], user_id: str) -> List[str]:
    """The question ids for one participant, in the order they will see them.

    Seeded by (contest id, user id) rather than by the process RNG, so the same
    participant re-deriving their paper gets the same paper. The ids are stored
    on the session regardless -- this determinism is what makes a dispute
    answerable ("show me what they were given") rather than what the grade
    depends on.

    Shuffling is per participant on purpose. A shared shuffle is not a shuffle:
    it is one alternative order that everyone in the room can still read off
    each other's screens.
    """
    ids = [q["id"] for q in questions if q.get("id")]
    if contest.get("shuffle"):
        rng = random.Random(f"{contest.get('id')}:{user_id}")
        rng.shuffle(ids)
    wanted = contest.get("question_count")
    if wanted and 0 < int(wanted) < len(ids):
        ids = ids[: int(wanted)]
    return ids


# ── what the attempt was worth ─────────────────────────────────────────────

def roll_up(detail: Dict[str, dict], total: int, pass_mark: float) -> Tuple[int, int, bool]:
    """(score, total, passed) from the per-question verdicts.

    `total` is the number of questions the participant was *given*, not the
    number they answered. An unanswered question is a wrong answer, which is
    the only reading under which two participants with different numbers of
    answers are comparable.
    """
    score = sum(1 for v in detail.values() if v.get("correct"))
    passed = total > 0 and (score / total) >= float(pass_mark)
    return score, total, passed


# Points. 100 per correct answer, plus a speed bonus of up to SPEED_BONUS per
# *genuine* correct answer that falls linearly to zero over the participant's
# own allowed time. A correct code answer the approach check judged hard-coded
# earns HARDCODED_POINTS and no bonus: the output was right, the work was not.
# Wrong and unanswered earn nothing; there is no negative marking, because a
# single submission has no "wrong tries" to penalise.
CORRECT_POINTS = 100
HARDCODED_POINTS = 50
SPEED_BONUS = 50


def points_for(detail: Dict[str, dict], seconds_taken: float, seconds_allowed: float) -> int:
    """The attempt's points from its per-question verdicts and its clock."""
    correct = [v for v in detail.values() if v.get("correct")]
    genuine = [v for v in correct if v.get("approach") != "hardcoded"]
    base = len(genuine) * CORRECT_POINTS + (len(correct) - len(genuine)) * HARDCODED_POINTS
    if seconds_allowed <= 0:
        return base
    fraction_left = max(0.0, min(1.0, 1.0 - seconds_taken / seconds_allowed))
    return base + round(SPEED_BONUS * len(genuine) * fraction_left)


def rank_sessions(sessions: List[dict]) -> List[dict]:
    """Leaderboard order: points desc, then score desc, then time taken asc.

    Points carry the speed bonus, so a faster full-marks attempt already ranks
    above a slower one; score and time remain as tie-breaks and for contests
    graded before points existed (their `points` is null and sorts as zero).

    Time taken breaks ties because two participants on full marks are not tied:
    one of them finished faster, and a contest that called them equal would be
    deciding a ranking by row order. Ungraded attempts sort to the bottom rather
    than being dropped -- an operator needs to see who started and did not
    finish.

    Equal scores *and* equal times share a rank. The next rank then skips, the
    way a competition placing does: two firsts are followed by a third.
    """
    def key(row):
        score = row.get("score")
        started = parse_time(row.get("started_at"))
        submitted = parse_time(row.get("submitted_at"))
        taken = (submitted - started).total_seconds() if started and submitted else float("inf")
        return (0 if score is not None else 1, -(row.get("points") or 0), -(score or 0), taken)

    ordered = sorted(sessions, key=key)

    out = []
    previous_key = None
    previous_rank = 0
    for position, row in enumerate(ordered, start=1):
        this_key = key(row)
        rank = previous_rank if this_key == previous_key else position
        started = parse_time(row.get("started_at"))
        submitted = parse_time(row.get("submitted_at"))
        out.append({
            **row,
            "rank": rank,
            "seconds_taken": int((submitted - started).total_seconds()) if started and submitted else None,
        })
        previous_key, previous_rank = this_key, rank
    return out
