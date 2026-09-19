"""
Did this code answer compute its output, or print it?

A contest code question is graded by stdout, and `print("00 11")` matches as
well as the real program. The deterministic grader cannot tell them apart;
this is the one place a semantic judgment is needed, so it asks TypeSafe's
System One model (Jev) one yes/no question and hands back a probability.

Code owns the policy. `verdict()` turns the probability into one of three
words and the grader decides what each is worth:

  genuine     >= REVIEW_HIGH     full marks
  review      in between         full marks, flagged for an admin to look at
  hardcoded   <  REVIEW_LOW      half marks, no speed bonus

No key, a network error, a slow answer: `None`, and the grader treats the
answer as genuine. A ranking must never depend on a third party being up.
"""

import logging
import os

import httpx

logger = logging.getLogger(__name__)

TYPESAFE_API = os.getenv("TYPESAFE_API", "https://api.typesafe.ai/v1/systemone")
MODEL = "jev-latest"
REVIEW_LOW = 0.35
REVIEW_HIGH = 0.65
TIMEOUT = 8.0

QUESTION = {
    "type": "noul",
    "instructions": (
        "Does `submitted_code` compute the printed output from the quantum circuit or data "
        "it builds, as `prompt` asks, rather than printing `expected_output` (or an "
        "equivalent literal) directly or after a cosmetic detour?"
    ),
    "criteria": {
        "true": (
            "The printed value is derived from the program's own computation: a simulation, "
            "probabilities, a state vector, arithmetic on those results."
        ),
        "false": (
            "The output is a string or list literal that happens to equal the expected answer, "
            "or is looked up from a hard-coded table, regardless of the circuit built above it."
        ),
    },
}


def enabled() -> bool:
    return bool(os.getenv("TYPESAFE_API_KEY"))


async def genuine_probability(question: dict, code: str) -> float | None:
    """P(the program computed its answer), or None when the check cannot run."""
    if not enabled() or not code:
        return None
    state = {
        "prompt": question.get("prompt", ""),
        "starter_code": question.get("starterCode", ""),
        "expected_output": question.get("expectedOutput", ""),
        "submitted_code": code[:20_000],
    }
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            res = await client.post(
                TYPESAFE_API,
                headers={"Authorization": f"Bearer {os.getenv('TYPESAFE_API_KEY')}"},
                json={"model": MODEL, "state": state, "questions": {"genuine": QUESTION}},
            )
            res.raise_for_status()
            value = res.json()["answers"]["genuine"]["noul"]
            return max(0.0, min(1.0, float(value)))
    except Exception:  # noqa: BLE001 - see the module docstring
        logger.warning("Approach check unavailable", exc_info=True)
        return None


def verdict(probability: float | None) -> str | None:
    if probability is None:
        return None
    if probability < REVIEW_LOW:
        return "hardcoded"
    if probability < REVIEW_HIGH:
        return "review"
    return "genuine"
