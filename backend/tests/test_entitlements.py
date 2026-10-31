"""
The paid tier's rules (services/entitlements.py, migration 0017).

Projects: the first two of each stage are free, and one research studio.
Labs: none free. Unlock items are checked against the roster before the
database is asked to spend anything. The Daily Five reward formula is pinned
here as well, since the numbers are what the pricing page promises.
"""

from app.services import entitlements
from app.services.entitlements import (
    FREE_PROJECTS,
    LABS,
    PROJECT_STAGES,
    Entitlements,
    valid_item,
)
from app.services.project_index import PROJECT_SLUGS
from app.services.review import reward_for


def test_the_stages_cover_the_roster_in_order():
    assert sum((list(slugs) for _, slugs, _ in PROJECT_STAGES), []) == list(PROJECT_SLUGS)
    assert [len(slugs) for _, slugs, _ in PROJECT_STAGES] == [7, 8, 8, 6]
    # Each stage ends where the Projects page's level ends.
    assert PROJECT_STAGES[1][1][-1] == "ramsey-magnetometer"
    assert PROJECT_STAGES[2][1][0] == "surface-code-logical-qubit"
    assert PROJECT_STAGES[2][1][-1] == "cluster-state-mbqc"


def test_two_free_projects_per_stage_and_one_research_studio():
    assert [n for _, _, n in PROJECT_STAGES] == [2, 2, 2, 1]
    assert len(FREE_PROJECTS) == 7
    assert FREE_PROJECTS[-1] == "fault-tolerant-surface-code-lattice-surgery"


def test_a_free_account_opens_free_projects_and_no_lab():
    ent = Entitlements()
    assert ent.project("quantum-random-number-generator")
    assert not ent.project("grovers-search-unstructured-database")
    assert not ent.project("random-circuit-sampling-xeb")
    assert not any(ent.lab(key) for key in LABS)


def test_bought_pieces_open_only_themselves():
    ent = Entitlements()
    ent.unlocks["project"].add("shor-factoring-rsa")
    ent.unlocks["lab"].add("trapped-ion")
    assert ent.project("shor-factoring-rsa") and not ent.project("hhl-linear-systems")
    assert ent.lab("trapped-ion") and not ent.lab("neutral-atom")


def test_a_course_bought_before_the_aicte_reorganisation_still_opens_its_lessons():
    # "search" was retired; a reader who bought it keeps exactly its lessons.
    ent = Entitlements()
    ent.unlocks["course"].add("search")
    assert ent.lesson("grovers_algorithm") and ent.lesson("quantum_walks")
    assert not ent.lesson("shors_algorithm")
    # A reused key opens both its old lessons and the new course under it.
    ent = Entitlements()
    ent.unlocks["course"].add("crypto")
    assert ent.lesson("post_quantum_cryptography")  # the old Course 9
    assert ent.lesson("quantum_teleportation")  # QTM 11 now


def test_only_a_course_with_written_lessons_is_for_sale():
    from app.services.course_certificates import COURSES
    for key, _c, _t, lessons, _p in COURSES:
        assert valid_item("course", key) == bool(lessons)
    assert valid_item("course", "materials")
    assert valid_item("course", "mechanics")


def test_with_billing_off_everything_opens(monkeypatch):
    monkeypatch.setattr(entitlements, "paywall_active", lambda: False)
    ent = entitlements.load(object())
    assert ent.everything and ent.lab("superconducting") and ent.lesson("surface_code")


def test_unlock_items_are_checked_against_the_roster():
    assert valid_item("course", "foundations")
    assert not valid_item("course", "made-up")
    assert valid_item("project", "hhl-linear-systems")
    # A free project is not for sale: nobody should pay for what is open.
    assert not valid_item("project", "quantum-random-number-generator")
    assert valid_item("lab", "neutral-atom")
    assert not valid_item("lab", "graphene")
    assert valid_item("note-slot", None)
    assert not valid_item("badge", "x")


def test_the_daily_reward_runs_75_to_100_and_150_to_200():
    assert reward_for(5, 0, 5) == 75
    assert reward_for(5, 5, 5) == 100
    assert reward_for(10, 0, 10) == 150
    assert reward_for(10, 10, 10) == 200
    # Fewer due than the limit pays for the ones there were.
    assert reward_for(2, 1, 5) == 35
    # Answers past the limit (a reset schedule) earn nothing more.
    assert reward_for(9, 9, 5) == 100


def test_a_lapsed_course_opens_nothing_and_a_live_one_reports_its_expiry(monkeypatch):
    # 0019: a course unlock carries expires_at; a lapsed row is skipped, a
    # null one (bought before 0019, or any project/lab) is for good.
    rows = [
        {"kind": "course", "item": "foundations", "expires_at": "2000-01-01T00:00:00+00:00"},
        {"kind": "course", "item": "search", "expires_at": "2999-01-01T00:00:00+00:00"},
        {"kind": "course", "item": "hardware", "expires_at": None},
        {"kind": "project", "item": "hhl-linear-systems", "expires_at": None},
    ]

    class Q:
        def __init__(self, data): self.data = data
        def select(self, *_): return self
        def eq(self, *_): return self

    class DB:
        def rpc(self, *_a, **_k): return Q(False)
        def table(self, _name): return Q(rows)

    monkeypatch.setattr(entitlements, "paywall_active", lambda: True)
    monkeypatch.setattr(entitlements, "user_db", lambda _u: DB())
    monkeypatch.setattr(entitlements, "run_query", lambda q, _what: q)
    ent = entitlements.load(type("U", (), {"id": "u"})())
    assert ent.unlocks["course"] == {"search", "hardware"}
    assert ent.expires["course"] == {"search": "2999-01-01T00:00:00+00:00"}
    assert ent.project("hhl-linear-systems") and not ent.expires["project"]
