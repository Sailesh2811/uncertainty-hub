"""
Server-side grading: the circuit transcription and the answer-key strip.

Two properties, both of which fail silently if they break:

  * circuit_grader.py is a hand transcription of lib/quantum/simulator.js. If
    the two drift, a contest marks a correct circuit wrong and the only symptom
    is a participant who swears they built a Bell pair. The circuits below are
    the ones the frontend's own challenge tests score, with the same expected
    fidelities.

  * public_question() must remove every trace of the answer. If it misses one,
    the contest works perfectly and anyone who opens devtools wins it.
"""

import json
import math

import pytest

from app.services import assessment_content as content
from app.services.circuit_grader import CircuitError, fidelity, score_circuit_answer, simulate

R2 = math.sqrt(0.5)


def gate(kind, targets, controls=(), column=0, params=None):
    g = {"type": kind, "targets": list(targets), "controls": list(controls), "column": column}
    if params is not None:
        g["params"] = params
    return g


def circuit(n, *gates):
    return {"numQubits": n, "gates": list(gates), "inits": ["|0>"] * n}


BELL = {"00": [R2, 0], "11": [R2, 0]}


# ── the transcription ──────────────────────────────────────────────────────

def test_hadamard_makes_plus():
    assert fidelity(circuit(1, gate("H", [0])), 1, {"0": [R2, 0], "1": [R2, 0]}) == pytest.approx(1.0)


def test_bell_pair_scores_one():
    c = circuit(2, gate("H", [0], column=0), gate("CX", [1], [0], column=1))
    assert fidelity(c, 2, BELL) == pytest.approx(1.0)


def test_column_order_is_what_decides_execution_not_list_order():
    # Listed backwards, placed forwards. The canvas reads columns; so must this.
    c = circuit(2, gate("CX", [1], [0], column=1), gate("H", [0], column=0))
    assert fidelity(c, 2, BELL) == pytest.approx(1.0)


def test_little_endian_labels_match_the_frontend():
    # X on qubit 0 of two is |01>, qubit 0 rightmost. Getting this backwards is
    # the most likely transcription bug and it would fail every 2-qubit target.
    assert fidelity(circuit(2, gate("X", [0])), 2, {"01": [1, 0]}) == pytest.approx(1.0)
    assert fidelity(circuit(2, gate("X", [0])), 2, {"10": [1, 0]}) == pytest.approx(0.0)


def test_relative_phase_is_graded_but_global_phase_is_not():
    minus = {"0": [R2, 0], "1": [-R2, 0]}
    # H then Z is |->.
    assert fidelity(circuit(1, gate("H", [0]), gate("Z", [0], column=1)), 1, minus) == pytest.approx(1.0)
    # |+> is not |->, though the probabilities are identical. Scoring on
    # probabilities would mark this correct.
    assert fidelity(circuit(1, gate("H", [0])), 1, minus) == pytest.approx(0.0)
    # Y|0> = i|1>: same state as |1> up to a global phase, so it scores 1.
    assert fidelity(circuit(1, gate("Y", [0])), 1, {"1": [1, 0]}) == pytest.approx(1.0)


def test_rotations_match_the_frontend_convention():
    # RY(pi/2)|0> = |+>, exactly as gates.js documents.
    c = circuit(1, gate("RY", [0], params=[math.pi / 2]))
    assert fidelity(c, 1, {"0": [R2, 0], "1": [R2, 0]}) == pytest.approx(1.0)


def test_ghz_via_two_cnots():
    c = circuit(3, gate("H", [0]), gate("CX", [1], [0], column=1), gate("CX", [2], [0], column=2))
    assert fidelity(c, 3, {"000": [R2, 0], "111": [R2, 0]}) == pytest.approx(1.0)


def test_swap_and_toffoli():
    swapped = circuit(2, gate("X", [0]), gate("SWAP", [0, 1], column=1))
    assert fidelity(swapped, 2, {"10": [1, 0]}) == pytest.approx(1.0)
    toff = circuit(3, gate("X", [0]), gate("X", [1]), gate("CCX", [2], [0, 1], column=1))
    assert fidelity(toff, 3, {"111": [1, 0]}) == pytest.approx(1.0)


def test_a_trailing_measure_does_not_turn_a_correct_answer_into_a_coin_flip():
    c = circuit(2, gate("H", [0]), gate("CX", [1], [0], column=1),
                gate("MEASURE", [0], column=2), gate("MEASURE", [1], column=2))
    assert fidelity(c, 2, BELL) == pytest.approx(1.0)


def test_init_presets_are_honoured():
    c = {"numQubits": 1, "gates": [], "inits": ["|+>"]}
    assert fidelity(c, 1, {"0": [R2, 0], "1": [R2, 0]}) == pytest.approx(1.0)


def test_the_wrong_width_is_zero_not_a_near_miss():
    assert fidelity(circuit(3, gate("H", [0])), 2, BELL) == 0.0


# ── refusing what the sandbox cannot build ─────────────────────────────────

def test_a_wire_off_the_register_is_refused():
    with pytest.raises(CircuitError):
        simulate(circuit(2, gate("X", [5])))


def test_an_absurd_width_is_refused_before_allocating():
    with pytest.raises(CircuitError):
        simulate({"numQubits": 40, "gates": []})


def test_a_malformed_answer_scores_zero_with_a_reason_instead_of_raising():
    score, error = score_circuit_answer({"numQubits": 2, "target": BELL}, {"numQubits": 2, "gates": [gate("X", [9])]})
    assert score == 0.0 and "wire 9" in error
    score, error = score_circuit_answer({"numQubits": 2, "target": BELL}, "not a circuit")
    assert score == 0.0 and error


# ── the answer key stays on the server ─────────────────────────────────────

def all_questions():
    for summary in content.test_summaries():
        for question in content.load_test(summary["id"])["questions"]:
            yield summary["id"], question


def test_every_shipped_test_loads_and_has_questions():
    summaries = content.test_summaries()
    assert summaries, "backend/content/assessments/ is empty"
    for summary in summaries:
        assert summary["question_count"] > 0


@pytest.mark.parametrize("test_id,question", list(all_questions()), ids=lambda v: v if isinstance(v, str) else v.get("id"))
def test_public_question_carries_no_trace_of_the_answer(test_id, question):
    public = content.public_question(question)
    blob = json.dumps(public)
    for secret in content.SECRET_FIELDS:
        assert secret not in public, f"{test_id}/{question['id']} leaks `{secret}`"
    for option in public.get("options") or []:
        for secret in content.SECRET_OPTION_FIELDS:
            assert secret not in option, f"{test_id}/{question['id']} option leaks `{secret}`"
    if question.get("type") == "code":
        # The expected output must not be sitting in the starter code either.
        # A TODO comment that spells out the answer ("# e.g. '00, 11'") is a
        # leak the field strip cannot see.
        expected = str(question.get("expectedOutput", "")).strip()
        assert f"'{expected}'" not in public.get("starterCode", ""), (
            f"{test_id}/{question['id']} starter code quotes the expected output"
        )
    assert "correctOptionId" not in blob


def test_public_question_does_not_mutate_the_cached_key():
    _, question = next(all_questions())
    before = json.dumps(question, sort_keys=True)
    content.public_question(question)
    assert json.dumps(question, sort_keys=True) == before


@pytest.mark.parametrize("test_id,question", list(all_questions()), ids=lambda v: v if isinstance(v, str) else v.get("id"))
def test_every_circuit_question_is_solvable_by_the_server(test_id, question):
    """Each circuit target must be a normalised state, or no answer can reach 0.99."""
    if question.get("type") != "circuit":
        return
    norm = sum(float(re) ** 2 + float(im) ** 2 for re, im in question["target"].values())
    assert norm == pytest.approx(1.0, abs=1e-9), f"{test_id}/{question['id']} target is not normalised"


# ── grading per type ───────────────────────────────────────────────────────

def test_mcq_grading():
    q = {"correctOptionId": "b"}
    assert content.grade_mcq(q, "b")[0] is True
    assert content.grade_mcq(q, "a")[0] is False
    assert content.grade_mcq(q, None)[0] is False
    assert content.grade_mcq(q, {"b": True})[0] is False


def test_code_grading_trims_but_is_otherwise_exact():
    q = {"expectedOutput": "0.5"}
    assert content.grade_code(q, "0.5\n")[0] is True
    assert content.grade_code(q, "0.50")[0] is False
    assert content.grade_code(q, None)[0] is False


def test_code_grading_never_passes_an_empty_expectation():
    # A question with no expected output would otherwise be passed by printing
    # nothing, i.e. by every program that crashed.
    assert content.grade_code({"expectedOutput": ""}, "")[0] is False


def test_circuit_grading_uses_the_sandbox_bar():
    assert content.grade_circuit({}, 0.995)[0] is True
    assert content.grade_circuit({}, 0.98)[0] is False
