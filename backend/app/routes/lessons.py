"""
Lesson content endpoints.

The JSON itself is loaded and cached by `services/lesson_content.py`; these
routes are just the HTTP shape around it. They previously read and parsed every
file from disk on each request — see the note in that module.
"""

from fastapi import APIRouter, HTTPException

from app.services.lesson_content import load_lesson, lesson_summaries

router = APIRouter()


@router.get("/")
def get_lessons(level: str = "all"):
    return {"lessons": lesson_summaries(level)}


@router.get("/{lesson_name}")
def get_lesson(lesson_name: str, level: str = None):
    # `level` is accepted for backwards compatibility with existing callers but
    # no longer narrows the search: a lesson id is unique across the whole
    # content tree (CLAUDE.md: "a lesson's canonical id is its content file
    # name"), and the id -> path index resolves it in one lookup.
    try:
        return load_lesson(lesson_name)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Lesson not found")
