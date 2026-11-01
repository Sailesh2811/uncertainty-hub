"""
One guard in front of every API route: a per-client rate limit and a cap on
request bodies.

Why a global guard when the expensive routes already have their own limiters.
/api/execute, /api/simulate and /api/tutor are bounded per account, but every
other route costs something too: a token verification, a PostgREST round trip
on the API's connection pool, JSON serialisation and gzip. A loop hitting
/api/progress or /api/lessons/<id> a hundred times a second is cheap for the
caller and is CPU the container is billed for. This middleware bounds that
whole surface at one place, so a route added next month is covered the day it
lands without remembering to add a limiter.

Keyed by client address, not by account. The address is the one thing a
caller cannot choose, and it is known before the token is verified, so a
flood of forged tokens is refused before the signature check runs. A real
account is still bounded on the costly routes by their own per-uid limiters.
The address is the entry of X-Forwarded-For that the platform ingress
appended (the rightmost, with one trusted hop; see `client_key`), else the
socket peer. The header is trusted that far only because the container is
not reachable except through that ingress, and never at its first entry,
which the caller writes.

Generous on purpose. The default is 600 requests a minute per address, a
rate no reader reaches: a page load is five to ten calls, and a classroom of
thirty on one NAT address loading a lesson at once is under three hundred.
It refuses scripts and runaway client loops, not people. `API_RATE_LIMIT=0`
switches it off, and the limiter is the same in-process token bucket as the
route limiters, with the same caveat: more replicas multiply the allowance.

The body cap is the one FastAPI does not have. A route that reads
`req.code` has already parsed the whole body by the time it checks the
length, so a 200 MB POST costs the memory before it is refused. Here a
Content-Length over the cap is refused before a byte of body is read, and a
chunked body is counted as it streams and cut off at the cap. One megabyte
covers everything the browser sends: a 100 kB program, a tutor turn with its
12 kB page text and twelve turns of history, a Razorpay webhook. Notebook
attachments never come through the API; they go to the storage bucket.

Pure ASGI rather than BaseHTTPMiddleware: the base class buffers streaming
responses, and the tutor's reply is a stream.
"""

import json
import logging
import os
from dataclasses import dataclass, field
from typing import Awaitable, Callable, Optional

from app.services.rate_limit import RateLimiter

log = logging.getLogger(__name__)

# Written once per process by `_note_forwarded`: the shape of the first
# X-Forwarded-For seen and the key chosen from it. The right value of
# API_TRUSTED_PROXY_HOPS depends on how many proxies stand in front of the
# ingress, which no document states for every platform pairing, so the log
# line is how a deployment checks it: the chosen key must be the reader's
# address, not the proxy's, or every reader shares one bucket.
_forwarded_noted = False


def _note_forwarded(scope, key: str) -> None:
    global _forwarded_noted
    if _forwarded_noted:
        return
    _forwarded_noted = True
    forwarded = _header(scope, "x-forwarded-for") or ""
    entries = len([p for p in forwarded.split(",") if p.strip()])
    log.warning(
        "guard: first request carried %d X-Forwarded-For entr%s; "
        "API_TRUSTED_PROXY_HOPS=%s keys it on %s",
        entries,
        "y" if entries == 1 else "ies",
        os.environ.get("API_TRUSTED_PROXY_HOPS", "1"),
        key,
    )

DEFAULT_RATE_LIMIT = 600
DEFAULT_RATE_WINDOW = 60.0
DEFAULT_MAX_BODY_BYTES = 1024 * 1024

# Paths that are never counted: the health check the platform probes and the
# interactive docs. Everything else under the app is.
EXEMPT_PATHS = frozenset({"/", "/docs", "/openapi.json", "/redoc"})


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def client_key(scope, proxy_hops: Optional[int] = None) -> str:
    """The address a request is counted against.

    X-Forwarded-For is a list the client may start and each proxy appends
    to, so the FIRST entry is whatever the caller wrote and is worthless as
    a key: a script that sets a fresh value per request would get a fresh
    bucket per request. The ingress appends the address it actually saw, so
    the entry `proxy_hops` from the right is the one it vouches for. One hop
    (the platform ingress) is the deployment here; API_TRUSTED_PROXY_HOPS
    says otherwise if a CDN is ever put in front, and 0 ignores the header
    and keys on the socket peer.
    """
    if proxy_hops is None:
        proxy_hops = _env_int("API_TRUSTED_PROXY_HOPS", 1)
    if proxy_hops > 0:
        forwarded = _header(scope, "x-forwarded-for")
        if forwarded:
            parts = [p.strip() for p in forwarded.split(",") if p.strip()]
            if len(parts) >= proxy_hops:
                return _strip_port(parts[-proxy_hops])
    client = scope.get("client")
    if client and client[0]:
        return str(client[0])
    return "unknown"


def _strip_port(entry: str) -> str:
    """The address alone. Azure Static Web Apps writes `ip:port` into
    X-Forwarded-For (seen live: `112.133.220.140:59570`), and a key that
    carries the source port is a fresh bucket per connection, which a browser
    opens several of and a script opens at will. IPv6 arrives as `[addr]:port`
    or bare `addr`, which has colons of its own and keeps them."""
    if entry.startswith("["):
        return entry[1:].split("]", 1)[0]
    if entry.count(":") == 1:
        return entry.split(":", 1)[0]
    return entry


def _header(scope, name: str) -> Optional[str]:
    wanted = name.lower().encode("latin-1")
    for k, v in scope.get("headers", []):
        if k.lower() == wanted:
            return v.decode("latin-1")
    return None


async def _send_json(send, status: int, detail: str, extra_headers=None) -> None:
    body = json.dumps({"detail": detail}).encode("utf-8")
    headers = [
        (b"content-type", b"application/json"),
        (b"content-length", str(len(body)).encode("ascii")),
        (b"cache-control", b"no-store"),
    ]
    for k, v in (extra_headers or {}).items():
        headers.append((k.lower().encode("latin-1"), str(v).encode("latin-1")))
    await send({"type": "http.response.start", "status": status, "headers": headers})
    await send({"type": "http.response.body", "body": body})


@dataclass
class RequestGuard:
    """ASGI middleware. See the module docstring."""

    app: Callable[..., Awaitable[None]]
    rate_limit: int = field(default_factory=lambda: _env_int("API_RATE_LIMIT", DEFAULT_RATE_LIMIT))
    rate_window: float = field(default_factory=lambda: _env_float("API_RATE_WINDOW", DEFAULT_RATE_WINDOW))
    max_body_bytes: int = field(default_factory=lambda: _env_int("API_MAX_BODY_BYTES", DEFAULT_MAX_BODY_BYTES))
    _limiter: Optional[RateLimiter] = field(default=None, init=False, repr=False)

    def __post_init__(self):
        if self.rate_limit > 0:
            self._limiter = RateLimiter(capacity=self.rate_limit, window_seconds=self.rate_window)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("path") in EXEMPT_PATHS:
            await self.app(scope, receive, send)
            return

        # Declared length first: a body the sender admits is too big is
        # refused before any of it is read.
        if self.max_body_bytes > 0:
            declared = _header(scope, "content-length")
            if declared is not None:
                try:
                    if int(declared) > self.max_body_bytes:
                        await _send_json(send, 413, self._too_large())
                        return
                except ValueError:
                    await _send_json(send, 400, "Malformed Content-Length header.")
                    return

        if self._limiter is not None:
            key = client_key(scope)
            _note_forwarded(scope, key)
            allowed, retry_after = await self._limiter.take(key)
            if not allowed:
                await _send_json(
                    send,
                    429,
                    "Too many requests from this address. Wait a moment and try again.",
                    {"Retry-After": str(max(1, int(retry_after) + 1))},
                )
                return

        if self.max_body_bytes <= 0:
            await self.app(scope, receive, send)
            return

        # Streamed or chunked bodies are counted as they arrive. Past the cap
        # the 413 is sent from here, and the application is handed a
        # disconnect in place of the rest of the body: an exception would be
        # caught by the app's own error middleware and turned into a 500
        # before it could reach this frame. Whatever the app then tries to
        # send is dropped, and whatever it raises about the lost client is
        # swallowed, because the client already has its answer.
        seen = 0
        started = False
        refused = False

        async def counting_receive():
            nonlocal seen, refused, started
            message = await receive()
            if message["type"] == "http.request" and not refused:
                seen += len(message.get("body", b""))
                if seen > self.max_body_bytes:
                    refused = True
                    if not started:
                        started = True
                        await _send_json(send, 413, self._too_large())
                    return {"type": "http.disconnect"}
            return message

        async def tracking_send(message):
            nonlocal started
            if refused:
                return
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            await self.app(scope, counting_receive, tracking_send)
        except Exception:
            if not refused:
                raise

    def _too_large(self) -> str:
        kb = self.max_body_bytes // 1024
        return f"Request body too large. The limit is {kb} kB."
