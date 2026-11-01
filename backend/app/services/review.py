"""
Spaced retrieval for the "Daily Five".

Pure functions only: what a lesson's review questions are, how to grade one,
and when to ask it again. The route owns the database; this module owns the
rules, so the test can pin them without a fake client.

The schedule is a fixed ladder, not SM-2. SM-2 tunes an "ease" per card from
a five-point self-rating, and a graded answer (a click, a circuit, a number)
gives one bit. With one
bit the ladder is what SM-2 collapses to anyway: right moves you one rung up,
wrong sends you back to the bottom.
"""

import math
from datetime import datetime, timedelta, timezone

from app.services.circuit_grader import CircuitError, fidelity
from app.services.lesson_content import load_lesson
from app.services.lesson_index import completes_by_exploring

# Days until the next ask: the first correct answer earns INTERVALS[0], the
# next INTERVALS[1], and so on; the top rung holds.
INTERVALS = (1, 3, 7, 14, 30, 60)
DAILY_COUNT = 5

# The day's reward for clearing the queue (0017): 3 credits for each question
# answered and 1 more for each one right, counted up to the day's limit. A
# full Daily Five pays 15 to 20, a full Daily Ten 30 to 40, and a day with
# fewer questions due pays for the ones there were. Cut from 15 and 5 with
# the 0021 prices: at 500 credits a course, the old rate earned a course a
# week for clicking review questions.
REWARD_PER_ANSWER = 3
REWARD_PER_CORRECT = 1


def reward_for(answered, correct, limit):
    answered = min(answered, limit)
    correct = min(correct, answered)
    return REWARD_PER_ANSWER * answered + REWARD_PER_CORRECT * correct


def review_questions(lesson_id):
    """The gradable questions of a lesson, or [] for a lesson with no quiz."""
    if completes_by_exploring(lesson_id):
        return []
    try:
        lesson = load_lesson(lesson_id)
    except Exception:
        return []
    return list(lesson.get("quiz") or [])


# ── Drills ────────────────────────────────────────────────────────────────
#
# A quiz item may carry a `drill`: the same idea asked as something to do
# rather than something to pick (build a state, work out a number, put steps
# in order). Review serves the drill when there is one and the multiple choice
# when there is not; the lesson's own knowledge check always stays multiple
# choice. The drill rides on its quiz item's index, so the review row, its
# streak and the certificate's mastery count are the same row either way, and
# a lesson gaining a drill moves nobody's schedule.
#
# Each type lists the fields the reader may see; everything else (target,
# solution, answer, correctOrder, tolerance, explanation) stays on the server,
# exactly as the quiz's answers do.

DRILL_PUBLIC = {
    "circuit": ("prompt", "numQubits", "gates"),
    "numeric": ("prompt", "unit"),
    "order": ("prompt", "steps"),
}

# The fidelity a built circuit needs, the same bar as the sandbox challenges
# (PASS_FIDELITY in lib/quantum/challenges.js).
PASS_FIDELITY = 0.999


class MalformedAnswer(ValueError):
    """An answer of the wrong shape for its question. Refused, not graded."""


def drill_of(question):
    drill = question.get("drill")
    return drill if isinstance(drill, dict) and drill.get("type") in DRILL_PUBLIC else None


def public_question(lesson_id, q_index, question):
    """The question as the client sees it: no answer, no explanation."""
    drill = drill_of(question)
    if drill:
        return {
            "lesson_id": lesson_id,
            "q_index": q_index,
            "kind": drill["type"],
            **{k: drill[k] for k in DRILL_PUBLIC[drill["type"]] if k in drill},
        }
    return {
        "lesson_id": lesson_id,
        "q_index": q_index,
        "kind": "mcq",
        "question": question["question"],
        "options": list(question["options"]),
    }


def solution_circuit(drill):
    """A circuit drill's reference solution as a sandbox circuit, one gate per column."""
    n = drill["numQubits"]
    return {
        "numQubits": n,
        "inits": ["|0>"] * n,
        "gates": [{**g, "column": i} for i, g in enumerate(drill.get("solution") or [])],
    }


def describe_solution(drill):
    """'H on q0, then CX from q0 to q1': what the result shows after a circuit drill."""
    parts = []
    for g in drill.get("solution") or []:
        controls, targets = g.get("controls") or [], g.get("targets") or []
        if controls:
            parts.append(f"{g['type']} from q{controls[0]} to q{targets[0]}")
        else:
            parts.append(f"{g['type']} on q{targets[0]}")
    return ", then ".join(parts)


def _grade_circuit(drill, answer):
    if not isinstance(answer, dict):
        raise MalformedAnswer("A circuit drill is answered with a circuit.")
    n = drill["numQubits"]
    # Every wire starts in |0>, whatever the client sent: the canvas can set a
    # starting state, and starting in the target is not building it.
    circuit = {**answer, "inits": ["|0>"] * n}
    try:
        fid = fidelity(circuit, n, drill["target"])
    except CircuitError as err:
        raise MalformedAnswer(str(err)) from err
    return fid >= PASS_FIDELITY, {"fidelity": round(fid, 4), "solution": describe_solution(drill)}


def _grade_numeric(drill, answer):
    if isinstance(answer, bool):
        raise MalformedAnswer("A number drill is answered with a number.")
    try:
        value = float(str(answer).strip())
    except ValueError as err:
        raise MalformedAnswer("A number drill is answered with a number.") from err
    if not math.isfinite(value):
        raise MalformedAnswer("A number drill is answered with a number.")
    correct = abs(value - drill["answer"]) <= drill.get("tolerance", 0.01)
    return correct, {"solution": drill["answer"]}


def _grade_order(drill, answer):
    ids = sorted(s["id"] for s in drill["steps"])
    if not isinstance(answer, list) or sorted(map(str, answer)) != ids:
        raise MalformedAnswer("An order drill is answered with every step, once each.")
    return list(answer) == drill["correctOrder"], {"solution": list(drill["correctOrder"])}


_GRADERS = {"circuit": _grade_circuit, "numeric": _grade_numeric, "order": _grade_order}


def grade_option(question, option):
    """The multiple choice check, and the only one the lesson's knowledge check
    uses (routes/progress.py): a drill is how review asks, never how a lesson
    completes."""
    return option == question["answer"]


def grade(question, answer):
    """(correct, reveal) for one answer: `reveal` is what the reader sees afterwards.

    Raises MalformedAnswer for an answer of the wrong shape, which the route
    refuses rather than marks wrong: a client bug must not reset a streak.
    """
    drill = drill_of(question)
    if drill:
        correct, reveal = _GRADERS[drill["type"]](drill, answer)
        return correct, {**reveal, "explanation": drill.get("explanation", "")}
    if not isinstance(answer, str):
        raise MalformedAnswer("A multiple choice question is answered with an option.")
    return grade_option(question, answer), {
        "answer": question["answer"],
        "explanation": question.get("explanation", ""),
    }


def reschedule(row, correct, now=None):
    """The row's new schedule after one answer.

    `row` needs `streak`, `seen`, `correct`; the result is the columns to write.
    """
    now = now or datetime.now(timezone.utc)
    streak = row["streak"] + 1 if correct else 0
    interval = INTERVALS[min(streak - 1, len(INTERVALS) - 1)] if correct else 1
    return {
        "streak": streak,
        "interval_days": interval,
        "due_at": (now + timedelta(days=interval)).isoformat(),
        "seen": row["seen"] + 1,
        "correct": row["correct"] + (1 if correct else 0),
    }
