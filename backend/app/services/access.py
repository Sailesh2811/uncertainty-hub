"""
The lesson roster in teaching order, and the old signed-out free tier.

**Superseded by the paid tier (0017).** Every lesson now needs an account,
and what a signed-in account may open is `services/entitlements.py`: the
first two lessons free, the rest with Pro or their course bought. The lesson
route asks that module, not this one.

What stays here is `TRACK_ORDER`, the per-track roster in curriculum order
(file name order is not teaching order), which tests hold against the content
tree, and the signed-out tables behind `/api/lessons/access`, kept so the
endpoint answers as it did for any old client.
"""

# Lesson ids per track, in the order they are taught. Mirrors the TRACKS
# roster in frontend/src/lib/lessons.js; `npm run check:roster` keeps the ids
# themselves honest against the content tree.
TRACK_ORDER = {
    "beginner": [
        "qubits_states",
        "single_gates",
        "superposition",
        "measurement",
        "entanglement",
        "complex_numbers",
        "vectors_and_kets",
        "matrices_and_operators",
        "tensor_products",
        "probability_for_quantum",
        "differential_equations",
        "wave_equation",
        "statistics_and_noise",
    ],
    "intermediate": [
        "multi_qubit_system",
        "superdense_coding",
        "quantum_teleportation",
        "deutsch_jozsa",
        "qft",
        "phase_estimation",
        "grovers_algorithm",
        "vqe",
        "noise_model",
        "quantum_error_correction",
        "density_matrices",
        "quantum_channels",
        "quantum_key_distribution",
        "gate_decomposition",
        "ramsey_interferometry",
        "query_complexity",
        "postulates_and_dirac",
        "one_dimensional_potentials",
        "quantum_harmonic_oscillator",
        "angular_momentum_and_spin",
        "identical_particles",
        "shannon_entropy",
        "channel_coding",
        "python_and_algorithms",
        "qasm_and_qiskit",
        "qutip_simulations",
        "cirq_and_pennylane",
        "classical_sensing_and_noise",
        "states_of_light",
        "electronics_for_quantum",
        "experiments_showing_quantum",
        "optical_bench",
        "classical_ml_basics",
        "neural_networks",
        "rsa_and_the_quantum_threat",
        "linear_programming",
        "integer_programming",
        "nonlinear_optimisation",
        "crystal_structure",
        "phonons",
        "electrons_in_solids",
        "optical_links",
        "transmitters_and_modulation",
        "receivers_and_noise",
        "fibres_and_multiplexing",
        "band_theory",
        "correlated_systems_and_magnetism",
        "material_growth",
        "turing_machines_and_reversibility",
        "polarisation_optics_and_detectors",
    ],
    "hardware": [
        "qubit_modalities",
        "superconducting_chip",
        "trapped_ions_and_atoms",
        "diamond_and_spin_qubits",
        "cryogenics_and_control",
        "running_on_hardware",
        "pulse_level_control",
        "sensors_in_the_field",
        "photonic_computing",
        "rf_and_noise_lab",
        "photon_experiments_lab",
    ],
    "advance": [
        "shors_algorithm",
        "hamiltonian_simulation",
        "qaoa",
        "quantum_walks",
        "surface_code",
        "distance_measures",
        "quantum_entropy",
        "bell_inequalities",
        "entanglement_based_qkd",
        "qkd_in_practice",
        "quantum_repeaters",
        "transpilation_and_routing",
        "benchmarking",
        "quantum_limits",
        "entangled_probes",
        "optimality_of_grover",
        "complexity_classes",
        "hhl_algorithm",
        "measurement_based_computing",
        "adiabatic_computing",
        "approximation_methods",
        "open_quantum_systems",
        "entanglement_measures",
        "quantum_channel_capacity",
        "quantum_measurement_theory",
        "phase_space_and_tomography",
        "quantum_photodetection",
        "field_quantisation",
        "optical_coherence",
        "light_matter_interaction",
        "master_equation",
        "quantum_kernels_and_qsvm",
        "quantum_neural_networks",
        "lattice_cryptography",
        "code_and_hash_cryptography",
        "isogeny_and_multivariate",
        "nist_standards_and_attacks",
        "optimisation_applications",
        "superconductivity",
        "two_dimensional_materials",
        "topological_matter",
        "nisq_and_roadmap",
        "more_qkd_protocols",
        "quantum_memories",
        "quantum_links",
    ],
    "research": [
        "variational_quantum_algorithms",
        "quantum_machine_learning",
        "topological_quantum_computing",
        "quantum_chemistry",
        "fault_tolerant_quantum_computing",
        "quantum_networking",
        "post_quantum_cryptography",
        "dequantization",
        "bosonic_codes",
    ],
}

# While this is True, every lesson in TRACK_ORDER opens without an account and
# FREE_LESSONS below is not consulted. Set it False to restore the free tier.
ALL_LESSONS_FREE = True

# Number of free lessons per track, counted from the top of TRACK_ORDER. Only
# consulted when ALL_LESSONS_FREE is False.
FREE_LESSONS = {
    "beginner": 3,
    "intermediate": 2,
    "hardware": 1,
    "advance": 2,
    "research": 2,
}


def get_free_count(track_key: str) -> int:
    """How many lessons of a track open without an account."""
    if track_key not in TRACK_ORDER:
        return 0
    if ALL_LESSONS_FREE:
        return len(TRACK_ORDER[track_key])
    return FREE_LESSONS.get(track_key, 0)


def _free_lesson_ids() -> set:
    free = set()
    for track, ids in TRACK_ORDER.items():
        free.update(ids[: get_free_count(track)])
    return free


# Built once at import: the roster is a constant, and an unknown id must be
# gated rather than looked up on disk.
FREE_LESSON_IDS = _free_lesson_ids()


def is_lesson_free(lesson_id: str) -> bool:
    """Whether a lesson is readable without signing in."""
    return lesson_id in FREE_LESSON_IDS


def get_all_free_lessons() -> list:
    """Every free lesson id, in curriculum order."""
    return [
        lesson_id
        for track, ids in TRACK_ORDER.items()
        for lesson_id in ids[: get_free_count(track)]
    ]
