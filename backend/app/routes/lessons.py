"""
Lesson content endpoints.

The JSON itself is loaded and cached by `services/lesson_content.py`; these
routes are just the HTTP shape around it. They previously read and parsed every
file from disk on each request — see the note in that module.
"""

from fastapi import APIRouter, HTTPException, Request

from app.services.lesson_content import load_lesson, lesson_summaries
from app.auth import get_optional_user
from app.services.access import is_lesson_free, get_all_free_lessons

router = APIRouter()


@router.get("/")
def get_lessons(level: str = "all"):
    return {"lessons": lesson_summaries(level)}


@router.get("/access")
def get_lesson_access():
    """Return the list of lessons that are free to view."""
    return {"free_lessons": get_all_free_lessons()}


@router.get("/{lesson_name}")
def get_lesson(request: Request, lesson_name: str, level: str = None):
    # `level` is accepted for backwards compatibility with existing callers but
    # no longer narrows the search: a lesson id is unique across the whole
    # content tree (CLAUDE.md: "a lesson's canonical id is its content file
    # name"), and the id -> path index resolves it in one lookup.

    # Access gating: only authenticated users or free lessons are allowed.
    user = get_optional_user(request)
    if not user and not is_lesson_free(lesson_name):
        raise HTTPException(
            status_code=403,
            detail="This lesson requires an account. Please sign in to continue."
        )

    try:
        return load_lesson(lesson_name)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Lesson not found")
