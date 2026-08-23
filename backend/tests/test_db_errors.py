"""
A database failure must not become a 500 carrying raw Postgres text.

postgrest 2.x has no `response.error` to check — a failed query raises
APIError, and its `message`/`details`/`hint` name tables, columns and
constraints. Unhandled, FastAPI returns that as a 500 whose body hands the
schema to anyone who can provoke one. These tests pin both halves: the caller
gets a safe 502, and the detail stays in the log.
"""

import asyncio
import logging
from types import SimpleNamespace
from unittest.mock import patch

import httpx
import pytest
from fastapi import HTTPException
from postgrest.exceptions import APIError

from app.routes.progress import ExploredRequest, get_progress, mark_explored
from app.routes.saved_code import SaveCodeRequest, save_code
from app.services.db_errors import require_rows, run_query


class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}


AUTHED = {"authorization": "Bearer valid-token"}
OWNER = SimpleNamespace(id="11111111-1111-1111-1111-111111111111",
                        email="owner@example.com")

# A realistic postgrest payload: everything after `message` is schema detail.
LEAKY_ERROR = {
    "code": "23505",
    "message": 'duplicate key value violates unique constraint '
               '"lesson_progress_user_id_lesson_id_key"',
    "details": "Key (user_id, lesson_id)=(1111, qubits) already exists.",
    "hint": "Check the lesson_progress table.",
}


class FailingQuery:
    """A query chain that raises when finally executed."""

    def __init__(self, exc):
        self.exc = exc

    def __getattr__(self, _name):
        return lambda *a, **k: self

    def execute(self):
        raise self.exc


def _authenticated():
    return patch("app.auth.supabase.auth.get_user",
                 return_value=SimpleNamespace(user=OWNER))


# ── run_query ───────────────────────────────────────────────────────────────

def test_api_error_becomes_a_502():
    with pytest.raises(HTTPException) as exc:
        run_query(FailingQuery(APIError(LEAKY_ERROR)), "save your progress")

    # 502, not 500: the failure is in an upstream dependency, and the caller
    # can usefully retry.
    assert exc.value.status_code == 502
    assert exc.value.detail == "Could not save your progress. Please try again."


def test_the_response_body_carries_no_schema_detail():
    """The whole point: constraint and column names stay server-side."""
    with pytest.raises(HTTPException) as exc:
        run_query(FailingQuery(APIError(LEAKY_ERROR)), "save your progress")

    body = exc.value.detail.lower()
    for leak in ["lesson_progress", "user_id", "constraint", "duplicate key", "23505"]:
        assert leak not in body


def test_the_detail_is_logged_even_though_it_is_not_returned(caplog):
    """Suppressed in the response, but still diagnosable from the logs."""
    with caplog.at_level(logging.ERROR, logger="app.services.db_errors"):
        with pytest.raises(HTTPException):
            run_query(FailingQuery(APIError(LEAKY_ERROR)), "save your progress")

    logged = caplog.text
    assert "lesson_progress_user_id_lesson_id_key" in logged
    assert "23505" in logged


def test_an_unreachable_database_is_also_a_502():
    with pytest.raises(HTTPException) as exc:
        run_query(FailingQuery(httpx.ConnectError("connection refused")),
                  "load your progress")

    assert exc.value.status_code == 502
    assert "unreachable" in exc.value.detail


def test_a_programming_error_is_not_disguised_as_a_database_outage():
    """
    A TypeError in route code is a bug. Converting it to "the database is
    unavailable" would send someone debugging the wrong system entirely, so it
    must propagate untouched.
    """
    with pytest.raises(TypeError):
        run_query(FailingQuery(TypeError("not callable")), "save your progress")


def test_a_successful_query_is_returned_unchanged():
    response = SimpleNamespace(data=[{"id": 1}])
    assert run_query(SimpleNamespace(execute=lambda: response), "x") is response


# ── require_rows ────────────────────────────────────────────────────────────

def test_a_write_that_affected_no_rows_is_not_reported_as_success():
    with pytest.raises(HTTPException) as exc:
        require_rows(SimpleNamespace(data=[]), "save your snippet")

    assert exc.value.status_code == 502


# ── through the routes ──────────────────────────────────────────────────────

def test_a_failing_write_does_not_surface_as_success_to_the_client():
    """
    The user-visible bug behind all of this: the completion write ignored the
    response entirely and always returned {"status": "ok"}, so a lesson that
    failed to save looked saved until the page was reloaded.
    """
    failing = patch("app.routes.progress.supabase.table",
                    return_value=FailingQuery(APIError(LEAKY_ERROR)))
    with _authenticated(), failing:
        with pytest.raises(HTTPException) as exc:
            asyncio.run(mark_explored(DummyRequest(AUTHED),
                                      ExploredRequest(lesson_id="quantum_machine_learning")))

    assert exc.value.status_code == 502


def test_a_failing_read_does_not_surface_as_an_empty_list():
    """An empty list means "no lessons completed" — a very different claim."""
    failing = patch("app.routes.progress.supabase.table",
                    return_value=FailingQuery(httpx.ConnectError("down")))
    with _authenticated(), failing:
        with pytest.raises(HTTPException) as exc:
            asyncio.run(get_progress(DummyRequest(AUTHED)))

    assert exc.value.status_code == 502


def test_save_without_a_returned_row_is_an_error_not_a_null_id():
    """It used to answer {"status": "ok", "id": None}."""
    empty = patch("app.routes.saved_code.supabase.table",
                  return_value=SimpleNamespace(
                      insert=lambda _p: SimpleNamespace(
                          execute=lambda: SimpleNamespace(data=[]))))
    with _authenticated(), empty:
        with pytest.raises(HTTPException) as exc:
            asyncio.run(save_code(DummyRequest(AUTHED),
                                  SaveCodeRequest(title="t", code="print(1)")))

    assert exc.value.status_code == 502
