"""
What the course certificate requires, and whether a user has it.

Three requirements, each derived from rows the server wrote or verified:

  lessons   every quiz-track lesson completed (lesson_progress, written only by
            /quiz/submit on a passing score)
  mastery   at least MASTERY_BAR of the user's review items at a streak of
            MASTERED_STREAK or more (review_items, graded by /review/answer),
            which by the interval ladder means answered right on at least two
            separate days
  practice  every challenge in REQUIRED_CHALLENGES passed at least once
            (challenge_attempts; graded client-side, the weakest of the three,
            and called practice rather than proof for that reason)

Nothing is stored. Eligibility is recomputed from the rows each time, the
issue date is the day the last requirement was met, and the serial is a
hash of (user, issue date) so it is stable for that user and meaningless to
anyone else. Verification by serial is deferred; it needs a public read
policy that does not exist yet.
"""

import hashlib
from datetime import datetime

from app.services.lesson_content import _lesson_paths
from app.services.lesson_index import EXPLORE_LEVEL

MASTERY_BAR = 0.8
MASTERED_STREAK = 2

# Mirrors the roster in frontend/src/lib/assessment/challenges.js
# (CHALLENGE_KINDS); certificate.test.js holds the two in step.
REQUIRED_CHALLENGES = (
    "bell",
    "entangled-correlation",
    "build-a-qpu-stack",
    "design-a-transmon-qubit",
)


def required_lessons():
    """Every lesson that completes by knowledge check, in course order."""
    return [lid for lid, (level, _p) in _lesson_paths().items() if level != EXPLORE_LEVEL]


def _day(iso):
    return datetime.fromisoformat(iso).date().isoformat()


def build_report(user_id, completed, review, attempts, lessons=None):
    """`completed`: lesson_progress rows (lesson_id, completed_at).
    `review`: review_items rows (streak, updated_at).
    `attempts`: challenge_attempts rows (challenge_id, passed, submitted_at)."""
    lessons = lessons if lessons is not None else required_lessons()

    done = {r["lesson_id"]: r["completed_at"] for r in completed if r["lesson_id"] in lessons}
    mastered = [r for r in review if r["streak"] >= MASTERED_STREAK]
    fraction = len(mastered) / len(review) if review else 0.0
    passed = {}
    for a in attempts:
        if a["passed"] and a["challenge_id"] in REQUIRED_CHALLENGES:
            passed[a["challenge_id"]] = min(a["submitted_at"], passed.get(a["challenge_id"], a["submitted_at"]))

    lessons_ok = len(done) == len(lessons)
    mastery_ok = bool(review) and fraction >= MASTERY_BAR
    practice_ok = len(passed) == len(REQUIRED_CHALLENGES)
    eligible = lessons_ok and mastery_ok and practice_ok

    issued_on = serial = None
    if eligible:
        # The day the last requirement fell into place.
        moments = list(done.values()) + list(passed.values()) + [r["updated_at"] for r in mastered]
        issued_on = max(_day(m) for m in moments)
        serial = hashlib.sha256(f"{user_id}:{issued_on}".encode()).hexdigest()[:12].upper()

    return {
        "eligible": eligible,
        "issued_on": issued_on,
        "serial": serial,
        "lessons": {"done": len(done), "total": len(lessons), "ok": lessons_ok,
                    "missing": [l for l in lessons if l not in done]},
        "mastery": {"mastered": len(mastered), "total": len(review), "fraction": round(fraction, 3),
                    "bar": MASTERY_BAR, "ok": mastery_ok},
        "practice": {"passed": sorted(passed), "total": len(REQUIRED_CHALLENGES), "ok": practice_ok,
                     "missing": [c for c in REQUIRED_CHALLENGES if c not in passed]},
    }
