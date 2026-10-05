---
version: 1
slug: "frontend-src-pages-today-jsx"
primary_target: "frontend/src/pages/Today.jsx"
related_targets: ["frontend/src/pages/Dashboard.jsx","frontend/src/pages/Learn.jsx","frontend/src/pages/Lesson.jsx"]
---

# Surface: Today home (signed-in `/`), plus the Lineup world's first reach into Dashboard, Learn, Lesson frame

Mode: Operate. Laptop, focused session, often 20 minutes. Beginner-first, expert-fast.

Job: know in five seconds what to do now; do it without leaving the page.
Content: Daily Five due count and inline questions; resume target (lesson, chapter page); this week (public contest, one lab/project step, Sindhu prompt); current course progress; the whole 31-lesson roster; record strip (streak, course %, mastered, certificate, calendar).
States: reviews due / none due / review error (retry) / signed-out (landing, not Today) / progress loading (skeleton, never the local mirror) / course finished / all finished.
Untouched internals this round: labs, admin layout, notebook editor, project workspaces (they inherit tokens only).

## Direction contract

THESIS: Today is a lineup sheet. Whatever matters most today is the headliner, set biggest; everything else is billed smaller in the same face, down to the whole curriculum as a justified tail. It refuses the category dashboard: greeting, stat cards, progress rings, course-card grid.

OWN-WORLD: One saturated cobalt ground with white ink on billing surfaces; reading surfaces are the inverse (white sheet, night ink, cobalt heads). Sofia Sans Extra Condensed for everything billed, Sofia Sans for prose, JetBrains Mono for code only. Rules and size steps group; no cards, shadows, icon tiles, doodles or kickers. Active = inverted. Done = struck rule. Level is a word, not a hue. Tabular numerals everywhere.

STORY: The learner sees what is due, does it inline, watches the bill re-rank, and resumes exactly where they stopped; the tail shows the whole course and where they stand in it.

FIRST VIEWPORT: Top bar (wordmark, four nav names, due count, account). Narrow left column: date, streak, contest. Main: headliner line at ~9vw ("3 QUESTIONS DUE", about 2 min, START), second billing RESUME line ~4.5vw, third billing THIS WEEK ~2.4vw, course line, justified roster tail. Primary action is the headliner's START, inline.

FORM: festival lineup poster (dealt challenger posters-covers-sleeves-festival-lineup-poster, won by user choice); seed key 56aec15b. Signature interaction: re-billing, the finished headliner takes a struck rule and steps down while the next item steps up (size-step, reduced-motion instant).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
