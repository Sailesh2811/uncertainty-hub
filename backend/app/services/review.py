"""
Spaced retrieval for the "Daily Five".

Pure functions only: what a lesson's review questions are, how to grade one,
and when to ask it again. The route owns the database; this module owns the
rules, so the test can pin them without a fake client.

The schedule is a fixed ladder, not SM-2. SM-2 tunes an "ease" per card from
a five-point self-rating, and a multiple-choice click gives one bit. With one
bit the ladder is what SM-2 collapses to anyway: right moves you one rung up,
wrong sends you back to the bottom.
"""

from datetime import datetime, timedelta, timezone

from app.services.lesson_content import load_lesson
from app.services.lesson_index import completes_by_exploring

# Days until the next ask: the first correct answer earns INTERVALS[0], the
# next INTERVALS[1], and so on; the top rung holds.
INTERVALS = (1, 3, 7, 14, 30, 60)
DAILY_COUNT = 5

# The day's reward for clearing the queue (0017): 15 credits for each question
# answered and 5 more for each one right, counted up to the day's limit. A
# full Daily Five pays 75 to 100, a full Daily Ten 150 to 200, and a day with
# fewer questions due pays for the ones there were.
REWARD_PER_ANSWER = 15
REWARD_PER_CORRECT = 5


def reward_for(answered, correct, limit):
    answered = min(answered, limit)
    correct = min(correct, answered)
    return REWARD_PER_ANSWER * answered + REWARD_PER_CORRECT * correct


def review_questions(lesson_id):
    """The gradable questions of a lesson, or [] for a lesson with no quiz."""
    if completes_by_exploring(lesson_id):
        return []
    try:
        lesson = load_lesson(lesson_id)
    except Exception:
        return []
    return list(lesson.get("quiz") or [])


def public_question(lesson_id, q_index, question):
    """The question as the client sees it: no answer, no explanation."""
    return {
        "lesson_id": lesson_id,
        "q_index": q_index,
        "question": question["question"],
        "options": list(question["options"]),
    }


def grade(question, option):
    return option == question["answer"]


def reschedule(row, correct, now=None):
    """The row's new schedule after one answer.

    `row` needs `streak`, `seen`, `correct`; the result is the columns to write.
    """
    now = now or datetime.now(timezone.utc)
    streak = row["streak"] + 1 if correct else 0
    interval = INTERVALS[min(streak - 1, len(INTERVALS) - 1)] if correct else 1
    return {
        "streak": streak,
        "interval_days": interval,
        "due_at": (now + timedelta(days=interval)).isoformat(),
        "seen": row["seen"] + 1,
        "correct": row["correct"] + (1 if correct else 0),
    }
