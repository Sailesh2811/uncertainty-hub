import asyncio
from types import SimpleNamespace
from unittest.mock import patch
from app.auth import get_authenticated_user

class DummyRequest:
    def __init__(self, headers=None):
        self.headers = headers or {}

async def main():
    try:
        await get_authenticated_user(DummyRequest())
    except Exception as exc:
        print('no-token', type(exc).__name__, getattr(exc, 'status_code', None), getattr(exc, 'detail', None))

    with patch('app.auth.supabase.auth.get_user', return_value=SimpleNamespace(user=SimpleNamespace(id='u1', email='student@example.com'))):
        user = await get_authenticated_user(DummyRequest({'authorization': 'Bearer valid-token'}))
        print('user-email', user.email)

asyncio.run(main())
