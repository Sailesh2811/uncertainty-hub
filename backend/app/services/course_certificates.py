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

COURSES mirrors frontend/src/lib/courses.js (key, AICTE code, title, the
written lesson ids in order, and the planned ones); certificate.test.js reads
this file and holds the two equal, so a lesson moved between courses on one
side fails the build. A course with anything planned, or with no lessons yet,
issues no certificate: the first lesson written for a new course must not
certify the whole course.
"""

import hashlib
from datetime import datetime

COURSES = (
    ("toolkit", "QTM 01", "Mathematical Methods for Quantum Technologies", (
        "complex_numbers", "vectors_and_kets", "matrices_and_operators",
        "tensor_products", "probability_for_quantum",
        "differential_equations", "wave_equation", "statistics_and_noise",
    ), ()),
    ("mechanics", "QTM 02", "Principles of Quantum Mechanics", (
        "postulates_and_dirac", "one_dimensional_potentials",
        "quantum_harmonic_oscillator", "approximation_methods",
        "angular_momentum_and_spin", "identical_particles", "density_matrices",
        "open_quantum_systems", "bell_inequalities",
    ), ()),
    ("information", "QTM 04", "Classical and Quantum Information Theory", (
        "shannon_entropy", "channel_coding", "quantum_channels",
        "distance_measures", "quantum_entropy", "entanglement_measures",
        "quantum_channel_capacity",
    ), ()),
    ("programming", "QTM 05", "Programming for Quantum Technologies", (
        "python_and_algorithms", "qasm_and_qiskit", "qutip_simulations",
        "cirq_and_pennylane",
    ), ()),
    ("labone", "QTM 06", "Quantum Technology Lab 1", (
        "electronics_for_quantum", "experiments_showing_quantum", "optical_bench",
    ), ()),
    ("sensing", "QTM 08", "Introduction to Quantum Sensing", (
        "classical_sensing_and_noise", "ramsey_interferometry", "quantum_limits",
        "quantum_measurement_theory", "states_of_light", "phase_space_and_tomography",
        "quantum_photodetection", "entangled_probes", "sensors_in_the_field",
    ), ()),
    ("materials", "QTM 09", "Introduction to Quantum Materials", (), (
        "band_theory", "correlated_systems_and_magnetism", "superconductivity",
        "two_dimensional_materials", "topological_matter", "material_growth",
    )),
    ("foundations", "QTM 10.1", "Quantum Computation 1: Qubits, Gates and Correlations", (
        "qubits_states", "single_gates", "superposition", "measurement",
        "entanglement", "multi_qubit_system", "gate_decomposition",
    ), ()),
    ("hardware", "QTM 10.2", "Quantum Computation 2: Physical Qubits", (
        "qubit_modalities", "superconducting_chip", "trapped_ions_and_atoms",
        "diamond_and_spin_qubits", "cryogenics_and_control",
    ), ()),
    ("complexity", "QTM 10.3", "Quantum Computation 3: Oracles, Search and Complexity", (
        "deutsch_jozsa", "query_complexity", "grovers_algorithm",
        "optimality_of_grover", "complexity_classes",
    ), (
        "turing_machines_and_reversibility",
    )),
    ("fourier", "QTM 10.4", "Quantum Computation 4: Fourier, Factoring and Variational Algorithms", (
        "qft", "phase_estimation", "shors_algorithm", "vqe", "qaoa", "hhl_algorithm",
    ), ()),
    ("faulttolerance", "QTM 10.5", "Quantum Computation 5: Error Correction and the Road Ahead", (
        "noise_model", "quantum_error_correction", "surface_code",
        "fault_tolerant_quantum_computing", "topological_quantum_computing",
    ), (
        "nisq_and_roadmap",
    )),
    ("crypto", "QTM 11", "Introduction to Quantum Communication", (
        "superdense_coding", "quantum_teleportation", "quantum_key_distribution",
        "entanglement_based_qkd", "qkd_in_practice", "quantum_repeaters",
        "quantum_networking",
    ), (
        "polarisation_optics_and_detectors", "more_qkd_protocols", "quantum_memories",
        "quantum_links",
    )),
    ("compiling", "QTM 12", "Quantum Technology Lab 2", (
        "running_on_hardware", "transpilation_and_routing", "pulse_level_control",
        "benchmarking",
    ), (
        "rf_and_noise_lab", "photon_experiments_lab",
    )),
    ("applied", "Elective", "Advanced Quantum Algorithms", (
        "variational_quantum_algorithms", "hamiltonian_simulation",
        "quantum_chemistry", "quantum_walks", "adiabatic_computing",
        "measurement_based_computing", "dequantization",
    ), ()),
    ("qml", "Elective", "Classical and Quantum-Assisted Machine Learning", (
        "quantum_machine_learning",
    ), (
        "classical_ml_basics", "neural_networks", "quantum_kernels_and_qsvm",
        "quantum_neural_networks",
    )),
    ("pqc", "Elective", "Post-Quantum Cryptography", (
        "post_quantum_cryptography",
    ), (
        "rsa_and_the_quantum_threat", "lattice_cryptography",
        "code_and_hash_cryptography", "isogeny_and_multivariate",
        "nist_standards_and_attacks",
    )),
    ("optics", "Elective", "Quantum Optics", (
        "photonic_computing", "bosonic_codes",
    ), (
        "field_quantisation", "optical_coherence", "light_matter_interaction",
        "master_equation",
    )),
    ("solidstate", "Elective", "Solid State Physics", (), (
        "crystal_structure", "phonons", "electrons_in_solids",
    )),
    ("optimisation", "Elective", "Optimization Problems", (), (
        "linear_programming", "integer_programming", "nonlinear_optimisation",
        "optimisation_applications",
    )),
    ("opticalcomm", "Elective", "Optical Communication", (), (
        "optical_links", "transmitters_and_modulation", "receivers_and_noise",
        "fibres_and_multiplexing",
    )),
)


def _day(iso):
    return datetime.fromisoformat(iso).date().isoformat()


# A fixed three-letter code per course for the serial. Spelled out rather
# than cut from the key, because "foundations" and "fourier" share a prefix.
SERIAL_CODES = {
    "toolkit": "MTH", "mechanics": "QMC", "information": "INF",
    "programming": "PRG", "labone": "LBO", "sensing": "SNS",
    "materials": "MAT", "foundations": "FND", "hardware": "HWR",
    "complexity": "CPX", "fourier": "FOU", "faulttolerance": "FTQ",
    "crypto": "COM", "compiling": "LBT", "applied": "ALG", "qml": "QML",
    "pqc": "PQC", "optics": "OPT", "solidstate": "SSP",
    "optimisation": "OPZ", "opticalcomm": "OCM",
}


def serial_for(user_id, course_key, issued_on):
    digest = hashlib.sha256(f"{user_id}:{course_key}:{issued_on}".encode()).hexdigest().upper()
    return f"QA-{SERIAL_CODES[course_key]}-{digest[:4]}-{digest[4:8]}"


def course_report(user_id, completed):
    """`completed`: lesson_progress rows (lesson_id, completed_at)."""
    done_at = {r["lesson_id"]: r["completed_at"] for r in completed if r.get("completed_at")}
    out = []
    for number, (key, code, title, lessons, planned) in enumerate(COURSES):
        done = [lid for lid in lessons if lid in done_at]
        eligible = bool(lessons) and not planned and len(done) == len(lessons)
        issued_on = max(_day(done_at[lid]) for lid in lessons) if eligible else None
        out.append({
            "key": key,
            "code": code,
            "number": number,
            "title": title,
            "done": len(done),
            "total": len(lessons),
            "planned": len(planned),
            "missing": [lid for lid in lessons if lid not in done_at],
            "eligible": eligible,
            "issued_on": issued_on,
            "serial": serial_for(user_id, key, issued_on) if eligible else None,
        })
    return out
