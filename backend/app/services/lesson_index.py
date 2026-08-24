"""
Which track a lesson belongs to, resolved from the content folder.

The completion rules differ by track — tracks 1-3 complete on a passing
knowledge check, the research track completes on reading to the end — so the
server has to know which lesson is which. It cannot take the client's word for
it: "this is a research lesson, mark it complete" would otherwise be a way to
complete every lesson in the course without answering a question.

A lesson's canonical id is its content file name (see CLAUDE.md), so the folder
layout *is* the index and there is nothing to keep in sync.
"""

from app.services.lesson_content import LEVELS, lesson_level_on_disk

# The one track whose lessons carry no quiz. SimulationSection and QuizSection
# are deliberately disabled for it; those lessons render `open_questions`
# instead, so there is no score to pass and completion is by reading.
EXPLORE_LEVEL = "research"


def lesson_level(lesson_id):
    """The lesson's track, or None if no such lesson exists."""
    # Delegates to lesson_content, which already holds the cached id -> path
    # index. This module used to scan the content tree a second time to build
    # the same mapping.
    return lesson_level_on_disk(lesson_id)


def completes_by_exploring(lesson_id):
    """True when this lesson is completed by reading rather than by a quiz."""
    return lesson_level(lesson_id) == EXPLORE_LEVEL


__all__ = ["EXPLORE_LEVEL", "LEVELS", "completes_by_exploring", "lesson_level"]
