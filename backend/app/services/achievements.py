"""
The badge rules.

Each rule is a predicate over one row of public.user_stats -- the derived view,
never a request body. That is the whole security model for achievements: the
only inputs are numbers the database computed from what actually happened, so
there is no request a client can send that awards something unearned. See the
note on /achievements/sync in routes/engagement.py.

WHERE THE OTHER HALF LIVES
This module holds the *rules*; the presentation -- title, description, icon,
the order they appear in -- belongs with the rest of the content, in the
frontend. Splitting them that way means a copy change is a frontend deploy and
does not touch the server, and it is the same split the curriculum already uses.

The consequence to accept: a key awarded here can outlive the badge that names
it, so an unknown key must render as nothing rather than as an empty card.

Keys are content ids (lowercase, [a-z0-9_-]) because the column checks that
shape. Never rename one: the key is what is stored, so a rename silently
un-awards the badge for everyone who holds it. Retire a rule by deleting it and
leaving the rows alone.
"""

# key -> predicate over the user_stats row.
#
# Ordered roughly by when a learner meets them, which is the order they are
# awarded in and therefore the order they appear in a first sync.
# Badges the database awards outside these rules: bought with contest credits
# inside unlock_perk() (0012). Listed so the frontend catalogue test can hold
# copy for them too. Never renamed, for the same reason as a rule key.
UNLOCKED_KEYS = ("credits-contender",)

RULES = {
    # ── getting started ────────────────────────────────────────────────────
    "first-lesson":       lambda s: s["lessons_completed"] >= 1,
    "first-project":      lambda s: s["projects_completed"] >= 1,
    "first-note":         lambda s: s["notes_count"] >= 1,

    # ── depth ──────────────────────────────────────────────────────────────
    "five-lessons":       lambda s: s["lessons_completed"] >= 5,
    "fifteen-lessons":    lambda s: s["lessons_completed"] >= 15,
    # 26 lessons across the four tracks. Kept as a literal rather than read
    # from a roster: the badge means "finished the course as it stood", and a
    # rule that moves every time a lesson is added would un-earn it for
    # everyone the moment the curriculum grows.
    "every-lesson":       lambda s: s["lessons_completed"] >= 26,

    "five-projects":      lambda s: s["projects_completed"] >= 5,
    # 24 projects: 18 workspaces plus 6 research studios.
    "every-project":      lambda s: s["projects_completed"] >= 24,

    # ── the research track ─────────────────────────────────────────────────
    # Research lessons complete by reading to the end rather than by a quiz, so
    # they are counted separately -- "explored" is a different achievement from
    # "passed", and lessons_completed alone cannot tell them apart.
    "first-research":     lambda s: s["lessons_explored"] >= 1,
    "research-track":     lambda s: s["lessons_explored"] >= 6,

    # ── habit ──────────────────────────────────────────────────────────────
    # Streaks are measured on the longest run, not the current one. A badge for
    # the current streak would be taken away the first day someone misses,
    # which is not what an achievement is.
    "three-day-streak":   lambda s: s["longest_streak"] >= 3,
    "week-streak":        lambda s: s["longest_streak"] >= 7,
    "month-streak":       lambda s: s["longest_streak"] >= 30,

    # ── the workbench ──────────────────────────────────────────────────────
    "ten-notes":          lambda s: s["notes_count"] >= 10,
}


def evaluate_achievements(stats):
    """Every badge key the stats justify, in rule order.

    Returns keys the user has *earned*, not keys they are missing -- the caller
    subtracts what they already hold. A stats row with a field this module does
    not know about is fine; a missing field is treated as zero, so a rule added
    ahead of the view column it reads degrades to "not earned" rather than
    500ing every sync.
    """
    if not stats:
        return []

    earned = []
    for key, rule in RULES.items():
        try:
            if rule(_Defaulting(stats)):
                earned.append(key)
        except (TypeError, KeyError):
            # A rule that cannot be evaluated has not been earned. It is a bug,
            # but not one worth failing an unrelated milestone over.
            continue
    return earned


class _Defaulting(dict):
    """A stats row where an absent counter reads as 0 rather than raising."""

    def __missing__(self, key):
        return 0


__all__ = ["RULES", "evaluate_achievements"]
