"""
Server-side scoring for a circuit question.

WHY THIS IS A SECOND SIMULATOR, AND WHAT THAT COSTS
---------------------------------------------------
`frontend/src/lib/quantum/simulator.js` already does this, and there is a
server-side simulator too (`app/simulator/stim_simulator.py`). Neither is
usable here:

  * the frontend one is the thing being checked. A contest graded by the code
    the participant is running is not graded at all.
  * stim_simulator speaks the lesson `operations` format and its Clifford path
    has no statevector at all. Translating a sandbox circuit into it, then back
    out to amplitudes, would be a conversion layer as long as this file, with a
    rounding story nobody could check by eye.

So this is a direct transcription of the JS statevector routine: same
little-endian convention (qubit q is bit q of the index), same gate set, same
execution order (column, then top wire), same fidelity formula. It is ~120
lines because the sandbox's gate set is eleven matrices and two special cases.

`circuit_grader.test`-equivalent coverage lives in
backend/tests/test_circuit_grader.py, which scores the same circuits the
frontend suite does and asserts the same fidelities. That test is what keeps
the transcription honest; without it the two would drift and the only symptom
would be a contest marking a correct Bell pair wrong.

MEASUREMENT IS IGNORED, DELIBERATELY. `scoreChallenge` in
lib/quantum/challenges.js passes `ignoreMeasurement: true`, because a collapsed
run is one sample and not the state being asked for. Grading has to make the
same call or a participant who left a Measure on the end of a correct circuit
would score a random 0 or 1.
"""

import cmath
import math
from typing import Any, Dict, List, Optional, Sequence, Tuple

# Caps. A circuit question declares its own width, and a submission wider than
# the question is already refused for being the wrong width — these bound what
# a malformed or hostile body can make this allocate before that check runs.
MAX_QUBITS = 12
MAX_GATES = 512

SQRT1_2 = math.sqrt(0.5)

# 2x2 matrices as ((a, b), (c, d)) of complex. Transcribed from
# frontend/src/lib/quantum/gates.js STATIC_MATRICES.
STATIC_MATRICES: Dict[str, Tuple[Tuple[complex, complex], Tuple[complex, complex]]] = {
    "H": ((SQRT1_2 + 0j, SQRT1_2 + 0j), (SQRT1_2 + 0j, -SQRT1_2 + 0j)),
    "X": ((0j, 1 + 0j), (1 + 0j, 0j)),
    "Y": ((0j, -1j), (1j, 0j)),
    "Z": ((1 + 0j, 0j), (0j, -1 + 0j)),
    "S": ((1 + 0j, 0j), (0j, 1j)),
    "Sdg": ((1 + 0j, 0j), (0j, -1j)),
    "T": ((1 + 0j, 0j), (0j, cmath.exp(1j * math.pi / 4))),
    "Tdg": ((1 + 0j, 0j), (0j, cmath.exp(-1j * math.pi / 4))),
    "I": ((1 + 0j, 0j), (0j, 1 + 0j)),
}

# Per-qubit initial amplitudes (a0, a1), from INIT_PRESETS.
INIT_PRESETS: Dict[str, Tuple[complex, complex]] = {
    "|0>": (1 + 0j, 0j),
    "|1>": (0j, 1 + 0j),
    "|+>": (SQRT1_2 + 0j, SQRT1_2 + 0j),
    "|->": (SQRT1_2 + 0j, -SQRT1_2 + 0j),
    "|i>": (SQRT1_2 + 0j, SQRT1_2 * 1j),
    "|-i>": (SQRT1_2 + 0j, -SQRT1_2 * 1j),
}


class CircuitError(ValueError):
    """A submitted circuit this module refuses to simulate."""


def _rotation(kind: str, theta: float):
    co = math.cos(theta / 2)
    si = math.sin(theta / 2)
    if kind == "RX":
        return ((co + 0j, -si * 1j), (-si * 1j, co + 0j))
    if kind == "RY":
        return ((co + 0j, -si + 0j), (si + 0j, co + 0j))
    return ((complex(co, -si), 0j), (0j, complex(co, si)))  # RZ


def _phase(theta: float):
    return ((1 + 0j, 0j), (0j, cmath.exp(1j * theta)))


def _matrix_for(gate: dict):
    kind = gate.get("type")
    params = gate.get("params") or []
    first = float(params[0]) if params and isinstance(params[0], (int, float)) else math.pi / 2
    if kind in ("RX", "RY", "RZ"):
        return _rotation(kind, first)
    if kind == "CP":
        return _phase(first)
    if kind in ("CX", "CCX"):
        return STATIC_MATRICES["X"]
    if kind == "CY":
        return STATIC_MATRICES["Y"]
    if kind == "CZ":
        return STATIC_MATRICES["Z"]
    return STATIC_MATRICES.get(kind, STATIC_MATRICES["I"])


def _apply_controlled(state: List[complex], matrix, target: int, controls: Sequence[int]) -> None:
    dim = len(state)
    t_bit = 1 << target
    control_mask = 0
    for c in controls:
        control_mask |= 1 << c

    (m00, m01), (m10, m11) = matrix

    for i in range(dim):
        if i & t_bit:
            continue
        if (i & control_mask) != control_mask:
            continue
        j = i | t_bit
        a0 = state[i]
        a1 = state[j]
        state[i] = m00 * a0 + m01 * a1
        state[j] = m10 * a0 + m11 * a1


def _apply_swap(state: List[complex], a: int, b: int) -> None:
    dim = len(state)
    a_bit = 1 << a
    b_bit = 1 << b
    for i in range(dim):
        if not (i & a_bit) or (i & b_bit):
            continue
        j = (i & ~a_bit) | b_bit
        state[i], state[j] = state[j], state[i]


def _wires(gate: dict) -> List[int]:
    return list(gate.get("targets") or []) + list(gate.get("controls") or [])


def _ordered(gates: List[dict]) -> List[dict]:
    """Column first, then top wire — the order the canvas reads in."""
    def key(gate):
        wires = _wires(gate)
        return (gate.get("column") or 0, min(wires) if wires else 0)
    return sorted(gates, key=key)


def simulate(circuit: dict) -> List[complex]:
    """The statevector a sandbox circuit produces, measurement ignored.

    Raises CircuitError for anything outside the shape the sandbox can build:
    a wire index off the register, a width past MAX_QUBITS, a gate list past
    MAX_GATES. A refusal is the right answer to a malformed submission — the
    alternative is grading a circuit that does not exist.
    """
    num_qubits = circuit.get("numQubits")
    if not isinstance(num_qubits, int) or not 1 <= num_qubits <= MAX_QUBITS:
        raise CircuitError(f"Circuit width must be 1..{MAX_QUBITS}.")

    gates = circuit.get("gates") or []
    if not isinstance(gates, list) or len(gates) > MAX_GATES:
        raise CircuitError(f"A circuit may hold at most {MAX_GATES} gates.")

    inits = circuit.get("inits") or []
    presets = [
        INIT_PRESETS.get(inits[q] if q < len(inits) else "|0>", INIT_PRESETS["|0>"])
        for q in range(num_qubits)
    ]

    # Tensor product of the per-qubit presets, exactly as buildInitialState does.
    dim = 1 << num_qubits
    state = [1 + 0j] * dim
    for i in range(dim):
        amp = 1 + 0j
        for q in range(num_qubits):
            amp *= presets[q][(i >> q) & 1]
        state[i] = amp

    for gate in _ordered([g for g in gates if isinstance(g, dict)]):
        kind = gate.get("type")
        # MEASURE is skipped, not simulated. See the module docstring.
        if kind in ("BARRIER", "I", "MEASURE", None):
            continue

        targets = [t for t in (gate.get("targets") or []) if isinstance(t, int)]
        controls = [c for c in (gate.get("controls") or []) if isinstance(c, int)]
        for wire in targets + controls:
            if not 0 <= wire < num_qubits:
                raise CircuitError(f"Gate {kind} names wire {wire}, which is off a {num_qubits}-qubit register.")
        if not targets:
            raise CircuitError(f"Gate {kind} has no target.")

        # A conditional gate reads the classical register, which measurement
        # never wrote because measurement was skipped. The frontend's own
        # ignoreMeasurement path reaches the same conclusion: with nothing
        # written, no clause matches and the gate does not fire.
        if gate.get("condition"):
            continue

        if kind == "SWAP":
            if len(targets) < 2:
                raise CircuitError("SWAP needs two targets.")
            _apply_swap(state, targets[0], targets[1])
            continue

        _apply_controlled(state, _matrix_for(gate), targets[0], controls)

    return state


def _label(index: int, num_qubits: int) -> str:
    """Basis label, qubit n-1 leftmost — the convention the targets are written in."""
    return "".join(str((index >> q) & 1) for q in range(num_qubits - 1, -1, -1))


def fidelity(circuit: dict, num_qubits: int, target: Dict[str, Sequence[float]]) -> float:
    """|<target|psi>|^2 for a submitted circuit.

    Squared overlap, not a probability comparison: overlap ignores global phase
    (which is unobservable, so penalising it would mark a correct answer wrong)
    but not relative phase (which is the whole difference between |+> and |->).

    Returns 0.0 for a circuit of the wrong width, which is what
    `scoreChallenge` does — a 3-qubit answer to a 2-qubit question is not a near
    miss, it is a different question.
    """
    if circuit.get("numQubits") != num_qubits:
        return 0.0

    state = simulate(circuit)
    amplitude_index = {_label(i, num_qubits): i for i in range(len(state))}

    overlap = 0j
    for label, pair in (target or {}).items():
        index = amplitude_index.get(str(label))
        if index is None:
            continue
        t = complex(float(pair[0]), float(pair[1]) if len(pair) > 1 else 0.0)
        overlap += t.conjugate() * state[index]

    return float(abs(overlap) ** 2)


def score_circuit_answer(question: dict, answer: Any) -> Tuple[float, Optional[str]]:
    """(fidelity, error) for one circuit question's submitted answer.

    The error string is returned rather than raised so one malformed circuit
    scores zero with a reason attached instead of failing the whole submission:
    a participant must not lose every answer because one of them was corrupt.
    """
    if not isinstance(answer, dict):
        return 0.0, "No circuit submitted."
    try:
        return fidelity(answer, question.get("numQubits"), question.get("target") or {}), None
    except CircuitError as err:
        return 0.0, str(err)
