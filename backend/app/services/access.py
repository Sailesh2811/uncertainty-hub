"""
Authoritative access control for lesson content.

The server decides this, not the client: `lib/access.js` mirrors the same table
so the UI can draw a padlock, but a client that lies about it must still be
refused at the route.

**Every lesson is currently free.** `ALL_LESSONS_FREE` below is the switch, and
it is deliberately a flag over the table rather than an edit to the table: the
per-track counts are still here, still tested, and turning the free tier back
on is one line rather than a reconstruction of which lessons used to be free.
The route, the mirror and the /access endpoint all keep working either way,
because they ask this module rather than assuming an answer.

When the tier is on, the free lessons are the first N of each track *in
curriculum order*, which is why the roster below is written out by hand.
Deriving it from the content folder would order by file name, and file name
order is not teaching order: alphabetically the beginner track starts at
`entanglement`, so a count of three would hand out the last two lessons of the
track and gate the first two.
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
    ],
    "hardware": [
        "qubit_modalities",
        "superconducting_chip",
        "trapped_ions_and_atoms",
        "diamond_and_spin_qubits",
        "cryogenics_and_control",
    ],
    "advance": [
        "shors_algorithm",
        "hamiltonian_simulation",
        "qaoa",
        "quantum_walks",
        "surface_code",
    ],
    "research": [
        "variational_quantum_algorithms",
        "quantum_machine_learning",
        "topological_quantum_computing",
        "quantum_chemistry",
        "fault_tolerant_quantum_computing",
        "quantum_networking",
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
