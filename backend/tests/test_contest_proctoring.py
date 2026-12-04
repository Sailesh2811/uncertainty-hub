"""
The proctoring route's half of 0024: what it refuses and what it writes.

The database half (no insert or delete policy for participants, admins read
all) is proved in supabase/tests/01_schema_assertions.sql. Here: the write is
service_role with uid, session and contest taken from rows the route resolved,
never from the body; an unproctored contest, a missing attempt and a closed
attempt are refused; the per-attempt cap stops writing; an unknown kind never
reaches the database.
"""

from datetime import timedelta
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.routes import contests as routes
from app.services import contests as rules
from test_contest_routes import (
    UID, USER, DummyRequest, RecordingServiceDb, active_session, live_contest, run_with,
)


def _stubbed(contest, session, count=0):
    service = RecordingServiceDb()
    patches = [
        patch.object(routes, "get_authenticated_user", return_value=USER),
        patch.object(routes, "_load_contest", return_value=contest),
        patch.object(routes, "_load_session", return_value=session),
        patch.object(routes, "service_db", return_value=service),
        patch.object(routes, "_proctor_count", return_value=count),
    ]
    return service, patches


def _post(patches, kind="hidden"):
    return run_with(patches, routes.record_proctor_event, DummyRequest(), "spring-cup",
                    routes.ProctorEventRequest(kind=kind))


def test_an_event_is_written_as_the_server_with_ids_from_resolved_rows():
    service, patches = _stubbed(live_contest(proctored=True), active_session(), count=2)
    out = _post(patches, "fullscreen_exit")

    [write] = service.writes
    assert write["table"] == "contest_proctor_events" and write["op"] == "insert"
    assert write["payload"] == {"session_id": "s-1", "contest_id": "c-1", "user_id": UID, "kind": "fullscreen_exit"}
    assert out == {"recorded": True, "count": 3}


def test_an_unproctored_contest_takes_no_events():
    service, patches = _stubbed(live_contest(), active_session())
    with pytest.raises(HTTPException) as err:
        _post(patches)
    assert err.value.status_code == 409
    assert service.writes == []


def test_no_attempt_means_no_record():
    service, patches = _stubbed(live_contest(proctored=True), None)
    with pytest.raises(HTTPException) as err:
        _post(patches)
    assert err.value.status_code == 404
    assert service.writes == []


def test_a_closed_attempt_takes_no_events():
    # The record covers the time the clock ran and nothing after it.
    done = active_session(status="submitted", submitted_at=rules.iso(rules.now_utc()))
    expired = active_session(expires_at=rules.iso(rules.now_utc() - timedelta(minutes=1)),
                             started_at=rules.iso(rules.now_utc() - timedelta(minutes=31)))
    for session in (done, expired):
        service, patches = _stubbed(live_contest(proctored=True), session)
        with pytest.raises(HTTPException) as err:
            _post(patches)
        assert err.value.status_code == 409
        assert service.writes == []


def test_the_cap_stops_writing_but_still_answers():
    service, patches = _stubbed(live_contest(proctored=True), active_session(), count=routes.MAX_PROCTOR_EVENTS)
    out = _post(patches)
    assert service.writes == []
    assert out == {"recorded": False, "count": routes.MAX_PROCTOR_EVENTS}


def test_an_unknown_kind_is_refused_before_any_lookup():
    with pytest.raises(ValidationError):
        routes.ProctorEventRequest(kind="looked-away")
    assert set(routes.PROCTOR_KINDS) == {"hidden", "blur", "fullscreen_exit", "copy", "paste", "context_menu"}


def test_the_participant_payload_names_the_flag_and_resume_carries_the_count():
    assert "proctored" in routes.PARTICIPANT_CONTEST_FIELDS
    contest = {**live_contest(proctored=True)}
    with patch.object(routes, "_proctor_count", return_value=4):
        out = routes._resume_payload(USER, contest, active_session())
    assert out["proctor_events"] == 4
    assert out["contest"]["proctored"] is True
    # An unproctored contest never asks the database.
    with patch.object(routes, "_proctor_count", side_effect=AssertionError("asked")):
        assert routes._resume_payload(USER, live_contest(), active_session())["proctor_events"] == 0
