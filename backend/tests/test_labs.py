"""
The 3D labs are served by the API, and only to a browser holding a pass.

Driven through a real app with just the labs router, because the pass is a
cookie and the cookie's path, flags and scoping are the behaviour: a handler
called directly would never see one. HTTPS base URL so the Secure cookie is
sent back, as a browser would.
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routes.labs as labs_route
from app.services import entitlements, lab_access
from app.services.entitlements import Entitlements

SECRET = "x" * 40
USER = type("User", (), {"id": "user-1"})()


@pytest.fixture
def dist(tmp_path, monkeypatch):
    for key in entitlements.LABS:
        (tmp_path / key / "assets").mkdir(parents=True)
        (tmp_path / key / "index.html").write_text(f"<!doctype html><title>{key}</title>")
        (tmp_path / key / "assets" / "main-abc.js").write_text("console.log(1)")
    (tmp_path / "secret.txt").write_text("not a lab file")
    monkeypatch.setattr(lab_access, "LAB_DIST", tmp_path)
    monkeypatch.setenv("LAB_COOKIE_SECRET", SECRET)
    monkeypatch.setattr(entitlements, "paywall_active", lambda: True)
    monkeypatch.setattr(labs_route, "get_authenticated_user", lambda request: USER)
    return tmp_path


def _client():
    app = FastAPI()
    app.include_router(labs_route.router, prefix="/api")
    return TestClient(app, base_url="https://testserver", follow_redirects=False)


def _owns(monkeypatch, *labs, pro=False):
    ent = Entitlements(pro=pro)
    ent.unlocks["lab"] = set(labs)
    monkeypatch.setattr(entitlements, "load", lambda user: ent)


def test_an_entitled_reader_gets_a_scoped_pass_and_the_lab(dist, monkeypatch):
    _owns(monkeypatch, "trapped-ion")
    c = _client()
    res = c.post("/api/labs/trapped-ion/session")
    assert res.status_code == 200
    cookie = res.headers["set-cookie"]
    assert "Path=/api/labs/trapped-ion/" in cookie
    assert "HttpOnly" in cookie and "Secure" in cookie and "SameSite=lax" in cookie

    page = c.get("/api/labs/trapped-ion/")
    assert page.status_code == 200 and "trapped-ion" in page.text
    assert page.headers["cache-control"] == "no-store"
    assert "frame-ancestors 'none'" in page.headers["content-security-policy"]
    assert page.headers["x-frame-options"] == "DENY"

    asset = c.get("/api/labs/trapped-ion/assets/main-abc.js")
    assert asset.status_code == 200
    assert asset.headers["cache-control"].startswith("private")


def test_a_locked_lab_is_refused_a_pass(dist, monkeypatch):
    _owns(monkeypatch, "trapped-ion")
    res = _client().post("/api/labs/superconducting/session")
    assert res.status_code == 402
    assert res.json()["detail"]["item"] == "superconducting"


def test_pro_opens_every_lab(dist, monkeypatch):
    _owns(monkeypatch, pro=True)
    c = _client()
    for key in entitlements.LABS:
        assert c.post(f"/api/labs/{key}/session").status_code == 200


def test_without_a_pass_the_page_goes_back_to_the_spa_and_files_are_refused(dist):
    c = _client()
    page = c.get("/api/labs/neutral-atom/")
    assert page.status_code == 303
    assert page.headers["location"] == "/labs/neutral-atom?pass=missing"
    assert c.get("/api/labs/neutral-atom/assets/main-abc.js").status_code == 401


def test_a_pass_for_one_lab_does_not_open_another(dist, monkeypatch):
    # Cookie paths keep a browser from sending it, but the server must not
    # rely on that: a pass names its lab and is checked against the URL.
    value = lab_access.issue("user-1", "trapped-ion")
    c = _client()
    c.cookies.set(lab_access.cookie_name("superconducting"), value)
    assert c.get("/api/labs/superconducting/assets/main-abc.js").status_code == 401


def test_a_tampered_or_expired_pass_is_refused(dist):
    good = lab_access.issue("user-1", "trapped-ion")
    uid, lab, expiry, mac = good.split(".")
    forged = f"{uid}.{lab}.{int(expiry) + 10**6}.{mac}"
    assert lab_access.verify(good, "trapped-ion")
    assert not lab_access.verify(forged, "trapped-ion")
    assert not lab_access.verify(good + "x", "trapped-ion")
    assert not lab_access.verify("garbage", "trapped-ion")
    assert not lab_access.verify(good, "trapped-ion", now=int(expiry) + 1)


def test_a_pass_signed_with_another_secret_is_refused(dist, monkeypatch):
    value = lab_access.issue("user-1", "trapped-ion")
    monkeypatch.setenv("LAB_COOKIE_SECRET", "y" * 40)
    assert not lab_access.verify(value, "trapped-ion")


def test_no_path_leaves_the_lab_directory(dist, monkeypatch):
    _owns(monkeypatch, pro=True)
    c = _client()
    c.post("/api/labs/trapped-ion/session")
    for path in ("../secret.txt", "..%2Fsecret.txt", "assets/../../secret.txt", "%2e%2e/secret.txt"):
        res = c.get(f"/api/labs/trapped-ion/{path}")
        assert res.status_code in (401, 404), path
        assert "not a lab file" not in res.text
    assert lab_access.resolve_file("trapped-ion", "../secret.txt") is None
    assert lab_access.resolve_file("trapped-ion", "../superconducting/index.html") is None


def test_an_unknown_lab_is_a_404(dist, monkeypatch):
    _owns(monkeypatch, pro=True)
    c = _client()
    assert c.post("/api/labs/photonic/session").status_code == 404
    assert c.get("/api/labs/photonic/").status_code == 404


def test_fails_closed_without_a_secret_while_the_paywall_is_on(dist, monkeypatch):
    _owns(monkeypatch, pro=True)
    monkeypatch.delenv("LAB_COOKIE_SECRET")
    assert _client().post("/api/labs/trapped-ion/session").status_code == 503
    assert not lab_access.verify(lab_access.issue("u", "trapped-ion"), "trapped-ion")


def test_with_the_paywall_off_a_signed_in_reader_still_needs_a_pass(dist, monkeypatch):
    monkeypatch.delenv("LAB_COOKIE_SECRET")
    monkeypatch.setattr(entitlements, "paywall_active", lambda: False)
    c = _client()
    assert c.get("/api/labs/trapped-ion/").status_code == 303
    assert c.post("/api/labs/trapped-ion/session").status_code == 200
    assert c.get("/api/labs/trapped-ion/").status_code == 200


def test_the_bare_lab_url_adds_the_slash_the_pass_is_scoped_to(dist):
    res = _client().get("/api/labs/trapped-ion")
    assert res.status_code == 308
    assert res.headers["location"] == "/api/labs/trapped-ion/"
