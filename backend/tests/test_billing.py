"""Billing: the three Razorpay signatures, what the meter refuses, and that
neither checkout path nor the webhook credits anything the server did not price."""

import asyncio
import hashlib
import hmac
import json
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from postgrest.exceptions import APIError

from app.routes import billing as routes
from app.routes.billing import (
    OrderRequest, OrderVerify, SubscriptionVerify, catalogue, create_order, handle_event,
    verify_order, verify_subscription, webhook,
)
from app.services import billing, razorpay

UID = "11111111-1111-1111-1111-111111111111"
OWNER = SimpleNamespace(id=UID, email="o@example.com", token="t")
REQ = SimpleNamespace(headers={"authorization": "Bearer t"})


def sign(message: str, secret: str) -> str:
    return hmac.new(secret.encode(), message.encode(), hashlib.sha256).hexdigest()


@pytest.fixture(autouse=True)
def keys(monkeypatch):
    monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_test_x")
    monkeypatch.setenv("RAZORPAY_KEY_SECRET", "sekret")
    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", "hooksecret")
    monkeypatch.setenv("RAZORPAY_PLAN_MONTHLY", "plan_M")
    monkeypatch.setattr(routes, "get_authenticated_user", lambda _r: OWNER)


class Q:
    def __init__(self, name, rows, log):
        self.name, self.rows, self.log = name, rows, log

    def __getattr__(self, _):
        return lambda *a, **k: self

    def insert(self, payload):
        self.log.append((self.name, "insert", payload)); return self

    def upsert(self, payload, **_k):
        self.log.append((self.name, "upsert", payload)); return self

    def update(self, payload):
        self.log.append((self.name, "update", payload)); return self

    def execute(self):
        return SimpleNamespace(data=self.rows)


def fake_db(tables=None, rpc_result=True, log=None):
    log = log if log is not None else []
    tables = tables or {}

    def rpc(name, args):
        log.append(("rpc", name, args)); return Q("rpc", rpc_result, log)

    return SimpleNamespace(table=lambda n: Q(n, tables.get(n, []), log), rpc=rpc), log


# ── signatures ─────────────────────────────────────────────────────────────

def test_order_signature_is_order_then_payment_keyed_by_the_api_secret():
    good = sign("order_1|pay_1", "sekret")
    assert razorpay.order_signature_ok("order_1", "pay_1", good)
    assert not razorpay.order_signature_ok("order_2", "pay_1", good)
    assert not razorpay.order_signature_ok("order_1", "pay_1", sign("order_1|pay_1", "hooksecret"))


def test_subscription_signature_is_payment_then_subscription():
    good = sign("pay_1|sub_1", "sekret")
    assert razorpay.subscription_signature_ok("pay_1", "sub_1", good)
    assert not razorpay.subscription_signature_ok("sub_1", "pay_1", good)


def test_webhook_signature_needs_the_webhook_secret(monkeypatch):
    body = b'{"event":"x"}'
    assert razorpay.webhook_signature_ok(body, sign(body.decode(), "hooksecret"))
    assert not razorpay.webhook_signature_ok(body, sign(body.decode(), "sekret"))
    assert not razorpay.webhook_signature_ok(body, None)
    monkeypatch.delenv("RAZORPAY_WEBHOOK_SECRET")
    assert not razorpay.webhook_signature_ok(body, sign(body.decode(), ""))


# ── the meter ──────────────────────────────────────────────────────────────

def test_meter_is_off_without_keys(monkeypatch):
    monkeypatch.delenv("RAZORPAY_KEY_SECRET")
    with patch("app.services.billing.user_db", side_effect=AssertionError("no database when off")):
        assert billing.meter(OWNER, billing.CODE_RUN) is None
        assert billing.is_pro(OWNER) is False


def test_meter_turns_an_empty_wallet_into_a_402_with_the_functions_sentence():
    def rpc(*_a, **_k):
        raise APIError({"code": "P0001", "message": "Your 20 free uses today are used up. One more costs 1 credits and you have 0."})
    db = SimpleNamespace(rpc=rpc)
    with patch("app.services.billing.user_db", return_value=db):
        with pytest.raises(HTTPException) as e:
            billing.meter(OWNER, billing.CODE_RUN)
    assert e.value.status_code == 402
    assert "20 free uses" in e.value.detail and "Pricing" in e.value.detail


def test_meter_hides_any_other_database_error():
    def rpc(*_a, **_k):
        raise APIError({"code": "42P01", "message": "relation public.tool_usage does not exist"})
    with patch("app.services.billing.user_db", return_value=SimpleNamespace(rpc=rpc)):
        with pytest.raises(HTTPException) as e:
            billing.meter(OWNER, billing.TUTOR)
    assert e.value.status_code == 502 and "tool_usage" not in e.value.detail


# ── credit packs ───────────────────────────────────────────────────────────

def test_catalogue_without_keys_offers_nothing_to_buy(monkeypatch):
    monkeypatch.delenv("RAZORPAY_KEY_ID")
    out = catalogue()
    assert out["enabled"] is False and out["key_id"] is None and out["meters"] == []


def test_order_price_comes_from_the_server_not_the_request():
    db, log = fake_db()
    with patch.object(routes, "service_db", return_value=db), \
            patch.object(razorpay, "create_order", return_value={"id": "order_9"}) as made:
        out = create_order(REQ, OrderRequest(pack="credits-300"))
    assert made.call_args[0][0] == 24900
    assert out["order_id"] == "order_9" and out["credits"] == 360
    assert log == [("credit_orders", "insert", {
        "user_id": UID, "razorpay_order_id": "order_9", "pack": "credits-300", "credits": 360, "amount_paise": 24900,
    })]


def test_unknown_pack_is_404_before_razorpay():
    with patch.object(razorpay, "create_order", side_effect=AssertionError("not called")):
        with pytest.raises(HTTPException) as e:
            create_order(REQ, OrderRequest(pack="credits-9999"))
    assert e.value.status_code == 404


def _verify(order_rows, payment, sig=None):
    db, log = fake_db({"credit_orders": order_rows})
    req = OrderVerify(razorpay_order_id="order_1", razorpay_payment_id="pay_1",
                      razorpay_signature=sig or sign("order_1|pay_1", "sekret"))
    with patch.object(routes, "user_db", return_value=db), \
            patch("app.services.billing.service_db", return_value=db), \
            patch.object(razorpay, "fetch_payment", return_value=payment), \
            patch.object(razorpay, "capture_payment", return_value={**payment, "status": "captured"}) as cap:
        out = verify_order(REQ, req)
    return out, log, cap


ORDER = [{"amount_paise": 9900, "credits": 100, "status": "created"}]


def test_verified_captured_payment_credits_the_order_once():
    out, log, cap = _verify(ORDER, {"order_id": "order_1", "amount": 9900, "status": "captured"})
    assert out == {"status": "paid", "credits": 100}
    assert ("rpc", "fulfil_credit_order", {"order_id": "order_1", "payment_id": "pay_1", "paid_paise": 9900}) in log
    cap.assert_not_called()


def test_an_authorised_payment_is_captured_before_crediting():
    _out, log, cap = _verify(ORDER, {"order_id": "order_1", "amount": 9900, "status": "authorized"})
    cap.assert_called_once_with("pay_1", 9900)
    assert any(e[:2] == ("rpc", "fulfil_credit_order") for e in log)


def test_bad_signature_wrong_amount_and_someone_elses_order_credit_nothing():
    with pytest.raises(HTTPException) as e:
        _verify(ORDER, {}, sig="nope")
    assert e.value.status_code == 400
    with pytest.raises(HTTPException) as e:
        _verify(ORDER, {"order_id": "order_1", "amount": 100, "status": "captured"})
    assert e.value.status_code == 400
    with pytest.raises(HTTPException) as e:
        _verify([], {"order_id": "order_1", "amount": 9900, "status": "captured"})  # RLS hides it
    assert e.value.status_code == 404


def test_an_already_paid_order_is_not_settled_again():
    out, log, _ = _verify([{**ORDER[0], "status": "paid"}], {})
    assert out["status"] == "paid" and not any(e[0] == "rpc" for e in log)


# ── webhook ────────────────────────────────────────────────────────────────

class Req:
    def __init__(self, body: bytes, sig: str):
        self._body, self.headers = body, {"x-razorpay-signature": sig}

    async def body(self):
        return self._body


def test_webhook_refuses_a_bad_signature():
    body = json.dumps({"event": "payment.captured"}).encode()
    with pytest.raises(HTTPException) as e:
        asyncio.run(webhook(Req(body, "forged")))
    assert e.value.status_code == 400


def _event(kind, **payload):
    return {"event": kind, "payload": payload}


def test_webhook_payment_credits_by_our_amount_and_ignores_a_mismatch():
    pay = {"entity": {"id": "pay_1", "order_id": "order_1", "amount": 9900, "status": "captured"}}
    db, log = fake_db({"credit_orders": ORDER})
    with patch.object(routes, "service_db", return_value=db), patch("app.services.billing.service_db", return_value=db):
        handle_event(_event("payment.captured", payment=pay))
        handle_event(_event("payment.captured", payment={"entity": {**pay["entity"], "amount": 1}}))
    fulfils = [e for e in log if e[:2] == ("rpc", "fulfil_credit_order")]
    assert fulfils == [("rpc", "fulfil_credit_order", {"order_id": "order_1", "payment_id": "pay_1", "paid_paise": 9900})]


def test_webhook_subscription_is_refetched_and_owned_by_our_row_not_its_notes():
    db, log = fake_db({"subscriptions": [{"user_id": UID, "plan": "pro-monthly"}]})
    live = {"id": "sub_1", "status": "active", "current_start": 1760000000, "current_end": 1762600000,
            "plan_id": "plan_M", "notes": {"user_id": "someone-else"}}
    with patch("app.services.billing.service_db", return_value=db), \
            patch.object(razorpay, "fetch_subscription", return_value=live) as fetched:
        handle_event(_event("subscription.charged", subscription={"entity": {"id": "sub_1", "status": "halted"}}))
    fetched.assert_called_once_with("sub_1")
    (_, _, row), = [e for e in log if e[1] == "upsert"]
    assert row["user_id"] == UID and row["status"] == "active" and row["plan"] == "pro-monthly"
    assert "cancel_at_cycle_end" not in row


def test_subscription_verify_checks_the_signature_first():
    req = SubscriptionVerify(razorpay_subscription_id="sub_1", razorpay_payment_id="pay_1", razorpay_signature="x")
    with pytest.raises(HTTPException) as e:
        verify_subscription(REQ, req)
    assert e.value.status_code == 400


# ── which code runs are metered ────────────────────────────────────────────

@pytest.mark.parametrize("surface,tool", [
    ("compiler", billing.CODE_RUN),
    ("notebook", billing.CODE_RUN),
    ("project", billing.COURSEWORK_RUN),
    ("assessment", billing.COURSEWORK_RUN),
    ("lesson", billing.COURSEWORK_RUN),
    ("anything-else", billing.CODE_RUN),  # an unknown surface is never free
])
def test_execute_meters_every_run(surface, tool):
    from app.routes import execute
    calls = []

    class Pool:
        async def execute(self, *_a, **_k):
            return {"stdout": "1\n", "stderr": "", "success": True, "images": []}

    with patch.object(execute, "get_authenticated_user", return_value=OWNER), \
            patch.object(execute, "get_pool", return_value=Pool()), \
            patch.object(billing, "meter", side_effect=lambda u, t: calls.append(t)):
        out = asyncio.run(execute.execute_code(REQ, execute.CodeRequest(code="print(1)", surface=surface)))
    assert out.success
    assert calls == [tool]


def test_a_refused_charge_frees_the_concurrency_slot():
    from app.routes import execute

    def broke(*_a):
        raise HTTPException(status_code=402, detail="no credits")

    with patch.object(execute, "get_authenticated_user", return_value=OWNER), patch.object(billing, "meter", side_effect=broke):
        for _ in range(execute.EXECUTE_MAX_CONCURRENT + 1):
            with pytest.raises(HTTPException) as e:
                asyncio.run(execute.execute_code(REQ, execute.CodeRequest(code="print(1)")))
            assert e.value.status_code == 402
