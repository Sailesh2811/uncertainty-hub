"""
The pass that lets a browser load one 3D hardware lab.

The labs are not on the static host. Each is built into `LAB_DIST` (see
frontend/scripts/build-labs.mjs) and served by routes/labs.py, which hands the
files only to a browser holding a pass for that lab. A page navigation and the
module imports it makes cannot carry a bearer token, so the pass is a cookie:
POST /api/labs/<key>/session checks the caller's entitlements with their token
and sets it, scoped to that lab's path, for `TTL_SECONDS`.

The value is `<uid>.<key>.<expiry>.<mac>`, an HMAC-SHA256 over the first three
under `LAB_COOKIE_SECRET`. Nothing is stored: a pass is valid until it expires,
so a lab bought back (a refund, Pro lapsing) stays open for at most the TTL.

**Fails closed.** With the paywall active and no secret configured, no pass is
issued and the lab files are refused, because a guessable key would open every
lab. With the paywall off everything is open anyway, so a key made up at
start-up is enough (one worker; a restart only means asking again).
"""

import base64
import hashlib
import hmac
import os
import secrets
import time
from pathlib import Path
from typing import Optional

from app.services import entitlements

TTL_SECONDS = 60 * 60

# Where the built labs live: one directory per key, each with its own
# index.html and assets/ (base /api/labs/<key>/).
LAB_DIST = Path(os.getenv("LAB_DIST_DIR") or Path(__file__).resolve().parents[2] / "lab_dist")

_FALLBACK_SECRET = secrets.token_bytes(32)


def cookie_name(key: str) -> str:
    return f"qcb_lab_{key.replace('-', '_')}"


def cookie_path(key: str) -> str:
    return f"/api/labs/{key}/"


def secret() -> Optional[bytes]:
    """The signing key, or None when passes must not be issued."""
    configured = os.getenv("LAB_COOKIE_SECRET", "")
    if len(configured) >= 32:
        return configured.encode()
    if entitlements.paywall_active():
        return None
    return _FALLBACK_SECRET


def _mac(key: bytes, payload: str) -> str:
    digest = hmac.new(key, payload.encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def issue(uid: str, lab: str, now: Optional[float] = None) -> Optional[str]:
    key = secret()
    if key is None:
        return None
    expiry = int((now if now is not None else time.time()) + TTL_SECONDS)
    payload = f"{uid}.{lab}.{expiry}"
    return f"{payload}.{_mac(key, payload)}"


def verify(value: Optional[str], lab: str, now: Optional[float] = None) -> bool:
    """True when `value` is an unexpired pass for exactly this lab."""
    key = secret()
    if key is None or not value:
        return False
    parts = value.split(".")
    if len(parts) != 4:
        return False
    uid, pass_lab, expiry, mac = parts
    if not hmac.compare_digest(mac, _mac(key, f"{uid}.{pass_lab}.{expiry}")):
        return False
    if pass_lab != lab:
        return False
    try:
        return int(expiry) > (now if now is not None else time.time())
    except ValueError:
        return False


def resolve_file(lab: str, path: str) -> Optional[Path]:
    """The file a request names inside one lab's build, or None. Never a path
    outside that lab's directory."""
    root = (LAB_DIST / lab).resolve()
    target = (root / (path or "index.html")).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        return None
    return target
