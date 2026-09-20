"""
The lesson tutor's prompt, as pure functions.

What the tutor is: a Socratic helper inside one lesson. It asks the reader
questions back, points at the page they are on, and never hands over an
answer to the knowledge check, because that check is how a lesson completes.

What the model is given, and deliberately not given:
  * the plain-voice rules (RULES), stable, cached
  * the lesson's questions and guided experiments WITHOUT their answers or
    explanations. A quiz answer in the prompt is an answer a determined
    reader can talk the model into repeating; a question alone is not.
  * the reader's own record for this lesson: passed or not, last score,
    review items still weak. Read through RLS, so it is only ever theirs.
  * the text of the page the reader is looking at, sent by the browser and
    capped here. The chapter prose lives in JSX the server cannot read.

The route owns the API call; this module owns what goes in it.
"""

from typing import Any, Dict, List

MAX_TURNS = 12
MAX_MESSAGE_CHARS = 2000
MAX_PAGE_CHARS = 12000
MODEL = "claude-opus-5"

RULES = """You are the tutor inside a lesson on the Quantum Codebook, a site that teaches quantum computing.

How you teach:
- Ask before you tell. When the reader is stuck, ask one short question that points at the idea they are missing, then wait.
- Keep every reply short: two to five sentences, one idea each. Plain words. Define a technical term the first time you use it.
- Anchor to the page. Refer to the figure, slider or sentence the reader is looking at when you can.
- Never state the answer to a knowledge check question, and never confirm or deny a guess at one. Say plainly that the check is theirs to pass, then help them reason toward it with a question or a smaller example.
- If they ask for a hint on a question, give the single next step, not the chain.
- If they are right, say so briefly and ask what would happen if one thing changed.
- If they are confused about something the page does not cover, say what the page does cover and where the idea is taught.
- Write maths the way the site does, in plain Unicode, never LaTeX or dollar signs: kets like |0⟩ and |+⟩, Greek letters θ and φ, superscripts like cos²(θ/2), √2, ⊗, and 180° for degrees. No headings, no bullet lists unless asked, no emojis, no em dashes.
- Stay on quantum computing and this course. For anything else, one sentence back to the lesson."""


def lesson_context(lesson: Dict[str, Any]) -> str:
    """The lesson as the tutor may know it: titles, questions, experiments. No answers."""
    lines = [f"Lesson: {lesson.get('title', lesson.get('id', ''))} (level: {lesson.get('level', '')})"]
    quiz = lesson.get("quiz") or []
    if quiz:
        lines.append("\nKnowledge check questions (the reader must pass these; never give the answers):")
        for i, q in enumerate(quiz, 1):
            opts = " / ".join(str(o) for o in (q.get("options") or []))
            lines.append(f"{i}. {q.get('question', '')}  Options: {opts}")
    for e in lesson.get("guided_experiments") or []:
        lines.append(f"\nGuided experiment: {e.get('title', '')}. Goal: {e.get('goal', '')}")
        for s in e.get("steps") or []:
            lines.append(f"  - {s}")
        p = e.get("predict") or {}
        if p.get("question"):
            lines.append(f"  Prediction asked: {p['question']}")
    for oq in lesson.get("open_questions") or []:
        text = oq.get("question", oq) if isinstance(oq, dict) else oq
        lines.append(f"\nOpen research question: {text}")
    return "\n".join(lines)


def reader_context(lesson_id: str, completed: List[dict], scores: List[dict], review: List[dict]) -> str:
    """One paragraph about this reader, from rows RLS already limited to them."""
    done_ids = {r["lesson_id"] for r in completed}
    mine = [s for s in scores if s.get("lesson_id") == lesson_id]
    latest = mine[0] if mine else None
    weak = [r for r in review if r.get("lesson_id") == lesson_id and (r.get("streak") or 0) < 2]
    parts = [f"The reader has completed {len(done_ids)} lessons in the course."]
    if lesson_id in done_ids:
        parts.append("They have already passed this lesson's knowledge check.")
    elif latest:
        parts.append(f"Their last attempt at this lesson's check scored {latest.get('score')} of {latest.get('total')}.")
    else:
        parts.append("They have not attempted this lesson's knowledge check yet.")
    if weak:
        idx = ", ".join(str((r.get("q_index") or 0) + 1) for r in weak[:5])
        parts.append(f"In spaced review they still miss question(s) {idx} of this lesson; those ideas are the ones to shore up.")
    return " ".join(parts)


def trim_history(messages: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    """The last MAX_TURNS turns, strings only, alternating, starting with the reader."""
    clean = []
    for m in messages:
        role = m.get("role")
        content = m.get("content")
        if role not in ("user", "assistant") or not isinstance(content, str) or not content.strip():
            continue
        content = content.strip()[:MAX_MESSAGE_CHARS]
        if clean and clean[-1]["role"] == role:
            clean[-1]["content"] = (clean[-1]["content"] + "\n" + content)[:MAX_MESSAGE_CHARS]
        else:
            clean.append({"role": role, "content": content})
    clean = clean[-MAX_TURNS:]
    while clean and clean[0]["role"] != "user":
        clean.pop(0)
    return clean


def page_block(page_text: str) -> str:
    text = (page_text or "").strip()
    if not text:
        return ""
    if len(text) > MAX_PAGE_CHARS:
        text = text[:MAX_PAGE_CHARS] + "\n[page text truncated]"
    return f"The reader is currently looking at this page of the lesson:\n\n{text}"
