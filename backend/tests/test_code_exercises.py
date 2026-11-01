"""
Every code exercise in the corpus is solvable, and its starter is not already
solved.

The QTM 05 Programming lessons carry exercises in `simulation.exercises`
(frontend/src/lib/codeExercises.js): a starter, the strings a correct run
prints (`expect`, in order), and a reference `solution`. The browser checks a
reader's run against `expect`; this test runs each `solution` in the real
sandboxed worker and holds it to the same check, so an exercise nobody can
pass, or one whose expected output drifted from what the code prints, fails
here rather than in front of a learner. The starter must not pass, or the
exercise asks for nothing.
"""

import json
import tempfile
from pathlib import Path

import pytest

from app.services import executor_worker as worker

CONTENT = Path(__file__).resolve().parents[1] / "content"


def _exercises():
    out = []
    for path in sorted(CONTENT.glob("*/*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        sim = data.get("simulation") or {}
        for ex in sim.get("exercises") or []:
            out.append((data.get("id", path.stem), ex))
    return out


def _matches(stdout, expect):
    at = 0
    for want in expect:
        found = stdout.find(str(want), at)
        if found < 0:
            return False
        at = found + len(str(want))
    return True


def _run(code):
    return worker.execute_code(code, tempfile.mkdtemp())


EXERCISES = _exercises()


@pytest.mark.parametrize("lesson,ex", EXERCISES, ids=[f"{l}:{e.get('id')}" for l, e in EXERCISES])
def test_exercise_is_well_formed_solvable_and_not_pre_solved(lesson, ex):
    where = f"{lesson}:{ex.get('id')}"
    for key in ("id", "title", "task", "starter", "expect", "solution"):
        assert ex.get(key), f"{where}: missing {key}"
    assert isinstance(ex["expect"], list) and ex["expect"], f"{where}: expect is a non-empty list"

    solved = _run(ex["solution"])
    assert solved["success"], f"{where}: the solution raised\n{solved['stderr']}"
    assert _matches(solved["stdout"], ex["expect"]), (
        f"{where}: the solution's output does not contain {ex['expect']} in order\n{solved['stdout']}"
    )

    started = _run(ex["starter"])
    assert not (started["success"] and _matches(started["stdout"], ex["expect"])), (
        f"{where}: the starter already passes, so the exercise asks for nothing"
    )


def test_exercise_ids_are_unique_within_a_lesson():
    seen = {}
    for lesson, ex in EXERCISES:
        key = (lesson, ex.get("id"))
        assert key not in seen, f"{lesson}: exercise id {ex.get('id')} is used twice"
        seen[key] = True
