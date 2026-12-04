"""
/api/admin/submissions (0023): the reviewer's list of handed-in project files.

The route reads as the calling admin, so what it may see is the database's
business (the admin SELECT policy in 0023, proved in the schema tests). What is
pinned here is the route's own half: a non-admin never reaches the query, rows
come back newest first with the learner's name beside them, and the list pages.
"""

from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.routes import admin as routes

ADMIN = SimpleNamespace(id="a-1", email="admin@example.com", token="t")


class Request:
    headers = {"authorization": "Bearer t"}


class FakeQuery:
    def __init__(self, table, rows, log):
        self.table_name, self.rows, self.log = table, rows, log

    def select(self, *_args, **_kwargs): return self
    def order(self, column, desc=False):
        self.log.append(("order", self.table_name, column, desc))
        return self
    def range(self, start, end):
        self.log.append(("range", start, end))
        return self
    def in_(self, column, values):
        self.log.append(("in", self.table_name, column, sorted(values)))
        return self

    def execute(self):
        return SimpleNamespace(data=self.rows, count=len(self.rows))


class FakeDb:
    def __init__(self, tables):
        self.tables, self.log = tables, []

    def table(self, name):
        return FakeQuery(name, self.tables.get(name, []), self.log)


ROWS = [
    {"id": "s-2", "user_id": "u-2", "title": "QAOA", "note": None, "file_path": "u-2/x/q.pdf",
     "file_name": "q.pdf", "file_size": 10, "mime_type": "application/pdf", "created_at": "2026-12-03T10:00:00Z"},
    {"id": "s-1", "user_id": "u-1", "title": "Grover", "note": "v2", "file_path": "u-1/y/g.zip",
     "file_name": "g.zip", "file_size": 20, "mime_type": "application/zip", "created_at": "2026-12-02T10:00:00Z"},
]
PROFILES = [{"id": "u-1", "full_name": "Nirisha", "email": "n@example.com"}]


def test_a_non_admin_never_reaches_the_query():
    db = FakeDb({"project_submissions": ROWS})
    refuse = HTTPException(status_code=403, detail="Admins only")
    with patch.object(routes, "require_admin", side_effect=refuse), \
         patch.object(routes, "user_db", return_value=db):
        with pytest.raises(HTTPException) as err:
            routes.list_submissions(Request(), limit=50, offset=0)
    assert err.value.status_code == 403
    assert db.log == []


def test_rows_come_newest_first_with_the_learners_name_and_page():
    db = FakeDb({"project_submissions": ROWS, "profiles": PROFILES})
    with patch.object(routes, "require_admin", return_value=ADMIN), \
         patch.object(routes, "user_db", return_value=db):
        out = routes.list_submissions(Request(), limit=10, offset=20)

    assert ("order", "project_submissions", "created_at", True) in db.log
    assert ("range", 20, 29) in db.log
    assert ("in", "profiles", "id", ["u-1", "u-2"]) in db.log
    by_id = {row["id"]: row for row in out["submissions"]}
    assert by_id["s-1"]["name"] == "Nirisha"
    assert by_id["s-1"]["email"] == "n@example.com"
    # A learner with no profile row still appears, unnamed, rather than vanishing.
    assert by_id["s-2"]["name"] is None
    assert out["total"] == 2


def test_an_empty_list_asks_nothing_about_profiles():
    db = FakeDb({"project_submissions": []})
    with patch.object(routes, "require_admin", return_value=ADMIN), \
         patch.object(routes, "user_db", return_value=db):
        out = routes.list_submissions(Request(), limit=50, offset=0)
    assert out["submissions"] == []
    assert not any(entry[0] == "in" for entry in db.log)
