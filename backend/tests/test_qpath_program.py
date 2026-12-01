"""
The program Q-Path chapter 23 opens in the Compiler runs, and prints what the
chapter says it prints.

`frontend/src/lib/qpathProgram.js` holds the program as one string,
BELL_PROGRAM: a Bell pair measured over 1,024 seeded shots on AerSimulator,
printing each label with its count. The chapter tells the reader the output
is two lines, 00 and 11, each near 512; this test reads the string out of the
JavaScript file (a regex, since the file is a module) and runs it in the real
sandboxed worker, as test_code_exercises.py runs every lesson exercise, so a
program that drifts from what the chapter promises fails here rather than in
front of a beginner on their first run.
"""

import re
import tempfile
from pathlib import Path

from app.services import executor_worker as worker

SOURCE = Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "qpathProgram.js"


def _program():
    text = SOURCE.read_text(encoding="utf-8")
    match = re.search(r"export const BELL_PROGRAM = `([^`]*)`", text)
    assert match, "BELL_PROGRAM is not a template literal in qpathProgram.js"
    return match.group(1)


def _counts(stdout):
    out = {}
    for line in stdout.strip().splitlines():
        label, count = line.split()
        out[label] = int(count)
    return out


def test_the_chapter_program_runs_and_prints_only_00_and_11():
    program = _program()
    assert "shots=1024" in program
    assert "seed_simulator=7" in program

    result = worker.execute_code(program, tempfile.mkdtemp())
    assert result["success"], f"the chapter's program raised\n{result['stderr']}"

    counts = _counts(result["stdout"])
    assert set(counts) == {"00", "11"}, f"the program printed {counts}"
    assert sum(counts.values()) == 1024
    for label, count in counts.items():
        assert 400 <= count <= 624, f"{label} came out {count} of 1024, far from half"


def test_the_program_text_is_the_bell_pair_the_chapter_describes():
    program = _program()
    assert "QuantumCircuit(2, 2)" in program
    assert "qc.h(0)\nqc.cx(0, 1)\nqc.measure([0, 1], [0, 1])" in program
    assert "for label in sorted(counts):\n    print(label, counts[label])" in program
    assert not re.search("[–—]", program)
