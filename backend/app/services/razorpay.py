"""
Razorpay: the few REST calls billing needs, and the three signature checks.

Plain httpx rather than the `razorpay` SDK: five endpoints and one HMAC do not
need a dependency that pulls in `requests` beside the httpx we already ship.

Every signature is HMAC-SHA256, hex, compared in constant time:
  order checkout          order_id | payment_id         keyed by the key secret
  subscription checkout   payment_id | subscription_id  keyed by the key secret
  webhook                 the raw request body          keyed by the webhook secret

The webhook secret is a separate value set on the dashboard's webhook page,
not the API key secret. Mixing them up fails every webhook with 400, which is
the safe way round.
"""

import hashlib
import hmac
import os
from typing import Any, Dict, Optional

import httpx

API = "https://api.razorpay.com/v1"

_http = httpx.Client(timeout=httpx.Timeout(15.0, connect=5.0))


class RazorpayError(Exception):
    """Razorpay refused a call or could not be reached. The message is for the log."""


def key_id() -> str:
    return os.environ.get("RAZORPAY_KEY_ID", "")


def _secret() -> str:
    return os.environ.get("RAZORPAY_KEY_SECRET", "")


def webhook_secret() -> str:
    return os.environ.get("RAZORPAY_WEBHOOK_SECRET", "")


def enabled() -> bool:
    """Payments are on only when both API keys are set. The webhook secret is
    checked where it is used, so a missing one refuses webhooks, not checkout."""
    return bool(key_id() and _secret())


def _hmac_ok(message: bytes, secret: str, signature: Optional[str]) -> bool:
    if not secret or not signature:
        return False
    expected = hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def order_signature_ok(order_id: str, payment_id: str, signature: str) -> bool:
    return _hmac_ok(f"{order_id}|{payment_id}".encode(), _secret(), signature)


def subscription_signature_ok(payment_id: str, subscription_id: str, signature: str) -> bool:
    return _hmac_ok(f"{payment_id}|{subscription_id}".encode(), _secret(), signature)


def webhook_signature_ok(body: bytes, signature: Optional[str]) -> bool:
    return _hmac_ok(body, webhook_secret(), signature)


def _call(method: str, path: str, json: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    try:
        r = _http.request(method, f"{API}{path}", json=json, auth=(key_id(), _secret()))
    except httpx.HTTPError as exc:
        raise RazorpayError(f"{method} {path}: {exc}") from exc
    if r.status_code >= 400:
        raise RazorpayError(f"{method} {path}: {r.status_code} {r.text[:300]}")
    return r.json()


def create_order(amount_paise: int, receipt: str, notes: Dict[str, str]) -> Dict[str, Any]:
    return _call("POST", "/orders", {
        "amount": amount_paise, "currency": "INR", "receipt": receipt, "notes": notes,
    })


def fetch_payment(payment_id: str) -> Dict[str, Any]:
    return _call("GET", f"/payments/{payment_id}")


def capture_payment(payment_id: str, amount_paise: int) -> Dict[str, Any]:
    return _call("POST", f"/payments/{payment_id}/capture", {"amount": amount_paise, "currency": "INR"})


def fetch_plan(plan_id: str) -> Dict[str, Any]:
    return _call("GET", f"/plans/{plan_id}")


def create_subscription(plan_id: str, total_count: int, notes: Dict[str, str]) -> Dict[str, Any]:
    return _call("POST", "/subscriptions", {
        "plan_id": plan_id, "total_count": total_count, "customer_notify": 1, "notes": notes,
    })


def fetch_subscription(subscription_id: str) -> Dict[str, Any]:
    return _call("GET", f"/subscriptions/{subscription_id}")


def cancel_subscription(subscription_id: str) -> Dict[str, Any]:
    return _call("POST", f"/subscriptions/{subscription_id}/cancel", {"cancel_at_cycle_end": 1})
