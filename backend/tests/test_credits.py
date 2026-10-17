"""Credits: who a placing pays, and that spending is refused before it reaches the database."""

from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from conftest import resolve
from app.routes.credits import UnlockRequest, unlock
from app.services.credits import payout_for

OWNER = SimpleNamespace(id="11111111-1111-1111-1111-111111111111", email="o@example.com")
REQ = SimpleNamespace(headers={"authorization": "Bearer t"})


def row(rank, score=3, total=3):
    return {"rank": rank, "score": score, "total": total}


def test_payout_ladder():
    assert [payout_for(row(r)) for r in (1, 2, 3, 4, 10, 11)] == [100, 60, 60, 30, 30, 10]


def test_finisher_needs_half_right_and_ungraded_pays_nothing():
    assert payout_for(row(20, 1, 3)) == 0
    assert payout_for(row(20, 2, 4)) == 10
    assert payout_for({"rank": 1, "score": None, "total": 3}) == 0


class Q:
    def __init__(self, rows, log): self.rows, self.log = rows, log
    def __getattr__(self, _): return lambda *a, **k: self
    def execute(self): return SimpleNamespace(data=self.rows)


def _db(balance, ledger, perks, log):
    tables = {"credit_perks": perks, "credit_ledger": ledger, "credit_balance": [{"balance": balance}]}
    def rpc(name, args): log.append((name, args)); return Q(balance - 150, log)
    return SimpleNamespace(table=lambda n: Q(tables[n], log), rpc=rpc)


PERKS = [{"key": "badge-contender", "cost": 100}, {"key": "daily-ten", "cost": 150}]


@patch("app.routes.credits.get_authenticated_user", return_value=OWNER)
def test_unlock_calls_the_function_only_when_affordable_and_new(_a):
    log = []
    with patch("app.routes.credits.user_db", return_value=_db(200, [], PERKS, log)):
        out = resolve(unlock(REQ, UnlockRequest(perk="daily-ten")))
    assert out["balance"] == 50 and log[-1] == ("unlock_perk", {"perk": "daily-ten"})


@patch("app.routes.credits.get_authenticated_user", return_value=OWNER)
def test_unlock_refuses_poor_owned_and_unknown_before_the_database(_a):
    log = []
    owned = [{"amount": -150, "reason": "unlock", "ref_id": "daily-ten", "created_at": "x"}]
    for perk, balance, ledger, status in (("daily-ten", 100, [], 400), ("daily-ten", 500, owned, 409), ("nope", 500, [], 404)):
        with patch("app.routes.credits.user_db", return_value=_db(balance, ledger, PERKS, log)):
            with pytest.raises(HTTPException) as e:
                resolve(unlock(REQ, UnlockRequest(perk=perk)))
            assert e.value.status_code == status
    assert not any(k == "unlock_perk" for k, _ in log)


class Ledger:
    """credit_ledger that honours the two filters the route uses: a capped
    history and an uncapped `reason = 'unlock'` lookup."""
    def __init__(self, rows): self.rows, self.reason, self.cap = rows, None, None
    def __getattr__(self, _): return lambda *a, **k: self
    def eq(self, col, val):
        if col == "reason": self.reason = val
        return self
    def limit(self, n): self.cap = n; return self
    def execute(self):
        rows = [r for r in self.rows if self.reason is None or r["reason"] == self.reason]
        return SimpleNamespace(data=rows[: self.cap] if self.cap else rows)


@patch("app.routes.credits.get_authenticated_user", return_value=OWNER)
def test_a_perk_stays_owned_after_fifty_newer_movements(_a):
    from app.routes.credits import get_credits
    rows = [{"amount": -1, "reason": "tool_use", "ref_id": f"code-run-{i}", "created_at": "x"} for i in range(60)]
    rows.append({"amount": -150, "reason": "unlock", "ref_id": "daily-ten", "created_at": "old"})
    tables = {"credit_perks": lambda: Q(PERKS, []), "credit_ledger": lambda: Ledger(rows),
              "credit_balance": lambda: Q([{"balance": 10}], [])}
    with patch("app.routes.credits.user_db", return_value=SimpleNamespace(table=lambda n: tables[n]())):
        out = get_credits(REQ)
    assert len(out["ledger"]) == 50
    assert {p["key"]: p["owned"] for p in out["perks"]} == {"badge-contender": False, "daily-ten": True}
