---
paths:
  - "backend/content/**"
  - "frontend/src/components/chapters/**"
  - "frontend/src/lib/lessonContent.js"
  - "frontend/src/components/LessonContentRenderer.jsx"
---

# Lesson content and the chapter format

Moved out of the root CLAUDE.md so they load only when working on lesson content. The plain-voice rule (no em dash) stays in the root file.

## How a lesson is rendered

- **A lesson is rendered one of two ways, and the registry decides which.** The default is generated: the JSON in `backend/content` is walked into MDX by `lib/lessonContent.js` and rendered by `LessonContentRenderer.jsx`. JSON strings may contain `<Formula />`, `<GateSequence />` and `<Callout />` plus inline LaTeX, so content edits are code-adjacent. A lesson listed in `components/chapters/chapterRegistry.js` opts out and supplies a **hand-built chapter** instead: numbered parts, purpose-built SVG figures, a section rail, and the lab and knowledge check moved to the end, because a generated document cannot say "read this paragraph while looking at that figure" and cannot put an interactive lab after the vocabulary its controls assume. Such a lesson keeps its `simulation`, `guided_experiments` and `quiz` in JSON (the chapter does not replace those) and drops its `theory` (it does). `lessonContent.test.js` asserts every lesson renders non-empty MDX and reads `CHAPTER_LESSON_IDS` to exempt the chapter-backed ones, so removing the JSON theory without adding the chapter correctly fails the suite. Chapters are heavy and therefore lazy; `ChapterOutlet.jsx` does the lookup so no page looks a component type up mid-render. Every lesson in the roster is a chapter today; the generated renderer is kept, lazily, for a lesson added without one.
- **A long chapter is paginated, and the numbering must survive the cut.** `components/chapters/chapterPages.js` groups a chapter's parts into pages, each with its own URL (`/lesson/:id/:slug`). The chapter is still written as one continuous argument: part numbers and figure numbers run across the whole chapter, because the prose says "as Fig. 8 showed" and those references have to keep pointing at the same picture whichever page you are on. The module is data-only and cheap to import, so the router and the pager can read the page list without pulling in the lazy chapter component. An unknown or missing `:slug` resolves to page 0 rather than a 404, because every link written before pagination existed points at `/lesson/:id` with no segment. First page carries the cover. `chapterPagesFor()` appends a **practice page** (slug `practice`, no parts) to every chapter, and that page alone carries the exit panel, the lab and the knowledge check (or, for research, the open questions and the reading sentinel), which is where the lesson is completed. The page lists in `chapterPages.js` are the reading pages only, and a reading page's lede must not promise the lab or the check (`chapterPages.test.js`).
- **Figure numbers come from a declared list, never from render order.** A chapter declares `figureOrder` once and `<Figure id>` looks itself up in it. Hand-writing "Fig. 4" means an inserted figure renumbers the markup but not the prose referring to it; a render-order counter has to mutate during render and is unsafe under concurrent rendering. An unregistered id still renders, warns in dev, and shows no number.
- **The frame is shared, not copied.** A chapter calls `useChapterPage(id, page)` (`components/chapters/useChapterPage.js`) for `pages`, `show`, `isFirstPage`, `isLastPage` and the memoised `rail`, renders `<ChapterPageOpen pages index />` on pages two and up, and passes `lessonId` to `<ChapterCover>`. The cover derives its eyebrow (`Course N · Lesson i of n · Level L`, from `lib/courses.js`) and its Reading row (page count from `chapterPages.js`, minutes from `lib/lessonMeta.js`); a chapter writes only its Assumes, Figures, Practice and Ends with rows and its outcomes, and those must be true counts. `lessonMeta.test.js` fails when a chapter's length drifts a quarter away from its minutes.
- **Lessons are named, never numbered.** Refer to another lesson with `<LessonLink id="qft" />` (`components/LessonLink.jsx`, the roster title as a link), or by name in a plain string prop. "Chapter 9" pointed at a different lesson depending on which numbering the author had in mind. The Assumes row lists only lessons earlier in course order (`lib/courses.js`), as links.
- **Every quiz-track lesson has at least five questions** (`backend/tests/test_quiz_length.py`): at the 0.7 pass mark five allows one miss, three allow none. Append new questions; review rows are keyed by quiz index.

## Lesson Writing Standard

Use this standard when writing or revising lesson and chapter content.

- **Write for the first serious learner.** Assume the student is motivated but new to the topic. Do not assume they already know physics, linear algebra or circuit notation unless the lesson has explicitly taught it.
- **State the exact idea first.** Give the direct technical sentence before the analogy. Example: "Amplitude is not probability. Probability is the squared magnitude of amplitude." Then use an analogy or figure if it helps.
- **Define terms immediately.** Terms like amplitude, phase, basis, unitary, eigenvalue, Hamiltonian, oracle and syndrome are allowed, but define them in the same paragraph where they first matter.
- **Keep sentences short.** Prefer one idea per sentence. Split long cause-and-effect chains into two or three sentences.
- **Avoid clever wording in core explanations.** Do not make the student decode phrases like "the whole machine", "smuggled in", "least interesting", "does real work" or "no business doing". Use that voice only in optional callouts if the precise meaning is already clear.
- **Use stable labels.** If a figure, slider or formula uses `θ`, `φ`, `α`, `β`, `|0⟩` or `|1⟩`, repeat the same label in the prose. Do not rename the same thing halfway through a lesson.
- **Separate similar ideas.** Do not teach amplitudes, probabilities, phase and measurement collapse in one paragraph. Each concept gets its own step, figure or self-check.
- **Make captions self-contained.** A student should understand what to look at, what changes and what conclusion to draw without rereading the full section.
- **Make labs instructional.** Lab steps should use direct verbs: set, drag, measure, compare, notice. Avoid commentary inside steps unless it tells the student exactly what to verify.
- **Quiz explanations should correct the misconception.** Say why the right answer is right and name the common wrong move in plain language.
- **End each section with a literal takeaway.** The takeaway should be short enough to remember and precise enough to use in the next lesson.
