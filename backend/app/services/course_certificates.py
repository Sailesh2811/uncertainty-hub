"""
Course certificates: one per subject course, earned by completing its lessons.

The rule is the course's own lessons, each completed the way its level says
(a passing knowledge check, or reading to the end for a research lesson), so
lesson_progress already holds the whole answer: it is written only by
/quiz/submit on a pass and by /progress/explored for research lessons.

This is the lighter of the two certificates on purpose. The programme
certificate (services/mastery.py) is for still knowing all of it; a course
certificate says one subject was followed to its end.

Like the programme certificate nothing is stored. The issue date is the day
the last lesson of the course was completed, and the serial is a hash of
(user, course, issue date), stable for the holder and meaningless to anyone
else.

COURSES mirrors frontend/src/lib/courses.js (key, title and lesson ids, in
order); certificate.test.js reads this file and holds the two equal, so a
lesson moved between courses on one side fails the build.
"""

import hashlib
from datetime import datetime

COURSES = (
    ("toolkit", "Mathematical Toolkit", (
        "complex_numbers", "vectors_and_kets", "matrices_and_operators",
        "tensor_products", "probability_for_quantum",
    )),
    ("foundations", "Quantum Foundations", (
        "qubits_states", "single_gates", "superposition", "measurement", "entanglement",
    )),
    ("protocols", "Multi-Qubit Systems and Protocols", (
        "multi_qubit_system", "superdense_coding", "quantum_teleportation", "quantum_networking",
    )),
    ("search", "Oracles and Search", (
        "deutsch_jozsa", "grovers_algorithm", "quantum_walks",
    )),
    ("fourier", "Fourier, Phase and Shor", (
        "qft", "phase_estimation", "shors_algorithm",
    )),
    ("applied", "Variational and Applied Quantum Computing", (
        "vqe", "qaoa", "hamiltonian_simulation", "variational_quantum_algorithms",
        "quantum_chemistry", "quantum_machine_learning",
    )),
    ("faulttolerance", "Noise, Error Correction and Fault Tolerance", (
        "noise_model", "quantum_error_correction", "surface_code",
        "fault_tolerant_quantum_computing", "topological_quantum_computing",
    )),
    ("hardware", "How Quantum Hardware Works", (
        "qubit_modalities", "superconducting_chip", "trapped_ions_and_atoms",
        "diamond_and_spin_qubits", "cryogenics_and_control",
    )),
    ("information", "Quantum Information Theory", (
        "density_matrices", "quantum_channels", "distance_measures",
        "quantum_entropy", "bell_inequalities",
    )),
    ("crypto", "Quantum Cryptography and Communication", (
        "quantum_key_distribution", "entanglement_based_qkd", "qkd_in_practice",
        "quantum_repeaters", "post_quantum_cryptography",
    )),
    ("compiling", "Compiling and Running on Real Hardware", (
        "gate_decomposition", "transpilation_and_routing", "running_on_hardware",
        "pulse_level_control", "benchmarking",
    )),
    ("sensing", "Quantum Sensing and Metrology", (
        "ramsey_interferometry", "quantum_limits", "entangled_probes",
        "sensors_in_the_field",
    )),
    ("complexity", "Quantum Complexity and Algorithms Theory", (
        "query_complexity", "optimality_of_grover", "complexity_classes",
        "hhl_algorithm", "dequantization",
    )),
    ("models", "Alternative Models of Computation", (
        "measurement_based_computing", "adiabatic_computing", "photonic_computing",
        "bosonic_codes",
    )),
)


def _day(iso):
    return datetime.fromisoformat(iso).date().isoformat()


# A fixed three-letter code per course for the serial. Spelled out rather
# than cut from the key, because "foundations" and "fourier" share a prefix.
SERIAL_CODES = {
    "foundations": "FND", "protocols": "PRO", "search": "SRC", "fourier": "FOU",
    "applied": "APP", "faulttolerance": "FTQ", "hardware": "HWR",
    "information": "INF", "crypto": "CRY",
    "compiling": "CMP", "sensing": "SNS",
    "toolkit": "MTH", "complexity": "CPX", "models": "ALT",
}


def serial_for(user_id, course_key, issued_on):
    digest = hashlib.sha256(f"{user_id}:{course_key}:{issued_on}".encode()).hexdigest().upper()
    return f"QA-{SERIAL_CODES[course_key]}-{digest[:4]}-{digest[4:8]}"


def course_report(user_id, completed):
    """`completed`: lesson_progress rows (lesson_id, completed_at)."""
    done_at = {r["lesson_id"]: r["completed_at"] for r in completed if r.get("completed_at")}
    out = []
    for number, (key, title, lessons) in enumerate(COURSES, start=1):
        done = [lid for lid in lessons if lid in done_at]
        eligible = len(done) == len(lessons)
        issued_on = max(_day(done_at[lid]) for lid in lessons) if eligible else None
        out.append({
            "key": key,
            "number": number,
            "title": title,
            "done": len(done),
            "total": len(lessons),
            "missing": [lid for lid in lessons if lid not in done_at],
            "eligible": eligible,
            "issued_on": issued_on,
            "serial": serial_for(user_id, key, issued_on) if eligible else None,
        })
    return out
