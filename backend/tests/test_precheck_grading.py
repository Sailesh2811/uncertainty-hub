"""Submit reuses a background run for unchanged code and runs changed code."""

import asyncio
from unittest.mock import patch

from app.routes.contests import grade_session
from app.services.assessment_content import load_test, question_map
from app.services.precheck import fingerprint

TEST_ID = "superposition-basics"
CONTEST = {"slug": "t", "test_id": TEST_ID, "pass_mark": 0.7}


def _code_question():
    return next(q for q in question_map(load_test(TEST_ID)).values() if q["type"] == "code")


def test_cached_run_is_reused_and_the_pool_is_not_touched():
    q = _code_question()
    code = "print('x')"
    session = {"question_ids": [q["id"]],
               "precheck": {q["id"]: {"hash": fingerprint(code), "at": "2026-09-20T12:00:00+00:00",
                                       "stdout": q["expectedOutput"], "error": None, "approach": "genuine", "approach_p": 0.9}}}

    async def boom(_answer):
        raise AssertionError("the pool must not run cached code")

    async def no_check(_q, _c):
        raise AssertionError("a cached approach verdict must not be re-asked")

    with patch("app.routes.contests._run_code_answer", boom),          patch("app.routes.contests.genuine_probability", no_check):
        graded = asyncio.run(grade_session(CONTEST, session, {q["id"]: {"code": code}}))
    verdict = graded["detail"][q["id"]]
    assert verdict["correct"] and verdict["approach"] == "genuine"


def test_changed_code_runs_fresh():
    q = _code_question()
    session = {"question_ids": [q["id"]],
               "precheck": {q["id"]: {"hash": fingerprint("old"), "at": "2026-09-20T12:00:00+00:00", "stdout": "old", "error": None}}}
    calls = []

    async def run(_answer):
        calls.append(1)
        return q["expectedOutput"], None

    async def no_check(_q, _c):
        return None

    with patch("app.routes.contests._run_code_answer", run), patch("app.routes.contests.genuine_probability", no_check):
        graded = asyncio.run(grade_session(CONTEST, session, {q["id"]: {"code": "new"}}))
    assert calls == [1] and graded["detail"][q["id"]]["correct"]
