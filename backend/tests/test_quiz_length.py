"""
Every quiz-track knowledge check is long enough to forgive one mistake.

A lesson completes when its knowledge check scores at least PASS_MARK (0.7),
graded with >=. On a three question check that bar is 3 of 3, because 2 of 3
is 0.67: one slip, or one question the reader genuinely disagrees with, and
the lesson cannot be completed. Five is the floor the course settled on: one
wrong answer still passes (4 of 5 is 0.8), and no single question is more
than a fifth of the score.

The research track is exempt because it has no quiz and completes on reading.

Note on adding questions: append them. A review row names a question by its
index in the `quiz` array, so inserting or reordering moves a reader's
schedule onto a different question.
"""

import os

import pytest

from app.routes.progress import PASS_MARK
from app.services.lesson_content import CONTENT_BASE_PATH, LEVELS, load_lesson

MIN_QUESTIONS = 5

QUIZ_LEVELS = [level for level in LEVELS if level != "research"]


def _quiz_lessons():
    ids = []
    for level in QUIZ_LEVELS:
        folder = os.path.join(CONTENT_BASE_PATH, level)
        for name in sorted(os.listdir(folder)):
            if name.endswith(".json"):
                ids.append(name[: -len(".json")])
    return ids


LESSON_IDS = _quiz_lessons()


def test_found_the_quiz_lessons():
    # Guards against the suite passing because the content path moved.
    assert len(LESSON_IDS) > 10


def test_the_floor_forgives_exactly_one_mistake():
    # The floor is derived from the pass mark, so if the mark moves this says
    # whether the floor has to move with it.
    assert (MIN_QUESTIONS - 1) / MIN_QUESTIONS >= PASS_MARK


@pytest.mark.parametrize("lesson_id", LESSON_IDS)
def test_every_quiz_lesson_has_at_least_five_questions(lesson_id):
    quiz = load_lesson(lesson_id).get("quiz") or []
    assert len(quiz) >= MIN_QUESTIONS, (
        f"{lesson_id} has {len(quiz)} quiz questions, under the floor of "
        f"{MIN_QUESTIONS}; append questions rather than inserting them"
    )


@pytest.mark.parametrize("lesson_id", LESSON_IDS)
def test_every_question_is_gradable(lesson_id):
    # grade_option compares the chosen option string with `answer`, so the
    # answer must be one of the options, spelled exactly, and the options must
    # be distinct or two buttons would grade the same.
    for i, item in enumerate(load_lesson(lesson_id).get("quiz") or []):
        options = item.get("options") or []
        assert item.get("question"), f"{lesson_id} quiz[{i}] has no question"
        assert len(options) >= 2, f"{lesson_id} quiz[{i}] has fewer than two options"
        assert len(set(options)) == len(options), f"{lesson_id} quiz[{i}] repeats an option"
        assert item.get("answer") in options, f"{lesson_id} quiz[{i}] answer is not an option"
        assert item.get("explanation"), f"{lesson_id} quiz[{i}] has no explanation"
