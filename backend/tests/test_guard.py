"""The request guard: one per-address bucket and one body cap for every route."""

from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route
from starlette.testclient import TestClient

from app.services.guard import RequestGuard, client_key


async def echo(request: Request):
    body = await request.body()
    return JSONResponse({"bytes": len(body)})


def make_app(**guard_kwargs):
    inner = Starlette(routes=[Route("/", echo), Route("/api/thing", echo, methods=["GET", "POST"])])
    return RequestGuard(inner, **guard_kwargs)


def test_refuses_past_the_limit_with_retry_after():
    client = TestClient(make_app(rate_limit=2, rate_window=60, max_body_bytes=0))
    assert client.get("/api/thing").status_code == 200
    assert client.get("/api/thing").status_code == 200
    refused = client.get("/api/thing")
    assert refused.status_code == 429
    assert int(refused.headers["retry-after"]) >= 1
    assert "Too many requests" in refused.json()["detail"]


def test_buckets_are_per_forwarded_address():
    client = TestClient(make_app(rate_limit=1, rate_window=60, max_body_bytes=0))
    assert client.get("/api/thing", headers={"x-forwarded-for": "10.0.0.1, 198.51.100.9"}).status_code == 200
    assert client.get("/api/thing", headers={"x-forwarded-for": "10.0.0.1, 198.51.100.9"}).status_code == 429
    # A different address appended by the ingress is a different reader.
    assert client.get("/api/thing", headers={"x-forwarded-for": "10.0.0.1, 198.51.100.10"}).status_code == 200


def test_a_caller_cannot_escape_its_bucket_by_writing_the_header():
    client = TestClient(make_app(rate_limit=1, rate_window=60, max_body_bytes=0))
    # The ingress appends the same real address each time; the caller varies
    # what it puts in front. Still one bucket.
    assert client.get("/api/thing", headers={"x-forwarded-for": "1.1.1.1, 198.51.100.9"}).status_code == 200
    assert client.get("/api/thing", headers={"x-forwarded-for": "2.2.2.2, 198.51.100.9"}).status_code == 429
    assert client.get("/api/thing", headers={"x-forwarded-for": "3.3.3.3, 4.4.4.4, 198.51.100.9"}).status_code == 429


def test_health_check_is_never_counted():
    client = TestClient(make_app(rate_limit=1, rate_window=60, max_body_bytes=0))
    for _ in range(5):
        assert client.get("/").status_code == 200


def test_limiter_can_be_switched_off():
    client = TestClient(make_app(rate_limit=0, max_body_bytes=0))
    for _ in range(20):
        assert client.get("/api/thing").status_code == 200


def test_declared_body_over_the_cap_is_refused_before_reading():
    client = TestClient(make_app(rate_limit=0, max_body_bytes=100))
    refused = client.post("/api/thing", content=b"x" * 101)
    assert refused.status_code == 413
    assert "100 kB" not in refused.json()["detail"]  # 100 bytes is 0 kB; the sentence still names a limit
    assert "too large" in refused.json()["detail"]


def test_body_within_the_cap_passes():
    client = TestClient(make_app(rate_limit=0, max_body_bytes=100))
    ok = client.post("/api/thing", content=b"x" * 100)
    assert ok.status_code == 200 and ok.json()["bytes"] == 100


def test_streamed_body_is_cut_at_the_cap():
    client = TestClient(make_app(rate_limit=0, max_body_bytes=100))

    def chunks():
        for _ in range(5):
            yield b"y" * 40

    # No Content-Length: the sender's chunks are counted as they arrive.
    refused = client.post("/api/thing", content=chunks())
    assert refused.status_code == 413


def test_client_key_takes_the_entry_the_ingress_appended():
    scope = {"headers": [(b"x-forwarded-for", b" 203.0.113.7 , 198.51.100.1 ")], "client": ("10.0.0.1", 1234)}
    # One trusted hop: the rightmost entry is the ingress's word.
    assert client_key(scope, proxy_hops=1) == "198.51.100.1"
    # Two trusted hops (a CDN in front of the ingress): one further left.
    assert client_key(scope, proxy_hops=2) == "203.0.113.7"
    # More hops than entries: the header is not trusted, the peer is used.
    assert client_key(scope, proxy_hops=3) == "10.0.0.1"
    # Zero hops: the header is ignored outright.
    assert client_key(scope, proxy_hops=0) == "10.0.0.1"
    assert client_key({"headers": [], "client": ("10.0.0.1", 1234)}) == "10.0.0.1"
    assert client_key({"headers": [], "client": None}) == "unknown"


def test_client_key_drops_the_port_the_static_web_app_appends():
    # Azure Static Web Apps writes ip:port; the port must not reach the key, or
    # every connection is its own bucket. IPv6 keeps its own colons.
    def scope(forwarded):
        return {"headers": [(b"x-forwarded-for", forwarded.encode())], "client": ("10.0.0.1", 1)}

    assert client_key(scope("112.133.220.140:59570, 20.1.2.3"), proxy_hops=2) == "112.133.220.140"
    assert client_key(scope("[2001:db8::7]:4321, 20.1.2.3"), proxy_hops=2) == "2001:db8::7"
    assert client_key(scope("2001:db8::7, 20.1.2.3"), proxy_hops=2) == "2001:db8::7"
    assert client_key(scope("203.0.113.7"), proxy_hops=1) == "203.0.113.7"
