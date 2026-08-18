"""
Engine-routing contract for StimSimulator.

Stim is a stabilizer simulator: it can only represent Clifford circuits. The
dual-engine design leans entirely on _stim_supported() to decide which circuits
stay on the fast path and which fall through to Qiskit's statevector. A gate
wrongly listed as supported does not error — it silently produces a different
circuit than the one requested, which is the worst failure mode a simulator
has. These tests pin that routing decision.
"""

import math

from app.simulator.stim_simulator import StimSimulator


def _amplitude(result, bitstring):
    amp = result["amplitudes"].get(bitstring)
    if amp is None:
        return complex(0, 0)
    return complex(amp["real"], amp["imag"])


# ── routing ─────────────────────────────────────────────────────────────────

def test_t_is_not_claimed_as_a_stim_gate():
    """
    T is non-Clifford and has no Stim representation. It was previously
    listed here and mapped to SQRT_Z — which is S, a quarter turn rather than
    T's eighth turn — so every T silently became an S.
    """
    assert StimSimulator()._stim_supported("T") is False


def test_clifford_generators_stay_on_the_stim_path():
    sim = StimSimulator()
    for gate in ["H", "X", "Y", "Z", "S", "CNOT", "CZ", "SWAP", "MEASURE"]:
        assert sim._stim_supported(gate) is True, gate


def test_rotations_fall_through_to_qiskit():
    sim = StimSimulator()
    for gate in ["RX", "RY", "RZ", "CRZ", "CCX", "IQFT"]:
        assert sim._stim_supported(gate) is False, gate


def test_circuit_with_t_and_measurement_routes_to_qiskit():
    """
    The combination that used to be mis-routed: measurement alone would pick
    Stim, so a T in the circuit had to be what forces the fallback.
    """
    result = StimSimulator().run(
        [
            {"gate": "H", "target": 0},
            {"gate": "T", "target": 0},
            {"gate": "MEASURE", "target": 0},
        ],
        shots=100,
    )

    assert result["simulator"] == "qiskit_statevector"


def test_clifford_circuit_with_measurement_still_uses_stim():
    result = StimSimulator().run(
        [
            {"gate": "H", "target": 0},
            {"gate": "CNOT", "control": 0, "target": 1},
            {"gate": "MEASURE", "target": 0},
            {"gate": "MEASURE", "target": 1},
        ],
        shots=200,
    )

    assert result["simulator"] == "stim"
    # A Bell state only ever measures as 00 or 11.
    assert set(result["counts"]) <= {"00", "11"}


# ── physics ─────────────────────────────────────────────────────────────────

def test_t_applies_an_eighth_turn_not_a_quarter_turn():
    """
    H then T gives (|0> + e^{i pi/4}|1>)/sqrt(2). Under the old SQRT_Z
    substitution the phase on |1> would have been i (pi/2) instead.
    """
    result = StimSimulator().run([
        {"gate": "H", "target": 0},
        {"gate": "T", "target": 0},
    ])

    one = _amplitude(result, "1")
    assert math.isclose(abs(one), 1 / math.sqrt(2), abs_tol=1e-6)
    assert math.isclose(math.atan2(one.imag, one.real), math.pi / 4, abs_tol=1e-6)


def test_two_t_gates_compose_into_s():
    """T^2 = S — the check that distinguishes a correct T from the old alias."""
    with_t = StimSimulator().run([
        {"gate": "H", "target": 0},
        {"gate": "T", "target": 0},
        {"gate": "T", "target": 0},
    ])
    with_s = StimSimulator().run([
        {"gate": "H", "target": 0},
        {"gate": "S", "target": 0},
    ])

    for bitstring in ["0", "1"]:
        assert abs(_amplitude(with_t, bitstring) - _amplitude(with_s, bitstring)) < 1e-6
