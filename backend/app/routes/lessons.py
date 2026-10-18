"""
Lesson content endpoints.

The JSON itself is loaded and cached by `services/lesson_content.py`; these
routes are just the HTTP shape around it. They previously read and parsed every
file from disk on each request — see the note in that module.
"""

from fastapi import APIRouter, HTTPException, Request

from app.services.lesson_content import load_lesson, lesson_summaries, public_lesson
from app.auth import get_authenticated_user
from app.services.access import get_all_free_lessons
from app.services.entitlements import require_lesson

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

    # Every lesson needs an account (401 from get_authenticated_user); past
    # the first two, it needs Pro or its course unlocked (402, see
    # services/entitlements.py). An unknown id is a 404, checked first so a
    # missing lesson does not read as a paywall.
    user = get_authenticated_user(request)
    try:
        lesson = load_lesson(lesson_name)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Lesson not found")
    require_lesson(user, lesson_name)
    # The knowledge check goes out without its answers or explanations: the
    # server grades it (/quiz/submit) and returns those after an attempt.
    return public_lesson(lesson)
