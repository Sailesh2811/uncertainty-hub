"""
What a signed-in account may open: the paid tier (migration 0017).

Free, for every signed-in account:
  lessons    the first two of the curriculum (FREE_LESSONS)
  projects   the first two of each stage, and the first research studio
  notebook   5 live notes (note_allowance() in the database)
  compiler   10 runs a day (tool_meters, enforced by use_tool())

Pro opens every lesson, project and 3D lab, holds 10 notes and gives 25
Compiler runs a day. Without Pro, credits unlock one piece at a time, at the
prices in content_prices: a course (every lesson in it) 999 for 90 days, a
project 599, a 3D hardware lab 899, one more notebook note 150. Since 0019 a
course unlock carries `expires_at` and a lapsed one opens nothing; courses
bought before then, and every other kind, are for good (null).

**Off until billing is.** With no Razorpay keys nothing can be bought, so
`paywall_active()` is False and everything opens to any signed-in account,
the same rule `billing.meter()` follows: a paywall with no way through it only
locks people out.

The rosters here are the server's copy of the frontend's: `COURSES` comes from
course_certificates (held equal to lib/courses.js by certificate.test.js), the
projects from project_index (held equal to Projects.jsx by check:roster), and
`LABS` mirrors lib/hardwareLabs.js (held equal by entitlements.test.js).
lib/entitlements.js mirrors the free lists below so the UI draws a padlock on
the first paint; the routes are what refuse.

Admins open everything, so the portal can review any lesson.
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException

from app.db import user_db
from app.services import billing
from app.services.course_certificates import COURSES
from app.services.db_errors import run_query
from app.services.project_index import PROJECT_SLUGS

# The first two lessons of the curriculum, in teaching order: the opening of
# the Foundations course.
FREE_LESSONS = (
    "qubits_states", "single_gates",
    # The Mathematical Toolkit, Course 0, is free: it is the maths the rest
    # assumes, and a paywall in front of it would gate the prerequisites.
    "complex_numbers",
    "vectors_and_kets",
    "matrices_and_operators",
    "tensor_products",
    "probability_for_quantum",
    "differential_equations",
    "wave_equation",
    "statistics_and_noise",
)

# The project roster in its four stages, as the Projects page lays it out:
# (stage, size, how many free). Stages were six each until course capstones
# began to land in them, so the sizes are written down rather than assumed,
# and a new project goes at the end of its stage so the free ones stay put.
_STAGE_SIZES = (
    ("beginner", 7, 2),
    ("intermediate", 8, 2),
    ("advanced", 8, 2),
    ("research", 6, 1),
)


def _stages():
    out, start = [], 0
    for name, size, free in _STAGE_SIZES:
        out.append((name, PROJECT_SLUGS[start:start + size], free))
        start += size
    return tuple(out)


PROJECT_STAGES = _stages()
FREE_PROJECTS = tuple(slug for _, slugs, n in PROJECT_STAGES for slug in slugs[:n])

# The 3D hardware labs (lib/hardwareLabs.js), keyed as their URLs are.
LABS = ("superconducting", "trapped-ion", "neutral-atom")

COURSE_OF = {lesson: key for key, _code, _title, lessons, _planned in COURSES for lesson in lessons}
# Only a course with written lessons can be bought: a course that is all
# "in preparation" would take credits and open nothing.
COURSE_KEYS = tuple(key for key, _code, _title, lessons, _planned in COURSES if lessons)

# Courses retired or regrouped in the AICTE reorganisation (2026-10-29), with
# the lessons each held when it could be bought. A course unlock is stored by
# key, so a reader who bought one keeps exactly what they paid for. Mirrors
# LEGACY_COURSES in lib/courses.js (held equal by entitlements.test.js).
LEGACY_COURSES = {
    "protocols": ("multi_qubit_system", "superdense_coding", "quantum_teleportation", "quantum_networking"),
    "search": ("deutsch_jozsa", "grovers_algorithm", "quantum_walks"),
    "models": ("measurement_based_computing", "adiabatic_computing", "photonic_computing", "bosonic_codes"),
    "foundations": ("qubits_states", "single_gates", "superposition", "measurement", "entanglement"),
    "fourier": ("qft", "phase_estimation", "shors_algorithm"),
    "applied": ("vqe", "qaoa", "hamiltonian_simulation", "variational_quantum_algorithms", "quantum_chemistry", "quantum_machine_learning"),
    "faulttolerance": ("noise_model", "quantum_error_correction", "surface_code", "fault_tolerant_quantum_computing", "topological_quantum_computing"),
    "information": ("density_matrices", "quantum_channels", "distance_measures", "quantum_entropy", "bell_inequalities"),
    "crypto": ("quantum_key_distribution", "entanglement_based_qkd", "qkd_in_practice", "quantum_repeaters", "post_quantum_cryptography"),
    "compiling": ("gate_decomposition", "transpilation_and_routing", "running_on_hardware", "pulse_level_control", "benchmarking"),
    "complexity": ("query_complexity", "optimality_of_grover", "complexity_classes", "hhl_algorithm", "dequantization"),
}


def paywall_active() -> bool:
    return billing.enabled()


@dataclass
class Entitlements:
    pro: bool = False
    admin: bool = False
    open_all: bool = False
    unlocks: dict = field(default_factory=lambda: {"course": set(), "project": set(), "lab": set()})
    note_slots: int = 0
    # kind -> {item: ISO expiry} for timed unlocks still open; for-good items
    # are absent.
    expires: dict = field(default_factory=lambda: {"course": {}, "project": {}, "lab": {}})

    @property
    def everything(self) -> bool:
        return self.open_all or self.pro or self.admin

    def lesson(self, lesson_id: str) -> bool:
        if self.everything or lesson_id in FREE_LESSONS:
            return True
        bought = self.unlocks["course"]
        if COURSE_OF.get(lesson_id) in bought:
            return True
        return any(lesson_id in LEGACY_COURSES.get(key, ()) for key in bought)

    def project(self, slug: str) -> bool:
        return self.everything or slug in FREE_PROJECTS or slug in self.unlocks["project"]

    def lab(self, key: str) -> bool:
        return self.everything or key in self.unlocks["lab"]


def load(user) -> Entitlements:
    """The caller's entitlements, read through RLS as the caller."""
    if not paywall_active():
        return Entitlements(open_all=True)
    db = user_db(user)
    pro = bool(run_query(db.rpc("is_pro", {}), "check your plan").data)
    admin = bool(run_query(db.rpc("is_admin", {}), "check your role").data)
    rows = run_query(
        db.table("content_unlocks").select("kind, item, expires_at").eq("user_id", user.id),
        "load your unlocks",
    ).data
    ent = Entitlements(pro=pro, admin=admin)
    now = datetime.now(timezone.utc)
    for r in rows:
        expires = r.get("expires_at")
        if expires and _parse(expires) <= now:
            continue
        if r["kind"] == "note-slot":
            ent.note_slots += 1
        elif r["kind"] in ent.unlocks:
            ent.unlocks[r["kind"]].add(r["item"])
            if expires:
                ent.expires[r["kind"]][r["item"]] = expires
    return ent


def _parse(stamp: str) -> datetime:
    # PostgREST sends "2026-10-21T09:00:00.123456+00:00"; fromisoformat reads
    # it, and a trailing Z from any other writer is normalised first.
    return datetime.fromisoformat(stamp.replace("Z", "+00:00"))


def locked(kind: str, item: str, what: str) -> HTTPException:
    """The refusal a gated route raises: 402, with what would open it.

    `detail` is an object rather than a sentence so the page can draw the
    unlock card (Go Pro, or this many credits) without a second request.
    """
    return HTTPException(status_code=402, detail={
        "code": "locked",
        "message": f"{what} is part of Pro. Go Pro, or unlock it with credits.",
        "kind": kind,
        "item": item,
    })


def require_lesson(user, lesson_id: str, ent: Optional[Entitlements] = None) -> None:
    ent = ent or load(user)
    if not ent.lesson(lesson_id):
        raise locked("course", COURSE_OF.get(lesson_id, ""), "This lesson")


def require_project(user, slug: str) -> None:
    if not load(user).project(slug):
        raise locked("project", slug, "This project")


def valid_item(kind: str, item: Optional[str]) -> bool:
    if kind == "course":
        return item in COURSE_KEYS
    if kind == "project":
        return item in PROJECT_SLUGS and item not in FREE_PROJECTS
    if kind == "lab":
        return item in LABS
    if kind == "note-slot":
        return True
    return False
