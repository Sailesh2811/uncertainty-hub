from fastapi import HTTPException, Request
from app.db import supabase


async def get_authenticated_user(request: Request):
    authorization = request.headers.get("authorization", "")
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        response = supabase.auth.get_user(jwt=token)
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid authentication token") from exc

    user = getattr(response, "user", None)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    return user
