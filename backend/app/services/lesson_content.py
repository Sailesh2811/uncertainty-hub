"""
Lesson JSON, read from disk once per process.

The content folder ships with the image and cannot change under a running
server, so re-reading and re-parsing it per request buys nothing. It used to:
`GET /api/lessons/` opened and parsed all 26 files on every call (~19.5 ms and
26 file opens each time), and `/api/simulate/{topic}` probed up to four folders
with `os.path.exists` before parsing again. Restart to pick up new content —
the same restart the new JSON needs anyway. This mirrors the caching and the
reasoning already in `lesson_index.py`.

Callers get the cached object itself, not a copy. Nothing may mutate what these
return: the routes hand it straight to FastAPI to serialize, and a mutation
would persist for the life of the process and be served to everyone after.
"""

import json
import logging
import os
from functools import lru_cache
from typing import Optional

logger = logging.getLogger(__name__)

CONTENT_BASE_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "content")

# Folder name per track. Note "advance", not "advanced" — that is how the
# folder is spelled on disk, and the frontend roster matches it.
LEVELS = ("beginner", "intermediate", "hardware", "advance", "research")


@lru_cache(maxsize=1)
def _lesson_paths() -> dict:
    """Map lesson id -> (level, absolute path), built once by scanning the tree.

    Having this up front is what removes the per-request `os.path.exists` walk
    across four folders: a lookup that used to cost up to four stat calls is
    now a dict hit.
    """
    index = {}
    for level in LEVELS:
        folder = os.path.join(CONTENT_BASE_PATH, level)
        try:
            names = sorted(os.listdir(folder))
        except OSError:
            logger.warning("Lesson folder missing while indexing content: %s", folder)
            continue
        for name in names:
            if name.endswith(".json"):
                index[name[: -len(".json")]] = (level, os.path.join(folder, name))
    return index


@lru_cache(maxsize=None)
def load_lesson(lesson_id: str) -> dict:
    """The parsed JSON for one lesson.

    Raises FileNotFoundError for an unknown id, which is what the routes
    already translate into a 404.
    """
    entry = _lesson_paths().get(lesson_id)
    if entry is None:
        raise FileNotFoundError(f"{lesson_id}.json not found")

    _level, path = entry
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def public_lesson(lesson: dict) -> dict:
    """The lesson as a reader receives it: the knowledge check keeps its
    questions and options and loses its answers and explanations.

    The quiz is graded by /quiz/submit against the file, so an answer in the
    payload would be an answer any reader could take from the network tab.
    Returns a copy; `load_lesson`'s cached dict is shared and must not change.
    """
    quiz = lesson.get("quiz")
    if not quiz:
        return lesson
    return {
        **lesson,
        "quiz": [{"question": q["question"], "options": list(q["options"])} for q in quiz],
    }


@lru_cache(maxsize=len(LEVELS) + 1)
def lesson_summaries(level: str = "all") -> list:
    """Slug/title/level for every lesson, or for one track.

    The route slug is the file name (e.g. "qft", "vqe", "surface_code"). Some
    JSON files carry a different internal "id" (e.g.
    "quantum_fourier_transform"); using that here would produce links that 404,
    since lesson lookup goes by file name. Always expose the slug.
    """
    wanted = {level} if level in LEVELS else set(LEVELS)
    summaries = []

    # _lesson_paths() is built by walking LEVELS in order over sorted file
    # names, and dicts preserve insertion order, so iterating it reproduces the
    # order this listing has always been served in (track, then file name)
    # without a sort.
    for lesson_id, (lesson_level, _path) in _lesson_paths().items():
        if lesson_level not in wanted:
            continue
        summary = {"slug": lesson_id, "id": lesson_id, "title": lesson_id, "level": lesson_level}
        try:
            data = load_lesson(lesson_id)
            summary["title"] = data.get("title", lesson_id)
            summary["level"] = data.get("level", lesson_level)
        except (OSError, json.JSONDecodeError):
            # A malformed file should cost that one lesson its title, not the
            # whole listing. Previous behaviour, kept deliberately.
            logger.warning("Could not read lesson content for summary: %s", lesson_id)
        summaries.append(summary)

    return summaries


def lesson_level_on_disk(lesson_id: str) -> Optional[str]:
    """The track folder a lesson lives in, or None if there is no such lesson."""
    entry = _lesson_paths().get(lesson_id)
    return entry[0] if entry else None
