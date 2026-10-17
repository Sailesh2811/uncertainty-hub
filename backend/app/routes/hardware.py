"""
/api/hardware — send a circuit to a real IBM quantum computer.

GET  /hardware/status   enabled, the free allowance, the credit price, runs left this month
GET  /hardware/jobs     the caller's jobs, newest first; queued ones are refreshed from IBM first
POST /hardware/jobs     submit one circuit (OpenQASM 2 from the sandbox) to one device

Who pays: the first run each UTC day is free; every further run is charged
through unlock_perk('hardware-run', <job id>) as the caller, so the ledger
holds the spend and the unique key stops a job being charged twice. The
site-wide monthly cap is checked before IBM is touched.

Writes go through service_db(): hardware_jobs has no write policy because a
row spends a budget the whole site shares and carries IBM's job id. Every
filter names the verified uid. The SDK calls block, so they run in the
threadpool.
"""

import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.auth import get_authenticated_user, get_optional_user
from app.db import service_db, user_db
from app.routes.devices import list_devices
from app.services import billing
from app.services import hardware as hw
from app.services.db_errors import run_query

logger = logging.getLogger(__name__)
router = APIRouter()

COLUMNS = "id, device, shots, predicted, status, counts, error, credits_spent, created_at, finished_at"
OPEN = ("queued", "running")


class RunRequest(BaseModel):
    device: str = Field(..., min_length=1, max_length=80)
    qasm: str = Field(..., min_length=1, max_length=20000)
    predicted: Optional[Dict[str, float]] = None


def _month_used() -> int:
    start = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    rows = run_query(
        service_db().table("hardware_jobs").select("id", count="exact").gte("created_at", start).limit(1),
        "count this month's runs",
    )
    return rows.count or 0


def _price() -> int:
    rows = run_query(service_db().table("credit_perks").select("cost").eq("key", hw.EXTRA_RUN_PERK), "load the run price").data
    return rows[0]["cost"] if rows else 0


def _free_per_day(user) -> int:
    # Pro gets a few more free runs a day; still a handful, since the IBM
    # minutes are one account's, shared by the whole site.
    return billing.HARDWARE_FREE_PER_DAY_PRO if user and billing.is_pro(user) else hw.FREE_PER_DAY


@router.get("/hardware/status")
def status(request: Request):
    if not hw.enabled():
        return {"enabled": False}
    # The allowance is the caller's: a Pro reader was told 1 a day and warned
    # of a charge the run route would not make.
    return {
        "enabled": True,
        "free_per_day": _free_per_day(get_optional_user(request)),
        "extra_cost": _price(),
        "monthly_left": max(0, hw.MONTHLY_CAP - _month_used()),
        "max_qubits": hw.MAX_QUBITS,
        "shots": hw.SHOTS,
    }


def _mine(user):
    return run_query(
        user_db(user).table("hardware_jobs").select(COLUMNS + ", qasm, ibm_job_id").eq("user_id", user.id)
        .order("created_at", desc=True).limit(30),
        "load your hardware runs",
    ).data


def _public(row: dict) -> dict:
    return {k: row.get(k) for k in COLUMNS.split(", ")}


def _refresh_open(rows):
    """Ask IBM about every job still open, and write what changed."""
    for row in rows:
        if row["status"] not in OPEN or not row.get("ibm_job_id"):
            continue
        try:
            from qiskit import QuantumCircuit
            n = QuantumCircuit.from_qasm_str(row["qasm"]).num_qubits
            state, counts, error = hw.refresh(row["ibm_job_id"], n)
        except Exception:  # noqa: BLE001 - IBM being unreachable leaves the row as it was
            logger.warning("Could not refresh hardware job %s", row["id"], exc_info=True)
            continue
        if state == row["status"]:
            continue
        patch: Dict[str, Any] = {"status": state}
        if state in ("done", "failed"):
            patch.update({"finished_at": datetime.now(timezone.utc).isoformat(), "counts": counts, "error": error})
        run_query(service_db().table("hardware_jobs").update(patch).eq("id", row["id"]), "update a hardware run")
        row.update(patch)


@router.get("/hardware/jobs")
async def jobs(request: Request):
    user = await run_in_threadpool(get_authenticated_user, request)
    rows = await run_in_threadpool(_mine, user)
    if hw.enabled():
        await run_in_threadpool(_refresh_open, [r for r in rows if r["status"] in OPEN])
    return {"jobs": [_public(r) for r in rows]}


@router.post("/hardware/jobs")
async def run(request: Request, req: RunRequest):
    if not hw.enabled():
        raise HTTPException(status_code=503, detail="Real hardware runs are not configured on this server.")
    user = await run_in_threadpool(get_authenticated_user, request)

    names = {d["name"] for d in (await run_in_threadpool(list_devices)).get("devices", [])}
    if req.device not in names:
        raise HTTPException(status_code=400, detail="Pick one of the devices shown in Hardware Weather.")
    try:
        qasm, _num_qubits, _depth = await run_in_threadpool(hw.check_qasm, req.qasm)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if await run_in_threadpool(_month_used) >= hw.MONTHLY_CAP:
        raise HTTPException(status_code=429, detail="The site has used its real hardware time for this month. It resets on the 1st.")

    mine = await run_in_threadpool(_mine, user)
    if any(r["status"] in OPEN for r in mine):
        raise HTTPException(status_code=409, detail="You already have a run waiting in the queue. Let it finish first.")
    free = await run_in_threadpool(_free_per_day, user)
    charge = hw.runs_today(mine) >= free
    price = await run_in_threadpool(_price) if charge else 0
    if charge:
        bal = await run_in_threadpool(lambda: run_query(
            user_db(user).table("credit_balance").select("balance").eq("user_id", user.id), "load your balance").data)
        have = bal[0]["balance"] if bal else 0
        if have < price:
            raise HTTPException(status_code=400, detail=f"Your free run today is used. Another costs {price} credits and you have {have}.")

    job_id = str(uuid.uuid4())
    try:
        ibm_id = await run_in_threadpool(hw.submit, qasm, req.device, hw.SHOTS)
    except Exception:  # noqa: BLE001 - the SDK's message names IBM internals
        logger.warning("IBM submit failed", exc_info=True)
        raise HTTPException(status_code=502, detail="IBM did not accept the job just now. Try again in a minute.")

    if charge:
        try:
            await run_in_threadpool(lambda: run_query(
                user_db(user).rpc("unlock_perk", {"perk": hw.EXTRA_RUN_PERK, "ref": job_id}), "charge this run"))
        except HTTPException:
            await run_in_threadpool(_cancel, ibm_id)
            raise HTTPException(status_code=400, detail="The credits could not be taken, so the run was cancelled.")

    now = datetime.now(timezone.utc).isoformat()
    row = {
        "id": job_id, "user_id": user.id, "device": req.device, "qasm": qasm, "shots": hw.SHOTS,
        "predicted": req.predicted, "ibm_job_id": ibm_id, "status": "queued", "credits_spent": price,
        "created_at": now,
    }
    await run_in_threadpool(lambda: run_query(service_db().table("hardware_jobs").insert(row), "record this run"))
    return {"job": _public(row)}


def _cancel(ibm_id: str) -> None:
    try:
        hw._service().job(ibm_id).cancel()
    except Exception:  # noqa: BLE001
        logger.warning("Could not cancel IBM job %s after a failed charge", ibm_id, exc_info=True)
