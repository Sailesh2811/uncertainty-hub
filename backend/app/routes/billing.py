"""
/api/billing: buy credits, subscribe to Pro, and Razorpay's webhook.

GET  /billing                      public: whether payments are on, packs, plans, meters
GET  /billing/me                   the caller's plan, balance and today's usage
POST /billing/orders               start a credit pack checkout (Razorpay order)
POST /billing/orders/verify        finish one: check the signature, credit the pack
POST /billing/subscriptions        start a Pro checkout (Razorpay subscription)
POST /billing/subscriptions/verify finish one: check the signature, store Razorpay's copy
POST /billing/subscriptions/cancel cancel at the end of the paid period
POST /billing/webhook              Razorpay's server-to-server events

The browser's checkout handler and the webhook both finish a purchase, and
either may arrive first or alone (a tab closed mid-payment sends only the
webhook). Both paths end in the same idempotent write, so the second is a
no-op. Neither trusts the browser for an amount or a plan: amounts come from
our order row, subscription state from Razorpay's API.

Plain `def`: PostgREST and the Razorpay client block (see progress.py), except
the webhook, which must read the raw body before parsing it.
"""

import json
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.auth import get_authenticated_user
from app.db import anon_db, service_db, user_db
from app.services import billing, entitlements, razorpay
from app.services.db_errors import run_query
from app.routes.hardware import _price as hardware_price
from app.services.hardware import FREE_PER_DAY as HARDWARE_FREE_PER_DAY
from app.services.hardware import enabled as hardware_enabled

logger = logging.getLogger(__name__)
router = APIRouter()

ID = Field(..., min_length=1, max_length=80)


class OrderRequest(BaseModel):
    pack: str = ID


class OrderVerify(BaseModel):
    razorpay_order_id: str = ID
    razorpay_payment_id: str = ID
    razorpay_signature: str = Field(..., min_length=1, max_length=200)


class SubscriptionRequest(BaseModel):
    plan: str = ID


class SubscriptionVerify(BaseModel):
    razorpay_subscription_id: str = ID
    razorpay_payment_id: str = ID
    razorpay_signature: str = Field(..., min_length=1, max_length=200)


def _require_enabled():
    if not billing.enabled():
        raise HTTPException(status_code=503, detail="Payments are not set up on this server yet.")


def _upstream(action: str):
    return HTTPException(status_code=502, detail=f"Razorpay could not {action} just now. Please try again.")


@router.get("/billing")
def catalogue():
    meters, unlocks = [], []
    if billing.enabled():
        meters = run_query(
            anon_db().table("tool_meters").select("tool, free_per_day, free_per_day_pro, cost"), "load the tool prices"
        ).data
        unlocks = run_query(anon_db().table("content_prices").select("kind, cost, access_days"), "load the unlock prices").data
    return {
        "enabled": billing.enabled(),
        "key_id": razorpay.key_id() if billing.enabled() else None,
        "packs": [{"key": k, "credits": c, "amount_paise": a} for k, (c, a) in billing.PACKS.items()],
        "plans": [
            {"key": p, "amount_paise": billing.PRO_DISPLAY[p], "list_paise": billing.PRO_LIST_DISPLAY.get(p)}
            for p in billing.plans_available()
        ],
        "meters": meters,
        # What credits unlock one at a time, and what is free (0017).
        "unlocks": unlocks,
        "free": {
            # The head of Course 1, counted apart from the Mathematical Toolkit
            # (Course 0), which is free whole and named separately on the page.
            "lessons": sum(1 for l in entitlements.FREE_LESSONS if entitlements.COURSE_OF.get(l) != "toolkit"),
            "toolkit": True,
            "projects": len(entitlements.FREE_PROJECTS),
            "notes": 5,
            "notes_pro": 10,
        },
        "hardware": {
            # Off without IBM keys; the page then leaves hardware out entirely.
            "enabled": hardware_enabled(),
            "free_per_day": HARDWARE_FREE_PER_DAY,
            "free_per_day_pro": billing.HARDWARE_FREE_PER_DAY_PRO,
            "cost": hardware_price() if billing.enabled() else None,
        },
    }


@router.get("/billing/me")
def me(request: Request):
    user = get_authenticated_user(request)
    db = user_db(user)
    subs = run_query(
        db.table("subscriptions").select("plan, status, current_end, cancel_at_cycle_end")
        .eq("user_id", user.id).order("current_end", desc=True, nullsfirst=False).limit(1),
        "load your plan",
    ).data
    balance = run_query(db.table("credit_balance").select("balance").eq("user_id", user.id), "load your balance").data
    today = datetime.now(timezone.utc).date().isoformat()
    usage = run_query(
        db.table("tool_usage").select("tool, used").eq("user_id", user.id).eq("day", today), "load today's usage"
    ).data
    return {
        "pro": billing.is_pro(user),
        "subscription": subs[0] if subs else None,
        "balance": balance[0]["balance"] if balance else 0,
        "usage": {r["tool"]: r["used"] for r in usage},
    }


# ── credit packs ───────────────────────────────────────────────────────────

@router.post("/billing/orders")
def create_order(request: Request, req: OrderRequest):
    _require_enabled()
    user = get_authenticated_user(request)
    if req.pack not in billing.PACKS:
        raise HTTPException(status_code=404, detail="No such credit pack.")
    credits, amount = billing.PACKS[req.pack]
    try:
        order = razorpay.create_order(amount, receipt=f"{req.pack}-{user.id[:8]}", notes={"user_id": user.id, "pack": req.pack})
    except razorpay.RazorpayError:
        logger.warning("Razorpay order failed", exc_info=True)
        raise _upstream("start the payment")
    run_query(service_db().table("credit_orders").insert({
        "user_id": user.id, "razorpay_order_id": order["id"], "pack": req.pack,
        "credits": credits, "amount_paise": amount,
    }), "start the payment")
    return {"order_id": order["id"], "amount_paise": amount, "currency": "INR", "key_id": razorpay.key_id(), "credits": credits}


@router.post("/billing/orders/verify")
def verify_order(request: Request, req: OrderVerify):
    _require_enabled()
    user = get_authenticated_user(request)
    if not razorpay.order_signature_ok(req.razorpay_order_id, req.razorpay_payment_id, req.razorpay_signature):
        raise HTTPException(status_code=400, detail="The payment could not be verified.")
    # Read through RLS: an order id that is not the caller's is simply absent.
    rows = run_query(
        user_db(user).table("credit_orders").select("amount_paise, credits, status")
        .eq("razorpay_order_id", req.razorpay_order_id),
        "load the order",
    ).data
    if not rows:
        raise HTTPException(status_code=404, detail="No such order.")
    order = rows[0]
    if order["status"] != "paid":
        _settle_payment(req.razorpay_payment_id, req.razorpay_order_id, order["amount_paise"])
    return {"status": "paid", "credits": order["credits"]}


def _settle_payment(payment_id: str, order_id: str, amount: int) -> None:
    """Make sure the money is captured, then credit the order.

    A valid signature proves the payment was authorised, not captured. With
    auto-capture on (the dashboard default) it already is; if not, capture it
    here, because an authorised payment left alone is refunded by Razorpay and
    the credits would outlive the money.
    """
    try:
        payment = razorpay.fetch_payment(payment_id)
        if payment.get("order_id") != order_id or int(payment.get("amount", 0)) != amount:
            raise HTTPException(status_code=400, detail="The payment does not match the order.")
        if payment.get("status") == "authorized":
            payment = razorpay.capture_payment(payment_id, amount)
    except razorpay.RazorpayError:
        logger.warning("Razorpay payment check failed for %s", order_id, exc_info=True)
        raise _upstream("confirm the payment")
    if payment.get("status") != "captured":
        raise HTTPException(status_code=402, detail="The payment has not gone through. Nothing was charged for credits.")
    billing.fulfil_order(order_id, payment_id, amount)


# ── Pro ────────────────────────────────────────────────────────────────────

@router.post("/billing/subscriptions")
def create_subscription(request: Request, req: SubscriptionRequest):
    _require_enabled()
    user = get_authenticated_user(request)
    if req.plan not in billing.plans_available():
        raise HTTPException(status_code=404, detail="No such plan.")
    if billing.is_pro(user):
        raise HTTPException(status_code=409, detail="You already have Pro.")
    _, total = billing.PLANS[req.plan]
    try:
        sub = razorpay.create_subscription(billing.plan_id(req.plan), total, notes={"user_id": user.id, "plan": req.plan})
    except razorpay.RazorpayError:
        logger.warning("Razorpay subscription failed", exc_info=True)
        raise _upstream("start the subscription")
    run_query(service_db().table("subscriptions").insert({
        "razorpay_subscription_id": sub["id"], "user_id": user.id, "plan": req.plan, "status": sub.get("status", "created"),
    }), "start the subscription")
    return {"subscription_id": sub["id"], "key_id": razorpay.key_id()}


@router.post("/billing/subscriptions/verify")
def verify_subscription(request: Request, req: SubscriptionVerify):
    _require_enabled()
    user = get_authenticated_user(request)
    if not razorpay.subscription_signature_ok(req.razorpay_payment_id, req.razorpay_subscription_id, req.razorpay_signature):
        raise HTTPException(status_code=400, detail="The payment could not be verified.")
    mine = run_query(
        user_db(user).table("subscriptions").select("razorpay_subscription_id")
        .eq("razorpay_subscription_id", req.razorpay_subscription_id),
        "load the subscription",
    ).data
    if not mine:
        raise HTTPException(status_code=404, detail="No such subscription.")
    try:
        sub = razorpay.fetch_subscription(req.razorpay_subscription_id)
    except razorpay.RazorpayError:
        logger.warning("Razorpay subscription fetch failed", exc_info=True)
        raise _upstream("confirm the subscription")
    row = billing.sync_subscription(sub)
    return {"status": row["status"] if row else sub.get("status"), "pro": billing.is_pro(user)}


@router.post("/billing/subscriptions/cancel")
def cancel_subscription(request: Request):
    _require_enabled()
    user = get_authenticated_user(request)
    rows = run_query(
        user_db(user).table("subscriptions").select("razorpay_subscription_id, status")
        .eq("user_id", user.id).in_("status", ["active", "authenticated", "pending"]),
        "load your subscription",
    ).data
    if not rows:
        raise HTTPException(status_code=404, detail="You have no subscription to cancel.")
    sid = rows[0]["razorpay_subscription_id"]
    try:
        sub = razorpay.cancel_subscription(sid)
    except razorpay.RazorpayError:
        logger.warning("Razorpay cancel failed for %s", sid, exc_info=True)
        raise _upstream("cancel the subscription")
    run_query(
        service_db().table("subscriptions").update({"cancel_at_cycle_end": True})
        .eq("razorpay_subscription_id", sid).eq("user_id", user.id),
        "cancel the subscription",
    )
    billing.sync_subscription(sub)
    return {"status": "cancelling"}


# ── webhook ────────────────────────────────────────────────────────────────

ORDER_EVENTS = {"payment.captured", "order.paid"}


@router.post("/billing/webhook")
async def webhook(request: Request):
    """Razorpay's events. Unauthenticated by design: the HMAC is the identity.

    Answers 200 to anything it does not handle, since Razorpay retries a
    non-2xx and disables a webhook that keeps failing.
    """
    body = await request.body()
    if not razorpay.webhook_signature_ok(body, request.headers.get("x-razorpay-signature")):
        raise HTTPException(status_code=400, detail="Bad signature.")
    try:
        event = json.loads(body)
    except ValueError:
        raise HTTPException(status_code=400, detail="Bad body.")
    await run_in_threadpool(handle_event, event)
    return {"ok": True}


def handle_event(event: dict) -> None:
    kind = event.get("event", "")
    payload = event.get("payload") or {}
    if kind in ORDER_EVENTS:
        payment = (payload.get("payment") or {}).get("entity") or {}
        order_id, payment_id = payment.get("order_id"), payment.get("id")
        if not order_id or payment.get("status") != "captured":
            return
        rows = run_query(
            service_db().table("credit_orders").select("amount_paise, status").eq("razorpay_order_id", order_id),
            "load the order",
        ).data
        if not rows or rows[0]["status"] == "paid":
            return  # a subscription's payment, or already credited
        if int(payment.get("amount", 0)) != rows[0]["amount_paise"]:
            logger.error("Webhook amount mismatch on order %s", order_id)
            return
        billing.fulfil_order(order_id, payment_id, rows[0]["amount_paise"])
    elif kind.startswith("subscription."):
        sid = ((payload.get("subscription") or {}).get("entity") or {}).get("id")
        if not sid:
            return
        # Fetch rather than trust the payload: webhooks can arrive out of
        # order, and the API's answer is the current state.
        try:
            billing.sync_subscription(razorpay.fetch_subscription(sid))
        except razorpay.RazorpayError:
            logger.warning("Webhook could not fetch subscription %s", sid, exc_info=True)
            raise HTTPException(status_code=502, detail="Retry.")
