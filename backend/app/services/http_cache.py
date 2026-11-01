"""
Cache-Control for the API, decided in one table instead of in each handler.

The browser is the cheapest cache there is, and without a header it does not
use it: every mount of a component that asks `/api/tutor/status` or
`/api/hardware/status` is another request the container pays for, although
the answer has not changed since the page loaded. The table below says how
long each public or slow-moving answer may be reused, and the middleware
stamps it on any 200 that does not already carry its own Cache-Control.

Two rules behind the table:

  * Anything that depends on who is asking is `private`, so a shared cache
    (the platform ingress, a corporate proxy) never serves one reader's
    answer to another. A lesson is private because its gate is the paywall
    and the quiz answers are stripped per request; the allowance strip on
    /hardware/status is private because the free-run count is the caller's.
  * Everything not in the table is `no-store`. Progress, saved code, billing
    state and contest attempts are personal and change on every write, and a
    stale copy of any of them is a bug that looks like data loss. Routes that
    set their own header keep it (the labs set theirs per file).

The lesson entry is the one that matters for cost: a reader moving back and
forth between a chapter's pages re-requests the lesson each time, and five
minutes of private caching makes that free. The entitlement check still runs
on the first request of each window, so a locked lesson is still refused.

Pure ASGI, for the same reason as guard.py: BaseHTTPMiddleware buffers a
streaming response, and the tutor streams.
"""

import re
from dataclasses import dataclass, field
from typing import Awaitable, Callable, List, Tuple

# (method, path pattern, Cache-Control). First match wins. Patterns are
# anchored and matched against the full path, so order within the list is
# only a tie-break between overlapping entries.
DEFAULT_POLICIES: List[Tuple[str, str, str]] = [
    # Server configuration: changes only on deploy.
    ("GET", r"/api/tutor/status", "public, max-age=300"),
    ("GET", r"/api/execute/limits", "public, max-age=3600"),
    ("GET", r"/api/lessons/?", "public, max-age=3600"),
    ("GET", r"/api/lessons/access", "public, max-age=3600"),
    # The price list and tool meters: read from the database but edited by
    # hand, rarely. Public because they are the same for everyone.
    ("GET", r"/api/billing", "public, max-age=300"),
    # Device calibration is refreshed server-side every six hours
    # (routes/devices.py); an hour in the browser is well inside that.
    ("GET", r"/api/devices", "public, max-age=3600"),
    # The caller's allowance for a real hardware run. Short, because a run
    # changes it, and the component memoises it for the same minute anyway.
    ("GET", r"/api/hardware/status", "private, max-age=60"),
    # One lesson's content, answers already stripped. Private: the paywall
    # decides who gets it. Five minutes covers paging through a chapter.
    ("GET", r"/api/lessons/[A-Za-z0-9_-]+", "private, max-age=300"),
]

NO_STORE = b"no-store"


@dataclass
class CachePolicyMiddleware:
    app: Callable[..., Awaitable[None]]
    policies: List[Tuple[str, str, str]] = field(default_factory=lambda: list(DEFAULT_POLICIES))
    _compiled: List[Tuple[str, "re.Pattern[str]", bytes]] = field(default_factory=list, init=False, repr=False)

    def __post_init__(self):
        self._compiled = [
            (method.upper(), re.compile(f"^{pattern}$"), value.encode("latin-1"))
            for method, pattern, value in self.policies
        ]

    def policy_for(self, method: str, path: str) -> bytes:
        method = method.upper()
        for wanted, pattern, value in self._compiled:
            if wanted == method and pattern.match(path):
                return value
        return NO_STORE

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "")
        if not path.startswith("/api"):
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET")
        value = self.policy_for(method, path)

        async def stamping_send(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                has_own = any(k.lower() == b"cache-control" for k, _ in headers)
                status = message.get("status", 200)
                if not has_own:
                    # Only a successful answer may be reused; an error is
                    # always re-asked. (Vary: Origin comes from the CORS
                    # middleware outside this one, so it is not added here.)
                    headers.append((b"cache-control", value if status == 200 else NO_STORE))
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, stamping_send)
