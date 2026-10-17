"""
/api/credits — balance, history, the perk catalogue, and spending.

GET  /credits         balance, what is owned, the catalogue with prices, last movements
POST /credits/unlock  spend on one perk

Spending goes through the database function unlock_perk() (0012), which owns
the price, the balance check, the debit and the perk's effect in one
transaction. The route checks first only to return a plain 400/409 instead of
a 502; the function is the guard that holds if the route is wrong. Plain `def`:
the PostgREST client blocks (see progress.py).
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.auth import get_authenticated_user
from app.db import user_db
from app.services.db_errors import run_query

router = APIRouter()


class UnlockRequest(BaseModel):
    perk: str = Field(..., min_length=1, max_length=80)


def _state(db, user_id):
    perks = run_query(db.table("credit_perks").select("key, cost").order("cost"), "load the perk catalogue").data
    ledger = run_query(
        db.table("credit_ledger").select("amount, reason, ref_id, created_at")
        .eq("user_id", user_id).order("created_at", desc=True).limit(50),
        "load your credit history",
    ).data
    # Owned perks get their own query: the history above is capped, and metered
    # runs push an old unlock out of it, after which the perk read as unowned.
    owned = {r["ref_id"] for r in run_query(
        db.table("credit_ledger").select("ref_id")
        .eq("user_id", user_id).eq("reason", "unlock"),
        "load your perks",
    ).data}
    balance = run_query(
        db.table("credit_balance").select("balance").eq("user_id", user_id), "load your balance"
    ).data
    return {
        "balance": balance[0]["balance"] if balance else 0,
        "perks": [{**p, "owned": p["key"] in owned} for p in perks],
        "ledger": ledger,
    }


@router.get("/credits")
def get_credits(request: Request):
    user = get_authenticated_user(request)
    return _state(user_db(user), user.id)


@router.post("/credits/unlock")
def unlock(request: Request, req: UnlockRequest):
    user = get_authenticated_user(request)
    db = user_db(user)
    state = _state(db, user.id)
    perk = next((p for p in state["perks"] if p["key"] == req.perk), None)
    if perk is None:
        raise HTTPException(status_code=404, detail="No such perk.")
    if perk["owned"]:
        raise HTTPException(status_code=409, detail="You already have this.")
    if state["balance"] < perk["cost"]:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough credits: you have {state['balance']} and this costs {perk['cost']}.",
        )
    result = run_query(db.rpc("unlock_perk", {"perk": req.perk}), "unlock this perk")
    return {"status": "ok", "balance": result.data, "perk": req.perk}
