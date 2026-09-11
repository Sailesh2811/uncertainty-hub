"""
Assessment tests, and the answer key that must not reach the browser.

WHY THERE IS A SERVER-SIDE COPY AT ALL
--------------------------------------
Practice mode grades in the browser against `frontend/src/lib/assessment/tests.js`,
which ships the correct answers with the build. That is a deliberate trade and
it is fine for practice: the only thing a learner cheats by reading the bundle
is their own revision.

A contest is a different contract. The score decides a ranking, so the key has
to live somewhere the participant cannot read. `backend/content/assessments/`
is the canonical copy, and it is the one a contest is graded against. The
frontend roster is kept in step by `npm run check:assessments`, which compares
ids, question ids and correct answers across the two — the guard exists because
the failure it catches (a question whose two copies disagree) is invisible
until somebody loses a contest to it.

Read once per process, like lesson_content.py and for the same reason: the
folder ships with the image and cannot change under a running server.

WHAT `public_question` STRIPS, AND WHY EACH ONE
----------------------------------------------
  correctOptionId   the answer to an mcq
  expectedOutput    the answer to a code question (a string to print)
  explanation       usually names the answer in the first sentence
  target            the amplitudes a circuit question scores against; handing
                    these over is handing over the circuit

`par`, `numQubits`, `starterCode` and the prompt stay: they are what the
question *is*, and a participant cannot answer without them.
"""

import json
import logging
import os
from functools import lru_cache
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)

ASSESSMENT_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "content", "assessments")

# The same 0.70 the rest of the app uses. A contest may override it per contest
# (contests.pass_mark); this is what a test defaults to.
PASS_MARK = 0.70

# Fidelity at which a circuit answer counts as correct. Mirrors PASS_FIDELITY in
# frontend/src/lib/quantum/challenges.js — the two must agree, or a circuit that
# the runner drew as solved would be graded wrong.
PASS_FIDELITY = 0.99

# Fields removed from every question before it is sent to a contest participant.
SECRET_FIELDS = ("correctOptionId", "expectedOutput", "explanation", "target")

# Fields removed from an mcq option. `state` is the amplitude preview the
# practice runner simulates when an option is highlighted; in a contest it is
# withheld because an option whose preview matches the prompt is the answer.
SECRET_OPTION_FIELDS = ("state",)


@lru_cache(maxsize=1)
def _test_paths() -> Dict[str, str]:
    """Map test id -> absolute path, built once by scanning the folder."""
    index: Dict[str, str] = {}
    try:
        names = sorted(os.listdir(ASSESSMENT_PATH))
    except OSError:
        logger.warning("Assessment content folder missing: %s", ASSESSMENT_PATH)
        return index
    for name in names:
        if name.endswith(".json"):
            index[name[: -len(".json")]] = os.path.join(ASSESSMENT_PATH, name)
    return index


@lru_cache(maxsize=None)
def load_test(test_id: str) -> dict:
    """The parsed JSON for one test, answer key included.

    Raises FileNotFoundError for an unknown id. Callers get the cached object
    itself and must not mutate it — see the note in lesson_content.py.
    """
    path = _test_paths().get(test_id)
    if path is None:
        raise FileNotFoundError(f"{test_id}.json not found in {ASSESSMENT_PATH}")
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


@lru_cache(maxsize=1)
def test_summaries() -> List[dict]:
    """Every test as { id, title, level, summary, question_count, types }.

    This is what the admin's contest form picks from, so it carries the counts
    an admin needs to set `question_count` sensibly and the question types they
    need to know a code question will be run for real.
    """
    out = []
    for test_id in sorted(_test_paths()):
        test = load_test(test_id)
        questions = test.get("questions") or []
        out.append({
            "id": test.get("id", test_id),
            "title": test.get("title", test_id),
            "level": test.get("level"),
            "summary": test.get("summary"),
            "question_count": len(questions),
            "types": sorted({q.get("type") for q in questions if q.get("type")}),
        })
    return out


def question_map(test: dict) -> Dict[str, dict]:
    """Questions of a test, keyed by id."""
    return {q["id"]: q for q in test.get("questions") or [] if q.get("id")}


def public_question(question: dict) -> dict:
    """One question with every trace of its answer removed.

    Built as a new dict rather than by deleting from a copy so that a field
    added to the content later is *kept* by default and has to be considered,
    rather than silently leaking because nobody remembered to add it to the
    strip list. The one thing that is rebuilt rather than copied is `options`,
    which carries its own secrets.
    """
    out = {k: v for k, v in question.items() if k not in SECRET_FIELDS}
    if question.get("type") == "mcq":
        out["options"] = [
            {k: v for k, v in option.items() if k not in SECRET_OPTION_FIELDS}
            for option in question.get("options") or []
        ]
    return out


# ── grading ────────────────────────────────────────────────────────────────
# One function per question type, each returning (correct, detail). `detail` is
# whatever is worth showing on the review screen and worth keeping for a
# dispute; it never contains the answer for a question the participant got
# wrong, because the whole detail blob is handed back once results are
# released.


def grade_mcq(question: dict, answer: Any) -> Tuple[bool, dict]:
    chosen = answer if isinstance(answer, str) else None
    return (chosen is not None and chosen == question.get("correctOptionId"),
            {"chosen": chosen})


def grade_code(question: dict, stdout: Optional[str]) -> Tuple[bool, dict]:
    """Compare the *server's* stdout for the submitted program to the expected.

    `stdout` is what the executor produced from the code this participant
    submitted, not anything the browser claimed. Trimmed on both sides, which is
    the same comparison the practice runner makes: a trailing newline is not a
    wrong answer.
    """
    expected = str(question.get("expectedOutput", "")).strip()
    actual = (stdout or "").strip()
    return actual == expected and expected != "", {"stdout": actual}


def grade_circuit(question: dict, fidelity: float) -> Tuple[bool, dict]:
    """A circuit answer is correct at PASS_FIDELITY, the same bar the sandbox uses."""
    value = max(0.0, min(1.0, float(fidelity)))
    return value >= PASS_FIDELITY, {"fidelity": round(value, 6)}
