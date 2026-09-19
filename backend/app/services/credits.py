"""
Credits: what a contest placing pays, and the one write that pays it.

The payout rule is a pure function of a ranked leaderboard so the test can pin
it. `award_contest_credits` is the write: service_role, because credit_ledger
has no insert policy for anyone (0012), with the contest slug as ref_id so the
unique key makes a second call a no-op. It runs whenever a contest's results
come out: for a public contest the first leaderboard read after the window
closes, for an invite contest the admin's Release.
"""

import logging

from app.db import service_db
from app.services.db_errors import run_query

logger = logging.getLogger(__name__)

# Placing pays; finishing with at least half right pays a little. Points, not
# score, decide the rank (0011), so speed is already inside these numbers.
PAYOUT_BY_RANK = {1: 100, 2: 60, 3: 60}
PAYOUT_TOP_TEN = 30
PAYOUT_FINISHER = 10
FINISHER_MIN_FRACTION = 0.5


def payout_for(row: dict) -> int:
    """Credits one ranked leaderboard row earns. Zero for an ungraded attempt."""
    score, total = row.get("score"), row.get("total")
    if score is None or not total:
        return 0
    rank = row.get("rank") or 0
    if rank in PAYOUT_BY_RANK:
        return PAYOUT_BY_RANK[rank]
    if 4 <= rank <= 10:
        return PAYOUT_TOP_TEN
    return PAYOUT_FINISHER if score / total >= FINISHER_MIN_FRACTION else 0


def award_contest_credits(contest: dict, ranked: list) -> int:
    """Write every payout for this contest not already in the ledger.

    Returns how many rows were offered. Duplicates are dropped by the unique
    key, so calling this on every leaderboard read is correct, just a small
    write. ponytail: a credits_paid_at flag on the contest would save it if
    leaderboard reads ever matter.
    """
    rows = [
        {"user_id": r["user_id"], "amount": amount, "reason": "contest_payout", "ref_id": contest["slug"]}
        for r in ranked
        if (amount := payout_for(r)) > 0
    ]
    if not rows:
        return 0
    try:
        run_query(
            service_db().table("credit_ledger").upsert(
                rows, on_conflict="user_id,reason,ref_id", ignore_duplicates=True
            ),
            "record contest credits",
        )
    except Exception:  # noqa: BLE001 - a payout must never fail the leaderboard read
        logger.warning("Could not record credits for contest %s", contest.get("slug"), exc_info=True)
    return len(rows)
