"""The approach check never decides a grade on its own, and never breaks one."""

import asyncio
import os
from unittest.mock import patch

import httpx
from app.services import approach

Q = {"prompt": "print the outcomes", "starterCode": "qc = ...", "expectedOutput": "00 11"}


def test_no_key_means_no_check():
    with patch.dict(os.environ, {}, clear=False):
        os.environ.pop("TYPESAFE_API_KEY", None)
        assert asyncio.run(approach.genuine_probability(Q, "print('00 11')")) is None


def test_reads_the_noul_and_clamps_it():
    def handler(request: httpx.Request):
        body = request.read().decode()
        assert "submitted_code" in body and request.headers["authorization"] == "Bearer k"
        return httpx.Response(200, json={"answers": {"genuine": {"type": "noul", "noul": 0.12}}})

    transport = httpx.MockTransport(handler)
    real = httpx.AsyncClient

    def client(**kw):
        return real(transport=transport, **kw)

    with patch.dict(os.environ, {"TYPESAFE_API_KEY": "k"}), patch.object(httpx, "AsyncClient", client):
        assert asyncio.run(approach.genuine_probability(Q, "print('00 11')")) == 0.12


def test_a_failing_service_is_none_not_an_error():
    def handler(request: httpx.Request):
        return httpx.Response(529)

    real = httpx.AsyncClient

    def client(**kw):
        return real(transport=httpx.MockTransport(handler), **kw)

    with patch.dict(os.environ, {"TYPESAFE_API_KEY": "k"}), patch.object(httpx, "AsyncClient", client):
        assert asyncio.run(approach.genuine_probability(Q, "x")) is None
