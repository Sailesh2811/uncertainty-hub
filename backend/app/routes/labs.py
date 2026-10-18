"""
/api/labs — the 3D hardware labs, served only to accounts that may open them.

POST /labs/<key>/session   check the caller's entitlements (bearer token) and
                           set the pass cookie for that lab (services/lab_access)
GET  /labs/<key>/          the lab's page, if the browser holds a pass
GET  /labs/<key>/<path>    one of its built files, same rule

The labs used to be static pages anyone could download, with a check in the
page before it booted. Now the bytes are the gate: without a valid pass the
page redirects to /labs/<key> in the SPA (sign in, unlock card, or a fresh
pass) and every other file is a 401. Plain `def`: entitlements.load blocks.

These responses do not pass through the static host's globalHeaders, so they
carry their own security headers, with the CSP enforced rather than reported.
"""

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse

from app.auth import get_authenticated_user
from app.services import entitlements, lab_access

router = APIRouter()

# What a lab page needs and nothing else: its own scripts and styles, fonts
# bundled as files, canvas textures as data/blob URLs, and no network.
LAB_CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; "
    "worker-src 'self' blob:; object-src 'none'; base-uri 'self'; "
    "form-action 'self'; frame-ancestors 'none'"
)
SECURITY_HEADERS = {
    "Content-Security-Policy": LAB_CSP,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "X-Robots-Tag": "noindex",
}


def _known(key: str) -> None:
    if key not in entitlements.LABS:
        raise HTTPException(status_code=404, detail="There is no such lab")


@router.post("/labs/{key}/session")
def session(key: str, request: Request):
    _known(key)
    user = get_authenticated_user(request)
    if not entitlements.load(user).lab(key):
        raise entitlements.locked("lab", key, "This 3D lab")
    value = lab_access.issue(user.id, key)
    if value is None:
        raise HTTPException(status_code=503, detail="The 3D labs are not available on this server right now.")
    res = JSONResponse({"url": lab_access.cookie_path(key), "expires_in": lab_access.TTL_SECONDS})
    res.set_cookie(
        lab_access.cookie_name(key),
        value,
        max_age=lab_access.TTL_SECONDS,
        path=lab_access.cookie_path(key),
        secure=True,
        httponly=True,
        samesite="lax",
    )
    res.headers["Cache-Control"] = "no-store"
    return res


@router.get("/labs/{key}")
def without_slash(key: str):
    # The pass is scoped to /api/labs/<key>/, which this URL is outside of.
    _known(key)
    return RedirectResponse(lab_access.cookie_path(key), status_code=308)


@router.get("/labs/{key}/{path:path}")
def lab_file(key: str, path: str, request: Request):
    _known(key)
    is_page = path in ("", "index.html")
    if not lab_access.verify(request.cookies.get(lab_access.cookie_name(key)), key):
        if is_page:
            # Back to the SPA, which signs the reader in, draws the unlock
            # card or asks for a pass and comes back here.
            return RedirectResponse(f"/labs/{key}?pass=missing", status_code=303, headers={"Cache-Control": "no-store"})
        raise HTTPException(status_code=401, detail="Open this lab from the Labs page.")
    target = lab_access.resolve_file(key, path)
    if target is None:
        raise HTTPException(status_code=404, detail="Not found")
    # The page is per-visit; the hashed assets never change under a name.
    cache = "no-store" if is_page else (
        "private, max-age=31536000, immutable" if path.startswith("assets/") else "private, no-cache"
    )
    return FileResponse(target, headers={**SECURITY_HEADERS, "Cache-Control": cache})
