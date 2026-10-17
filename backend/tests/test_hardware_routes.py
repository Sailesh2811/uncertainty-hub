"""The hardware routes: every refusal before IBM is touched, and the one happy path."""

from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from conftest import resolve
from app.routes import hardware as routes
from app.routes.hardware import RunRequest, jobs, run, status
from app.services import hardware as hw

UID = "11111111-1111-1111-1111-111111111111"
OWNER = SimpleNamespace(id=UID, email="o@example.com")
REQ = SimpleNamespace(headers={"authorization": "Bearer t"})
BELL = 'OPENQASM 2.0;\ninclude "qelib1.inc";\nqreg q[2];\ncreg c[2];\nh q[0];\ncx q[0],q[1];\nmeasure q[0] -> c[0];\nmeasure q[1] -> c[1];\n'
DEVICES = {"devices": [{"name": "ibm_brisbane"}]}


class Q:
    """A chainable fake query. `rows` is what execute() returns; writes are logged."""

    def __init__(self, name, rows, log, count=None):
        self.name, self.rows, self.log, self.count = name, rows, log, count

    def __getattr__(self, _):
        return lambda *a, **k: self

    def insert(self, payload):
        self.log.append((self.name, "insert", payload)); return self

    def update(self, payload):
        self.log.append((self.name, "update", payload)); return self

    def execute(self):
        return SimpleNamespace(data=self.rows, count=self.count)


def dbs(*, mine=(), month=0, balance=0, price=40, rpc_error=None, log=None):
    log = log if log is not None else []
    tables = {
        "hardware_jobs": lambda: Q("hardware_jobs", list(mine), log, count=month),
        "credit_balance": lambda: Q("credit_balance", [{"balance": balance}], log),
        "credit_perks": lambda: Q("credit_perks", [{"cost": price}], log),
    }

    def rpc(name, args):
        log.append(("rpc", name, args))
        if rpc_error:
            raise HTTPException(status_code=502, detail=rpc_error)
        return Q("rpc", balance - price, log)

    client = SimpleNamespace(table=lambda n: tables[n](), rpc=rpc)
    return (
        patch("app.routes.hardware.user_db", return_value=client),
        patch("app.routes.hardware.service_db", return_value=client),
        log,
    )


def job(status_, created=None, ibm="ibm-1"):
    # Today, so "today's free run is used" holds whatever day the suite runs.
    created = created or datetime.now(timezone.utc).isoformat()
    return {"id": "j", "status": status_, "created_at": created, "qasm": BELL, "ibm_job_id": ibm, "device": "ibm_brisbane"}


@pytest.fixture(autouse=True)
def enabled(monkeypatch):
    monkeypatch.setenv("IBM_QUANTUM_TOKEN", "t")
    monkeypatch.setenv("IBM_SERVICE_CRN", "crn")
    monkeypatch.setattr(routes, "list_devices", lambda: DEVICES)
    monkeypatch.setattr(routes, "get_authenticated_user", lambda _r: OWNER)
    monkeypatch.setattr(routes, "get_optional_user", lambda _r: OWNER)


def submit_ok(*_a, **_k):
    return "ibm-job-42"


def test_status_says_disabled_without_keys(monkeypatch):
    monkeypatch.delenv("IBM_QUANTUM_TOKEN")
    assert status(None) == {"enabled": False}


def test_status_reports_the_allowance():
    u, s, _ = dbs(month=20)
    with u, s:
        out = status(None)
    assert out["enabled"] and out["monthly_left"] == hw.MONTHLY_CAP - 20 and out["extra_cost"] == 40
    assert out["free_per_day"] == hw.FREE_PER_DAY


def test_status_reports_the_pro_allowance_to_a_pro_reader():
    u, s, _ = dbs()
    with u, s, patch.object(routes.billing, "is_pro", return_value=True):
        out = status(None)
    assert out["free_per_day"] == routes.billing.HARDWARE_FREE_PER_DAY_PRO


def test_status_for_a_signed_out_caller_is_the_basic_allowance(monkeypatch):
    monkeypatch.setattr(routes, "get_optional_user", lambda _r: None)
    u, s, _ = dbs()
    with u, s, patch.object(routes.billing, "is_pro", side_effect=AssertionError("no user, no plan check")):
        assert status(None)["free_per_day"] == hw.FREE_PER_DAY


def _refused(req, code, **kw):
    u, s, log = dbs(**kw)
    with u, s, patch.object(hw, "submit", side_effect=AssertionError("IBM must not be touched")):
        with pytest.raises(HTTPException) as e:
            resolve(run(REQ, req))
    assert e.value.status_code == code, e.value.detail
    return log


def test_run_refuses_before_ibm_is_touched(monkeypatch):
    good = RunRequest(device="ibm_brisbane", qasm=BELL)
    _refused(RunRequest(device="ibm_nowhere", qasm=BELL), 400)
    _refused(RunRequest(device="ibm_brisbane", qasm="OPENQASM 2.0; qreg q[9];"), 400)
    _refused(good, 429, month=hw.MONTHLY_CAP)
    _refused(good, 409, mine=[job("queued")])
    log = _refused(good, 400, mine=[job("done")], balance=10)  # free run used, too poor
    assert not any(e[0] == "rpc" for e in log)
    monkeypatch.delenv("IBM_QUANTUM_TOKEN")
    _refused(good, 503)


def test_free_run_is_recorded_without_a_charge():
    u, s, log = dbs(mine=[], month=3)
    with u, s, patch.object(hw, "submit", submit_ok):
        out = resolve(run(REQ, RunRequest(device="ibm_brisbane", qasm=BELL, predicted={"00": 0.5, "11": 0.5})))
    inserts = [e for e in log if e[1] == "insert"]
    assert len(inserts) == 1 and inserts[0][2]["ibm_job_id"] == "ibm-job-42" and inserts[0][2]["credits_spent"] == 0
    assert inserts[0][2]["user_id"] == UID and inserts[0][2]["status"] == "queued"
    assert not any(e[0] == "rpc" for e in log)
    assert out["job"]["status"] == "queued" and "qasm" not in out["job"] and "ibm_job_id" not in out["job"]


def test_second_run_today_is_charged_by_job_id():
    u, s, log = dbs(mine=[job("done")], balance=100)
    with u, s, patch.object(hw, "submit", submit_ok):
        out = resolve(run(REQ, RunRequest(device="ibm_brisbane", qasm=BELL)))
    rpc = next(e for e in log if e[0] == "rpc")
    assert rpc[1] == "unlock_perk" and rpc[2]["perk"] == "hardware-run" and rpc[2]["ref"] == out["job"]["id"]
    assert out["job"]["credits_spent"] == 40


def test_failed_charge_cancels_the_ibm_job():
    u, s, log = dbs(mine=[job("done")], balance=100, rpc_error="ledger down")
    cancelled = []
    with u, s, patch.object(hw, "submit", submit_ok), patch.object(routes, "_cancel", lambda ibm: cancelled.append(ibm)):
        with pytest.raises(HTTPException) as e:
            resolve(run(REQ, RunRequest(device="ibm_brisbane", qasm=BELL)))
    assert e.value.status_code == 400 and cancelled == ["ibm-job-42"]
    assert not any(e[1] == "insert" for e in log)


def test_ibm_refusing_the_job_is_a_502_and_nothing_is_written():
    u, s, log = dbs()
    with u, s, patch.object(hw, "submit", side_effect=RuntimeError("boom")):
        with pytest.raises(HTTPException) as e:
            resolve(run(REQ, RunRequest(device="ibm_brisbane", qasm=BELL)))
    assert e.value.status_code == 502 and not any(e[1] == "insert" for e in log)


def test_listing_refreshes_open_jobs_and_writes_the_result():
    u, s, log = dbs(mine=[job("queued"), job("done", ibm="ibm-0")])
    with u, s, patch.object(hw, "refresh", lambda ibm, n: ("done", {"00": 500, "11": 524}, None)):
        out = resolve(jobs(REQ))
    updates = [e for e in log if e[1] == "update"]
    assert len(updates) == 1 and updates[0][2]["status"] == "done" and updates[0][2]["counts"] == {"00": 500, "11": 524}
    assert out["jobs"][0]["status"] == "done" and "qasm" not in out["jobs"][0]


def test_listing_survives_ibm_being_down():
    u, s, log = dbs(mine=[job("queued")])
    with u, s, patch.object(hw, "refresh", side_effect=RuntimeError("offline")):
        out = resolve(jobs(REQ))
    assert out["jobs"][0]["status"] == "queued" and not any(e[1] == "update" for e in log)
