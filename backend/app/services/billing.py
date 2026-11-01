"""
Billing: what money buys, and the writes that record it.

Two products, both through Razorpay:
  credit packs   a one-off order; paid credits land in credit_ledger as
                 'purchase', through fulfil_credit_order() (0015).
  Pro            a Razorpay subscription; the row in `subscriptions` is
                 Razorpay's own copy, fetched by id, never the browser's word.

And one rule that spends what they buy: `meter()` counts a use of a metered
tool through use_tool() (0015), which is free for Pro, free within the daily
allowance, and a credit debit after that.

**Off until configured.** Without RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
nothing can be bought, so nothing is metered either: `meter()` returns None
and every tool behaves as it did before 0015. Turning the keys on is what
turns the meter on.

Prices in paise live here for packs. Pro's price lives on the Razorpay plan
(RAZORPAY_PLAN_MONTHLY / RAZORPAY_PLAN_YEARLY), because Razorpay charges what
the plan says; PRO_DISPLAY is only what the page prints, and the plans must be
created at those amounts.
"""

import logging
import os
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import HTTPException
from postgrest.exceptions import APIError

from app.db import service_db, user_db
from app.services import razorpay
from app.services.db_errors import run_query

logger = logging.getLogger(__name__)

# key -> (credits, price in paise). The key is stored on the order row.
# The keys keep their original names: they are stored on credit_orders rows
# and name a price point, not a credit count. Credits were raised 20% on
# 2026-10-21 at the same prices.
PACKS: Dict[str, tuple] = {
    "credits-100": (120, 9900),
    "credits-300": (360, 24900),
    "credits-1000": (1200, 69900),
}

# key -> (env var naming the Razorpay plan id, billing cycles before it ends).
# Razorpay needs a finite total_count; ten years is "until cancelled".
PLANS: Dict[str, tuple] = {
    "pro-monthly": ("RAZORPAY_PLAN_MONTHLY", 120),
    "pro-yearly": ("RAZORPAY_PLAN_YEARLY", 10),
}
PRO_DISPLAY = {"pro-monthly": 29900, "pro-yearly": 299900}
# The regular price the page strikes through beside the launch price above
# (2026-11-01). Display only, like PRO_DISPLAY: nothing is charged from it.
# When the launch price ends, PRO_DISPLAY and the Razorpay plans move up to
# these and this table goes.
PRO_LIST_DISPLAY = {"pro-monthly": 39900, "pro-yearly": 399900}

# Hardware runs a day without paying credits. Pro gets more but not unlimited:
# the IBM minutes are one account's, shared by the whole site.
HARDWARE_FREE_PER_DAY_PRO = 3

# Metered tools, by the key in tool_meters.
CODE_RUN = "code-run"
COURSEWORK_RUN = "coursework-run"  # a project or assessment run (0016)
TUTOR = "tutor"


def enabled() -> bool:
    return razorpay.enabled()


def plan_id(plan: str) -> str:
    env, _ = PLANS[plan]
    return os.environ.get(env, "")


def plans_available() -> list:
    return [p for p in PLANS if plan_id(p)]


def is_pro(user) -> bool:
    if not enabled():
        return False
    return bool(run_query(user_db(user).rpc("is_pro", {}), "check your plan").data)


def meter(user, tool: str) -> Optional[dict]:
    """Count one use of `tool` for `user`, or refuse it with a 402.

    Returns use_tool()'s verdict ({source: pro|free|credits, ...}), or None
    when billing is off. Blocking: call it from a threadpool in async routes.
    """
    if not enabled():
        return None
    try:
        return user_db(user).rpc("use_tool", {"tool_key": tool}).execute().data
    except APIError as exc:
        if exc.code == "P0001":
            # use_tool()'s own sentence: how many were free, the price, the balance.
            raise HTTPException(
                status_code=402,
                detail=f"{exc.message} Buy credits or go Pro on the Pricing page.",
            ) from exc
        return run_query(_Raise(exc), "count this use")


class _Raise:
    """Hand an already-raised APIError to run_query so it is logged and mapped
    exactly as every other database error is."""

    def __init__(self, exc):
        self.exc = exc

    def execute(self):
        raise self.exc


def _ts(unix: Any) -> Optional[str]:
    if not unix:
        return None
    return datetime.fromtimestamp(int(unix), tz=timezone.utc).isoformat()


def plan_for(plan_id_value: str) -> Optional[str]:
    return next((p for p in PLANS if plan_id(p) and plan_id(p) == plan_id_value), None)


def sync_subscription(sub: Dict[str, Any]) -> Optional[dict]:
    """Store Razorpay's copy of a subscription. Returns the row, or None if it
    is not one of ours (no row and no user in its notes).

    The owner comes from our own row first, written when the API created the
    subscription for a signed-in caller; notes are only the fallback, for a
    webhook that beats the create's insert. The plan likewise.
    """
    sid = sub.get("id")
    if not sid:
        return None
    db = service_db()
    existing = run_query(
        db.table("subscriptions").select("user_id, plan").eq("razorpay_subscription_id", sid),
        "load the subscription",
    ).data
    notes = sub.get("notes") or {}
    user_id = existing[0]["user_id"] if existing else notes.get("user_id")
    plan = existing[0]["plan"] if existing else (plan_for(sub.get("plan_id", "")) or notes.get("plan"))
    if not user_id or plan not in PLANS:
        logger.warning("Ignoring subscription %s: no owner or unknown plan", sid)
        return None
    row = {
        "razorpay_subscription_id": sid,
        "user_id": user_id,
        "plan": plan,
        "status": sub.get("status", "created"),
        "current_start": _ts(sub.get("current_start")),
        "current_end": _ts(sub.get("current_end")),
    }
    # cancel_at_cycle_end is left out on purpose: an upsert updates only the
    # columns it names, so the flag the cancel route set survives a sync.
    # Razorpay's entity does not report a scheduled cancel until it happens.
    run_query(db.table("subscriptions").upsert(row, on_conflict="razorpay_subscription_id"), "save the subscription")
    return row


def fulfil_order(order_id: str, payment_id: str, amount_paise: int) -> bool:
    """Mark a credit order paid and credit it, once. True if this call did it."""
    return bool(run_query(
        service_db().rpc("fulfil_credit_order", {
            "order_id": order_id, "payment_id": payment_id, "paid_paise": amount_paise,
        }),
        "add your credits",
    ).data)
