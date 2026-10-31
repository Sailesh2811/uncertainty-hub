"""Cache-Control is decided by one table, and personal answers are never stored."""

from starlette.applications import Starlette
from starlette.responses import JSONResponse, Response
from starlette.routing import Route
from starlette.testclient import TestClient

from app.services.http_cache import CachePolicyMiddleware, DEFAULT_POLICIES


async def ok(_request):
    return JSONResponse({"ok": True})


async def own_header(_request):
    return Response("x", headers={"Cache-Control": "private, no-cache"})


async def missing(_request):
    return JSONResponse({"detail": "no"}, status_code=404)


def make_client():
    app = Starlette(routes=[
        Route("/api/tutor/status", ok),
        Route("/api/lessons/", ok),
        Route("/api/lessons/qubits_states", ok),
        Route("/api/lessons/missing", missing),
        Route("/api/progress", ok),
        Route("/api/billing", ok, methods=["GET", "POST"]),
        Route("/api/labs/sc/index.html", own_header),
        Route("/", ok),
    ])
    return TestClient(CachePolicyMiddleware(app))


def test_public_configuration_answers_may_be_cached():
    client = make_client()
    assert client.get("/api/tutor/status").headers["cache-control"] == "public, max-age=300"
    assert client.get("/api/lessons/").headers["cache-control"] == "public, max-age=3600"


def test_a_lesson_is_private_for_a_short_while():
    assert make_client().get("/api/lessons/qubits_states").headers["cache-control"] == "private, max-age=300"


def test_personal_answers_are_no_store():
    assert make_client().get("/api/progress").headers["cache-control"] == "no-store"


def test_only_a_get_is_cacheable():
    # The same path as a POST is a write and is never stored.
    assert make_client().post("/api/billing").headers["cache-control"] == "no-store"


def test_an_error_is_never_cached_even_on_a_cacheable_path():
    assert make_client().get("/api/lessons/missing").headers["cache-control"] == "no-store"


def test_a_route_that_sets_its_own_header_keeps_it():
    assert make_client().get("/api/labs/sc/index.html").headers["cache-control"] == "private, no-cache"


def test_paths_outside_the_api_are_left_alone():
    assert "cache-control" not in make_client().get("/").headers


def test_every_policy_is_a_get_with_a_bounded_age():
    for method, _pattern, value in DEFAULT_POLICIES:
        assert method == "GET"
        assert "max-age=" in value
        assert value.startswith(("public", "private"))
