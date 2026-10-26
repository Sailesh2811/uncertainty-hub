"""
Which projects exist.

The server needs this for the same reason it needs lesson_index: without it,
`PUT /api/projects/{slug}/progress` accepts any string a client sends and
`project_progress` becomes a scratchpad keyed by whatever anyone typed. The
table's own CHECK bounds the *shape* of a slug, never its membership -- that is
this module's job.

WHY THIS IS A LIST AND NOT A DIRECTORY SCAN
Lessons are indexed by scanning backend/content, so the folder layout *is* the
index and there is nothing to keep in sync. Projects have no server-side
content: a project is a brief module plus a lab component, both in the
frontend. So the roster has to be written down here, and the copy has to be
kept honest by something other than good intentions.

`npm run check:roster` does that: it compares this list against the roster in
frontend/src/pages/Projects.jsx and fails if they disagree. Add a project in one
place and the check tells you about the other.
"""

# Ordered as the Projects page orders them, by level then by sequence, so a
# diff against the frontend roster reads cleanly.
PROJECT_SLUGS = (
    # Beginner
    "quantum-random-number-generator",
    "bell-state-entanglement-chsh",
    "grovers-search-unstructured-database",
    "deutsch-jozsa-bernstein-vazirani",
    "quantum-teleportation-protocol",
    "bb84-quantum-key-distribution",
    "statevector-simulator-from-scratch",
    # Intermediate
    "qaoa-maxcut-network-partitioning",
    "vqe-ground-state-chemistry",
    "quantum-kernel-svm",
    "shor-factoring-rsa",
    "quantum-phase-estimation-chemistry",
    "portfolio-optimization-quantum-finance",
    "quantum-state-tomography",
    "ramsey-magnetometer",
    # Advanced
    "surface-code-logical-qubit",
    "error-mitigation-zne-pec",
    "quantum-gan-financial-distributions",
    "hhl-linear-systems",
    "barren-plateaus-trainability",
    "qaoa-logistics-scheduling",
    "transpile-and-run-on-ibm",
    "cluster-state-mbqc",
    # Research studios
    "fault-tolerant-surface-code-lattice-surgery",
    "random-circuit-sampling-xeb",
    "qldpc-low-overhead-decoding",
    "utility-scale-trotter-pec",
    "provable-quantum-kernel-speedup",
    "pulse-level-drag-control",
)

# Membership is checked on every progress write, so it is a set, built once.
_SLUG_SET = frozenset(PROJECT_SLUGS)


def project_exists(slug):
    """True when `slug` names a project on the roadmap.

    Note this says nothing about whether the project has a launchable workspace
    -- some are still read-only roadmap cards. Progress on a card is harmless
    and the roster is what the routes are protecting.
    """
    return slug in _SLUG_SET


__all__ = ["PROJECT_SLUGS", "project_exists"]
