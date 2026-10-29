"""
The programs printed in the OpenQASM and Qiskit chapter print what the chapter
says they print.

frontend/src/lib/programming/qasmListings.json holds each program the chapter
shows beside its output. This test runs every one in the real sandboxed worker
and compares. A listing that uses a seeded simulator (`seeded`) is held to the
same outcome labels and total shot count rather than the exact counts, because
a new qiskit-aer release may draw a different sequence from the same seed; the
chapter says the counts are one run's.
"""

import json
import re
import tempfile
from pathlib import Path

import pytest

from app.services import executor_worker as worker

LISTINGS = Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "programming" / "qasmListings.json"
DATA = json.loads(LISTINGS.read_text(encoding="utf-8"))


def _shape(text):
    """Outcome labels and the total of the numbers after them, for a seeded run."""
    labels = sorted(set(re.findall(r"'([01]+)'", text)))
    total = sum(int(n) for n in re.findall(r"'[01]+': (\d+)", text))
    return labels, total


@pytest.mark.parametrize("key", sorted(DATA))
def test_listing_prints_what_the_chapter_shows(key):
    item = DATA[key]
    result = worker.execute_code(item["code"], tempfile.mkdtemp())
    assert result["success"], f"{key} raised:\n{result['stderr']}"
    got = result["stdout"].rstrip("\n")
    want = item["output"].rstrip("\n")
    if item.get("seeded"):
        assert _shape(got) == _shape(want), f"{key}: outcomes changed\n{got}"
        assert len(got.splitlines()) == len(want.splitlines()), f"{key}: line count changed\n{got}"
    else:
        assert got == want, f"{key}: output changed\nwant:\n{want}\ngot:\n{got}"
