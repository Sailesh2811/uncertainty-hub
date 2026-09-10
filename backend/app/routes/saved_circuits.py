"""
Saved sandbox circuits, synced to the account.

These handlers are `def`, not `async def`, on purpose: the PostgREST client
blocks. See the note in progress.py.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import Any, Dict
from app.db import user_db
from app.auth import get_authenticated_user
from app.services.db_errors import require_rows, run_query

router = APIRouter()

# A circuit is small — a few hundred gates at the very outside — so this is
# generous. It exists to stop a malformed or hostile body reaching the database
# at all, not to constrain anything a user can build in the composer.
MAX_CIRCUIT_BYTES = 256 * 1024


class SaveCircuitRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    # The portable form from lib/quantum/persistence.js. Deliberately opaque
    # here: the shape is the frontend's contract, and mirroring it in pydantic
    # would mean two definitions to keep in step.
    circuit: Dict[str, Any]


def _reject_oversized(circuit: Dict[str, Any]) -> None:
    import json
    if len(json.dumps(circuit)) > MAX_CIRCUIT_BYTES:
        raise HTTPException(status_code=413, detail="That circuit is too large to save.")


@router.post("/circuits")
def save_circuit(request: Request, req: SaveCircuitRequest):
    """Create or overwrite a circuit by name for the authenticated user."""
    user = get_authenticated_user(request)
    _reject_oversized(req.circuit)

    # Saving under an existing name is an overwrite, which is what the menu
    # already implies — so this upserts on the (user_id, name) constraint
    # rather than making the client check-then-write and race itself.
    result = run_query(
        user_db(user).table("saved_circuits").upsert(
            {
                "user_id": user.id,
                "name": req.name.strip(),
                "circuit": req.circuit,
            },
            on_conflict="user_id,name",
        ),
        "save your circuit",
    )
    rows = require_rows(result, "save your circuit")
    return {"status": "ok", "id": rows[0]["id"]}


@router.get("/circuits")
def list_circuits(request: Request):
    """Every circuit the authenticated user has saved, newest first."""
    user = get_authenticated_user(request)
    result = run_query(
        user_db(user)
        .table("saved_circuits")
        .select("id, name, circuit, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", desc=True),
        "load your circuits",
    )
    return {"circuits": result.data}


@router.delete("/circuits/{circuit_id}")
def delete_circuit(request: Request, circuit_id: str):
    """Delete a circuit owned by the authenticated user."""
    user = get_authenticated_user(request)

    # The user_id filter is not authorization any more: app/db.py talks to
    # PostgREST as the caller, so RLS has already limited this to their rows.
    # It stays because it is how the query finds its index, and because a query
    # that says what it means is easier to review than one that relies on a
    # policy two files away.
    result = run_query(
        user_db(user)
        .table("saved_circuits")
        .delete()
        .eq("id", circuit_id)
        .eq("user_id", user.id),
        "delete your circuit",
    )

    # Postgres reports zero affected rows for both "no such circuit" and
    # "someone else's circuit" — under RLS the latter is simply not visible.
    # Collapsing them into one 404 is deliberate: a distinct 403 would confirm
    # the id exists to a caller probing for it.
    if not result.data:
        raise HTTPException(status_code=404, detail="Circuit not found")

    return {"status": "ok"}
