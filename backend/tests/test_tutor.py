"""What the tutor is told, and what it is never told."""

import os
from unittest.mock import patch

from app.services.lesson_content import load_lesson
from app.services.tutor import MAX_TURNS, RULES, lesson_context, site_context, strip_dashes, page_block, reader_context, trim_history
from app.routes.tutor import status


def test_lesson_context_carries_questions_but_never_answers():
    lesson = load_lesson("qubits_states")
    ctx = lesson_context(lesson)
    for q in lesson["quiz"]:
        assert q["question"] in ctx
        assert q["explanation"] not in ctx
    for e in lesson["guided_experiments"]:
        assert e["predict"]["question"] in ctx
        assert e["predict"]["explanation"] not in ctx
    assert "never give the answers" in ctx


def test_reader_context_names_state_from_rows_only():
    done = [{"lesson_id": "a"}, {"lesson_id": "b"}]
    assert "completed 2 lessons" in reader_context("c", done, [], [])
    assert "already passed" in reader_context("a", done, [], [])
    assert "scored 3 of 8" in reader_context("c", done, [{"lesson_id": "c", "score": 3, "total": 8}], [])
    weak = [{"lesson_id": "c", "q_index": 1, "streak": 0}, {"lesson_id": "c", "q_index": 4, "streak": 3}]
    assert "question(s) 2 of this lesson" in reader_context("c", done, [], weak)


def test_history_is_trimmed_merged_and_starts_with_the_reader():
    msgs = [{"role": "assistant", "content": "hi"}, {"role": "user", "content": "a"}, {"role": "user", "content": "b"},
            {"role": "tool", "content": "x"}, {"role": "assistant", "content": {"not": "text"}},
            {"role": "assistant", "content": " ok "}]
    out = trim_history(msgs)
    assert out == [{"role": "user", "content": "a\nb"}, {"role": "assistant", "content": "ok"}]
    long = [{"role": "user" if i % 2 == 0 else "assistant", "content": str(i)} for i in range(40)]
    trimmed = trim_history(long)
    assert len(trimmed) == MAX_TURNS and trimmed[0]["role"] == "user"
    assert len(trim_history([{"role": "user", "content": "x" * 5000}])[0]["content"]) == 2000


def test_page_block_caps_and_labels():
    assert page_block("   ") == ""
    block = page_block("y" * 20000)
    assert block.startswith("The reader is currently looking at") and "truncated" in block and len(block) < 12200


def test_status_reflects_the_key_and_the_dev_switch():
    with patch.dict(os.environ, {}, clear=False):
        os.environ.pop("ANTHROPIC_API_KEY", None)
        os.environ.pop("TUTOR_ALLOW_ANON", None)
        assert status() == {"enabled": False, "anon": False}
    with patch.dict(os.environ, {"ANTHROPIC_API_KEY": "k", "TUTOR_ALLOW_ANON": "true"}):
        assert status() == {"enabled": True, "anon": True}


def test_rules_match_the_renderer_and_the_voice():
    # MathContent typesets plain Unicode notation, not $...$ LaTeX, and the
    # content voice bans the em dash.
    assert "$" not in RULES.replace("dollar signs", "")
    assert "|0⟩" in RULES and "Sindhu" in RULES
    assert "—" not in RULES


def test_dashes_never_reach_the_reader():
    assert strip_dashes("phase — not amplitude — changes") == "phase, not amplitude, changes"
    assert strip_dashes("0–90 degrees") == "0-90 degrees"
    assert "—" not in RULES and "–" not in RULES


def test_site_context_names_every_level_and_keeps_the_voice():
    ctx = site_context()
    for level in ("beginner", "intermediate", "hardware", "advance", "research"):
        assert f"- {level}: " in ctx
    assert "/credits" in ctx and "/sandbox" in ctx
    assert "—" not in ctx and "–" not in ctx
