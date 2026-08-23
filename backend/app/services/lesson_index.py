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

import logging
import os
from functools import lru_cache

logger = logging.getLogger(__name__)

CONTENT_BASE_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "content")

# Folder name per track. Note "advance", not "advanced" — the folder is spelled
# that way on disk and the frontend roster matches it.
LEVELS = ("beginner", "intermediate", "advance", "research")

# The one track whose lessons carry no quiz. SimulationSection and QuizSection
# are deliberately disabled for it; those lessons render `open_questions`
# instead, so there is no score to pass and completion is by reading.
EXPLORE_LEVEL = "research"


@lru_cache(maxsize=1)
def _level_by_lesson():
    """Map lesson id -> level, built once per process.

    Cached because the content folder ships with the image and cannot change
    under a running server. Restart to pick up a new lesson — the same restart
    the new JSON needs anyway.
    """
    index = {}
    for level in LEVELS:
        folder = os.path.join(CONTENT_BASE_PATH, level)
        try:
            names = os.listdir(folder)
        except OSError:
            logger.warning("Lesson folder missing while indexing levels: %s", folder)
            continue
        for name in names:
            if name.endswith(".json"):
                index[name[: -len(".json")]] = level
    return index


def lesson_level(lesson_id):
    """The lesson's track, or None if no such lesson exists."""
    return _level_by_lesson().get(lesson_id)


def completes_by_exploring(lesson_id):
    """True when this lesson is completed by reading rather than by a quiz."""
    return lesson_level(lesson_id) == EXPLORE_LEVEL
