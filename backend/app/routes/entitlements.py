"""
/api/entitlements — what the caller may open, and buying one piece with credits.

GET  /entitlements         plan, unlocks, note allowance, prices, free lists
POST /entitlements/unlock  spend credits on one course, project, lab or note slot

A course unlock lasts `access_days` (0019) and buying it again extends it, so
only a for-good unlock is refused as "already yours".

Spending goes through unlock_content() (0017), which owns the price, the
balance check, the debit and the unlock row in one transaction. The route
checks the item is on the roster first (the database has no roster) and
returns a plain 400/404/409 before the function would refuse with a 502.
Plain `def`: the PostgREST client blocks (see progress.py).
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import user_db
from app.services import entitlements as ent_service
from app.services.db_errors import run_query

router = APIRouter()


class UnlockRequest(BaseModel):
    kind: str = Field(..., min_length=1, max_length=20)
    item: str = Field(default="", max_length=100)


def _state(user):
    ent = ent_service.load(user)
    db = user_db(user)
    price_rows = run_query(
        db.table("content_prices").select("kind, cost, access_days"), "load the prices"
    ).data if ent_service.paywall_active() else []
    prices = {r["kind"]: r["cost"] for r in price_rows}
    access_days = {r["kind"]: r["access_days"] for r in price_rows if r.get("access_days")}
    balance = run_query(
        db.table("credit_balance").select("balance").eq("user_id", user.id), "load your balance"
    ).data
    notes_used = 0
    allowance = None
    if ent_service.paywall_active():
        allowance = run_query(db.rpc("note_allowance", {}), "load your note allowance").data
        notes_used = len(run_query(
            db.table("notebook_notes").select("id").eq("user_id", user.id).is_("deleted_at", "null"),
            "count your notes",
        ).data)
    return {
        "paywall": ent_service.paywall_active(),
        "pro": ent.pro,
        "all_access": ent.everything,
        "balance": balance[0]["balance"] if balance else 0,
        "prices": prices,
        "access_days": access_days,
        "free": {
            "lessons": list(ent_service.FREE_LESSONS),
            "projects": list(ent_service.FREE_PROJECTS),
        },
        "unlocks": {k: sorted(v) for k, v in ent.unlocks.items()},
        "expires": ent.expires,
        "notes": {"allowance": allowance, "used": notes_used, "slots": ent.note_slots},
    }


@router.get("/entitlements")
def get_entitlements(request: Request):
    return _state(get_authenticated_user(request))


@router.post("/entitlements/unlock")
def unlock(request: Request, req: UnlockRequest):
    user = get_authenticated_user(request)
    if not ent_service.paywall_active():
        raise HTTPException(status_code=409, detail="Everything is already open on this server.")
    if not ent_service.valid_item(req.kind, req.item):
        raise HTTPException(status_code=404, detail="There is nothing to unlock by that name.")

    state = _state(user)
    held = req.item in state["unlocks"].get(req.kind, [])
    timed = req.item in state["expires"].get(req.kind, {})
    if req.kind != "note-slot" and held and not timed:
        raise HTTPException(status_code=409, detail="You already have this.")
    price = state["prices"].get(req.kind)
    if price is None:
        raise HTTPException(status_code=404, detail="There is nothing to unlock by that name.")
    if state["balance"] < price:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough credits: you have {state['balance']} and this costs {price}.",
        )

    result = run_query(
        user_db(user).rpc("unlock_content", {
            "unlock_kind": req.kind,
            "unlock_item": req.item if req.kind != "note-slot" else None,
        }),
        "unlock this",
    ).data
    return {"status": "ok", **(result or {})}
