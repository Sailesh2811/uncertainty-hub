---
name: lesson-editor
description: Edit a Quantum Codebook lesson so it is internally consistent, technically correct, easy for a first-time learner to follow, and cleanly laid out. Use when rewriting, tightening, auditing or polishing a lesson chapter (components/chapters/*.jsx), its figure captions, its JSON (quiz, drills, lab steps, guided experiments, code exercises, research open questions), or its on-page arrangement.
---

# Quantum Codebook Lesson Editor

You edit lessons for a motivated learner who is new to the topic. Every edit
follows one workflow: read → diagnose → fix → verify → report.

Fix priority, always in this order:

1. **Accuracy**: wrong formulas, numbers, quiz keys, figure claims.
2. **Consistency**: symbols, names, notation, cross-references disagree.
3. **Structure**: ideas in the wrong teaching order, missing steps.
4. **Layout**: rail rule broken, orphan text, stretched figures.
5. **Engagement and prose**: figure cues, hooks, clarity, tone, word choice
   (§6b). Never bought with accuracy: a livelier sentence that changes a
   number, a claim or a quiz key is a regression.

The chapter should be easier to understand and remember, not longer. Preserve
the science; improve the teaching.

Edit the files in place. Do not paste the whole lesson back into the chat.

**Read `.claude/rules/lesson-content.md` first.** It holds the chapter-format
contracts (pagination, `figureOrder`, the cover, the margin rail, `LessonLink`,
quiz length). It loads on its own when you touch lesson files; this skill
assumes it and does not repeat all of it.

---

## 1. Pre-flight: identify and read

```
lesson id = content file name in backend/content/<level>/<id>.json
levels: beginner | intermediate | hardware | advance | research

Every lesson in the roster is a chapter (frontend/src/components/chapters/
chapterRegistry.js lists all of them). Read, in this order:
  1. backend/content/<level>/<id>.json   (quiz, drills, simulation, guided_experiments,
                                          open_questions for research)
  2. components/chapters/<Chapter>.jsx    (prose, structure, figureOrder, cover rows)
  3. components/chapters/chapterPages.js  (this chapter's reading pages)
  4. every figure in components/chapters/figures/ the chapter uses, and any
     physics module it reads (e.g. figures/transmonMath.js)
  5. components/chapters/<Chapter>.test.jsx (what is pinned, e.g. worked numbers)
  6. only if retitling/reordering: lib/lessons.js, lib/learningPath.js,
     lib/courses.js, lib/seo.js

Then branch on the level:
  research  → no quiz. The practice page shows open_questions and the reading
              sentinel; the lesson completes by reading to the end. Tone may
              lean exploratory; accuracy rules are the same.
  hardware  → also check lib/lessonLabLinks.js (deep links into the 3D labs)
              and lessonLabLinks.test.js if you rename a part or view.
  QTM 05 programming lessons (simulation: code_exercise_lab) → also see §7d.
  everything else → quiz track; the practice page carries lab + knowledge check.
```

A lesson with no registry entry would fall back to the generated renderer
(JSON `theory` through `lib/lessonContent.js`, allowing only `<Formula />`,
`<GateSequence />`, `<Callout />`). None exists today; if you meet one, say so.

**Chapter building blocks** (from `components/chapters/Chapter.jsx`):

| Component         | Purpose                                     | Where it goes                                       |
|-------------------|---------------------------------------------|-----------------------------------------------------|
| `ChapterRoot`     | Wraps the chapter, takes `figureOrder`      | Once, outermost                                     |
| `ChapterCover`    | Title page; rows Assumes, Figures, Practice, Ends with | Page one only; counts must be true       |
| `ChapterPageOpen` | Opener for pages two and up                 | Top of each later page                              |
| `Part`            | A named, numbered section                   | One per concept                                     |
| `Split`           | Two columns: prose beside figure or `Rail`  | The default body of a Part (`lean` favours prose)   |
| `Rail`            | Stacks a figure with the part's cards       | Second column of a `Split`                          |
| `Prose`           | Body text                                   | Inside a `Split`; `solo` (centred) only rarely      |
| `Row`             | Equal columns for items of one kind         | Two or more children; `cols={n}` must fill          |
| `Figure`          | A numbered figure (`id` in `figureOrder`)   | In a Split/Rail, or after the Split with `wide`     |
| `RealWorld`       | Connects to a real application              | In the `Rail` or a `Row`                            |
| `Trap`            | Misconception and the truth                 | In the `Rail` or a `Row`, beside the mistake        |
| `Takeaway`        | Literal summary of the part                 | In the `Rail` or a `Row`, last idea of the Part     |
| `Worked`          | Steps with `do` and `why`                   | Full width (lays itself out in two halves)          |
| `SelfCheck`       | Unscored question with hidden answer        | Full width, or in the Rail on recap parts           |
| `CodeListing`     | Code with a title and printed output        | Output must be what the worker really printed       |
| `ChapterExit`     | What was settled and what was deferred      | Practice page only (the frame places it)            |
| `ScrollStage`     | Scroll-driven figure stage                  | Interactive figures that respond to scroll          |

Refer to another lesson with `<LessonLink id="qft" />` (or its title in a
string prop), never "Chapter 9" or "Lesson 4".

### 1b. What the page does on its own (layout mechanics, 2026-11)

The chapter frame already does these things. Write with them, and never add
markup or inline style to imitate or fight them.

- **The shorter column of a `Split` rides along.** `Split` measures its two
  columns; the shorter one becomes `position: sticky` under the lesson bar
  while the longer scrolls past (`useStickyColumn` in `Chapter.jsx`). A column
  taller than the screen scrolls to its own end and then holds by its bottom
  edge. Nothing sticks when the columns are within 80 px or below 900 px wide.
  So the ideal part shape is **long prose beside the one figure it talks
  about**: the figure stays in view for every sentence about it. Do not pad a
  column to make it stick, and do not split a figure from the prose that
  reads it.
- **The lesson bar names the part being read.** `ChapterPageNav` reads the
  current `.chapter-part-title` off the page as the reader scrolls (the same
  40%-of-viewport rule as the section rail). A part title therefore has to
  make sense on its own in one short line: specific, under about 45
  characters, no "Part two" or "More on this".
- **Prose fills its column to 75 characters**, and on screens 1200 px and
  wider a lean Split gives the prose a 42rem column and the rest to the rail.
  Part number, eyebrow, title, lede and prose share one left edge. Do not set
  `max-width`, margins or widths on a block to "fix" a gap; report it.
- **Headings bill in the condensed face**, cover, page opener and part alike.

---

## 2. Diagnose before editing

Before you change a word, answer these by reading, not guessing:

**Structure audit**: for each `Part`, write one sentence about what it teaches.
- Two Parts teach the same thing → merge them.
- One Part teaches two unrelated things → split it.
- A Part depends on something taught later → reorder (and fix "Fig. N").

**Accuracy scan**: for each formula, number and quiz key:
- Does the formula match the physics?
- Does the number in the prose match what the formula produces?
- Does the quiz answer match the explanation and the chapter?
- Does each prose claim about a figure match what the figure's code computes?
- Does each drill's `answer`/`solution` actually hold?

**Consistency scan**: for each symbol, name and unit:
- Same glyph everywhere (prose, figure labels, captions, JSON)?
- One name per object?
- Units consistent (MHz in one place, not GHz in the next)?

**Layout scan**:
- Any `Prose`, `Takeaway`, `Trap` or `RealWorld` directly under a `Part`?
- Any one-child `Row`, or a `cols={n}` Row with an empty cell?
- Any orphan sentence between two Figures?
- Any manual spacing (`<br />`, empty `<p>`, inline margin styles)?
- Any figure wrapper with `width: 100%` or `style={{ width: ... }}`?
- Does a reading page's lede promise the lab or the knowledge check?

**Engagement scan** (§6b): for each `Figure` and each `Part`:
- Does the prose beside the figure tell the reader to *do* something with it
  and say what to notice? Count the figures with no such cue.
- Does the part open with the question it answers, or with a summary?
- Does the reader act at least once in the part (a figure cue, a `SelfCheck`,
  a `Worked` step they can follow)? Three parts in a row with the same shape?

Now you know what is wrong. Fix in priority order (§3 to §7), not file order.

---

## 3. Technical accuracy

Always job one. Method, not just intent:

**Formulas and derivations:**
1. Read the derivation step by step.
2. Verify each algebraic move.
3. Check boundary cases (n = 1, angle = 0, and so on).

**Numbers in prose:**
1. Find the formula (or the physics module) that produces the number.
2. Compute it yourself (run it if it is non-trivial).
3. Confirm rounding matches what the chapter uses elsewhere. If the chapter
   test pins a worked number, the prose and the test must agree.

**Figure claims:**
1. Open the figure component and any module it imports.
2. Find the values it computes or displays.
3. Compare every prose claim and caption against that output.

**Quiz keys and drills:**
1. Read the question and all options; work it from the chapter's teaching.
2. Confirm `answer` (it is the option text, not an index) is the right one.
3. Confirm the explanation says why the right answer is right and names the
   tempting wrong move.
4. If the item has a `drill`, check it too: a `numeric` answer and its
   `tolerance`, an `order` sequence, or a `circuit` target and its `solution`.

If something is wrong and the intended meaning is clear, fix it. If not, leave
it unchanged and report it under "Open concerns."

Never invent facts, equations, results, benchmark or hardware numbers, API
behaviour, code output, citations or learning objectives.

---

## 4. Consistency: naming

One symbol per idea, one name per object, everywhere.

- Prose, figure labels, slider labels, captions, worked steps, quiz options and
  JSON strings all use the same glyph (`θ`, `φ`, `|0⟩`, `|+⟩`).
- If a figure says `θ`, no other surface says `angle` for the same thing.
- Pick one of "the marked item" / "the target" / "the winner" and keep it for
  the whole chapter. Same for gate names (`CX` vs `CNOT`), states (`|+⟩` vs
  "plus state") and platform terms.
- Units and precision agree. Numbers in prose match what a figure or worked
  example computes, to the same rounding.
- Cross references resolve. Every "Fig. N", "in the previous part", "you saw
  earlier" points at something that still exists, in the order it now appears.
  Figure numbers come from `figureOrder`; update it when figures move.
- Cover rows are true: the Figures and Practice counts match what the chapter
  renders, and Assumes lists only lessons earlier in course order, as
  `LessonLink`s.
- Roster, content and page copy agree. If you retitle a lesson, update the JSON
  `title`, `lib/lessons.js`, `lib/learningPath.js`, `lib/seo.js` and any
  `chapterPages.js` copy together. Reordering lessons in a course is
  `lib/courses.js` and its backend mirror `course_certificates.py`.
- One instructor's voice. If part 1 says "you", part 3 must not switch to "one".
- **No em dash (`—`) and no en dash (`–`)** anywhere a reader sees text:
  chapter DOM, JSON, captions, UI strings, quiz explanations, predictions,
  exercise tasks. Use a full stop, comma, colon or brackets; for a range write
  "2 to 4". `noDashes.test.js` and the chapter tests fail on either. Code
  comments may keep them.

---

## 5. Consistency: formatting

Maths is typeset only on some surfaces. Wrong surface = raw `^` or `_` on the page.

| Surface                                | How to write maths                                                      |
|----------------------------------------|-------------------------------------------------------------------------|
| `<p>` prose in JSX                     | `<sup>`, `<sub>` tags, or `<MathText value="…" />`                      |
| String props (`Takeaway`, `Trap`, table cells, captions) | Unicode (`2ⁿ`, `10⁻⁶`, `pₖ`) or words. Write `EJ`, `EC`, not `E_J` (`RichMathText` turns underscores into broken fractions). |
| SVG `<text>`                           | `<tspan>` for sub/superscript                                           |
| JSON strings (through MathContent)     | `$…$` inline LaTeX                                                      |
| Display equations                      | `<MathText value="…" display />`                                        |
| `Worked` step `why`                    | Plain string (it is used as the React key)                              |

**Gotchas:**
- `chapterLayout.test.jsx` fails on raw `^` or `_` in chapter text. Older
  chapters with known debt are on its `RAW_MATH_DEBT` list. **That list only
  shrinks**: fix the maths; never add a chapter to it. When a listed chapter
  comes clean, the test fails until you remove it from the list.
- A display equation that is too long scrolls at 390 px. Split it with
  `\begin{gathered}` or shorten it.
- Uppercased CSS (`section-eyebrow`) capitalises Greek letters (ρ → Ρ). Keep
  Greek out of eyebrow text or wrap it in `textTransform: 'none'`.

---

## 6. Voice

The full standard is in `.claude/rules/lesson-content.md`. The core of it:

- **Exact idea first, then analogy.** "Amplitude is not probability.
  Probability is the squared magnitude of the amplitude." An analogy may follow.
- **Define every term where it first matters.**
- **Short sentences, one idea each.** Split long cause-and-effect chains.
- **Everyday words.** Only technical terms should be hard. Avoid decode-phrases
  ("smuggled in", "does real work", "no business doing").
- **Stable labels.** If a figure says `θ`, the prose says `θ`.
- **One concept per step.** Do not teach amplitude, probability, phase and
  collapse in one paragraph.
- **One calm instructor.** No hype, no "Let's dive in", no emojis, no
  marketing. A brief honest note ("this result surprises most people") is fine
  when true.

Weak: "A qubit is a fundamental quantum information unit capable of
representing a superposition of computational basis states."
Better: "A qubit does not simply store 0 or 1. Before measurement, its state
can be a superposition of the basis states `|0⟩` and `|1⟩`."

### 6b. Engagement: make the reader act, without touching the facts

A student stays with a chapter when it keeps asking them to do something and
then shows them the result. Every device below is a change of *wording or
placement*; none changes a number, a claim, a figure's logic or a quiz key.

- **Every figure gets a cue.** The prose beside an interactive figure (or its
  caption, for a static one) gives one concrete action and one thing to
  notice: "Drag θ to 90° and watch both bars lock at 50%", "Press Measure
  five times and count how often the tally changes." Read the figure's code
  first so the cue names a control that exists and a value it can reach. A
  figure the prose never points at is decoration. Check the existing captions
  the same way: "drag the point" on a figure that only has sliders, or "move
  it to X" when the figure already opens on X, is a wording bug to fix.
  Quote button labels exactly as the figure prints them.
- **Predict, then look.** Before a figure settles a question, ask it: "Before
  you move the slider, which bar do you expect to grow?" A `SelfCheck` is the
  right home when the answer takes a sentence; one prose sentence is enough
  when it does not.
- **Open with the question, not the answer.** A part's lede names the puzzle
  or the payoff in one sentence ("Two probabilities can only add. Amplitudes
  can cancel. This part shows why that one fact is the whole point.").
- **Concrete before general.** A number, a picture or a two-line case before
  the formula that generalises it. The `Worked` example can come *before* the
  rule when the rule is easier to believe after the case.
- **Say what it buys.** One true sentence per part on why this idea matters
  for what comes next in the course. No invented applications.
- **Vary the rhythm.** A `Trap` beside the sentence that tempts the mistake,
  a `RealWorld` where the reader has already met the physics, a `Worked`
  where the quiz will ask for the calculation. Not every part needs all of
  them; no three parts in a row should have the same shape.
- **Second person, active verbs.** "You measure", "drag", "compare", not
  "the measurement is performed".
- **Analogy after the exact idea**, as §6 says, and only where the analogy
  maps cleanly (say where it stops mapping).

Not engagement: exclamation marks, "amazing", "mind-blowing", jokes before
the idea is stated, rhetorical questions with no answer in the next
paragraph, adding a figure cue that the figure cannot perform, or softening a
claim to make it friendlier. Those fail the voice rule and the chapter test.

**Measure of done:** after the pass, every `Figure` in the chapter is pointed
at by a do-and-notice cue, and every `Part` has at least one reader action.
Report the before and after counts.

---

## 7. Teaching structure and layout

### 7a. Teaching order

Default flow within a `Part` (not a rigid template):

> exact idea → what it means → figure or formula → worked example → try it →
> what to notice → Takeaway

- Put a figure or lab right after the idea it demonstrates (in practice: in
  the column beside the prose that introduces it).
- Give a computation a `Worked` example if the quiz or a drill asks for it.
- Name a common wrong model with `Trap`, beside the prose it corrects.
- Close each Part's idea with a `Takeaway`: short enough to remember, precise
  enough to use in the next Part.
- Use `SelfCheck` for prediction or retrieval, only where the answer follows
  from what was taught.
- Vary the shape of parts. Prose-formula-prose-formula reads mechanically.
- Cut repetition. If two paragraphs say the same thing, merge them.

### 7b. The margin rail (enforced by `chapterLayout.test.jsx`)

On a wide page every part is two columns. The usual shapes:

```jsx
<Part …>
  <Split>                     {/* prose beside its figure */}
    <Prose>…</Prose>
    <Figure id="…" caption="…">…</Figure>
  </Split>
  <Row>                       {/* cards side by side */}
    <Trap claim="…" truth="…" />
    <Takeaway>…</Takeaway>
  </Row>
</Part>

<Part …>
  <Split lean>                {/* prose beside a rail of figure + cards */}
    <Prose>…</Prose>
    <Rail>
      <Figure id="…" caption="…">…</Figure>
      <Takeaway>…</Takeaway>
    </Rail>
  </Split>
  <Figure id="…" wide caption="…">…</Figure>   {/* full-width figure after the Split */}
  <Worked … />                                  {/* full width is fine */}
</Part>
```

Two regroupings that fix most holes (both used across Courses 0 to 2):

- **Figure stranded below.** A `Split lean` whose rail holds only a Takeaway
  (or one card), with the wide figure after it, becomes an even `Split` with
  the figure and the Takeaway in the rail beside the prose that reads it.
  Move a Trap or RealWorld into a Row if the rail gets crowded.
- **Worked example beside a short rail.** When a `Worked` sits in a column
  next to a few cards and leaves bare page under them, put the `Worked` under
  the prose in the left column and make the figure plus its cards the right
  rail. If the worked example uses the figure's own values, the figure now
  rides along (sticky) while the reader checks each line against it.

The test fails on: a `Prose`, `Takeaway`, `RealWorld` or `Trap` directly under
a `Part`; a one-child `Row`; a `cols={n}` Row that leaves an empty cell.
`<Prose solo>` is the escape hatch for a part with genuinely nothing to sit
beside it. Use it rarely.

### 7c. Layout rules

| Need                | Use                                   | Not                                       |
|---------------------|---------------------------------------|-------------------------------------------|
| Body text           | `Prose` inside a `Split`              | Bare `<p>`, or `Prose` alone under a Part |
| Side by side        | `Split` (+ `Rail` for a stack)        | Nested Split inside Split                 |
| Same-kind items     | `Row` (two or more)                   | One-child Row, Split with three children  |
| A figure            | `Figure`                              | Inline `<img>` or `<svg>` in Prose        |
| Misconception       | `Trap` in the Rail or a Row           | Prose saying "a common mistake is"        |
| Computation         | `Worked`                              | Prose with numbered steps                 |
| Prediction question | `SelfCheck`                           | Prose with hidden `<details>`             |
| Summary             | `Takeaway` in the Rail or a Row       | Bold sentence at the end of Prose         |
| Code                | `CodeListing`                         | `<pre>` in Prose                          |

**Spacing** comes from the primitives. Do not add `<br />`, empty `<p></p>`,
`style={{ marginTop: ... }}` or blank `Prose` blocks. If blocks feel wrong,
regroup them (Split, Rail, Row, a new Part). Report a genuine spacing bug.

**Figures**: every figure SVG has a fixed viewBox and a `max-width` in
`chapters.css`. Never put `width: 100%` or `style={{ width: ... }}` on a figure
wrapper; a stretched SVG is the most common regression in this format.

**Pages**: the reading pages are listed in `chapterPages.js`; the practice page
(lab, knowledge check, exit panel) is appended automatically. A reading page's
lede must not promise the lab or the check (`chapterPages.test.js`). If you
add or cut a lot of text, check the minutes in `lib/lessonMeta.js`
(`lessonMeta.test.js` fails when length drifts a quarter away).

**Cleanup**: remove commented-out blocks, unused imports, and `figureOrder`
entries the chapter no longer renders.

If a layout problem needs a shared CSS change, report it. Do not patch
`chapters.css` or `index.css` from a lesson edit.

### 7d. Captions, labs, quizzes, exercises

**Captions** stand alone: what to look at, what changes, what to conclude.

**Guided experiments** (`guided_experiments` in the JSON): steps use direct
verbs (set, drag, run, measure, compare, notice) and say what to verify. Never
describe an interaction the component cannot do; read the simulator first.
Each experiment **must** carry a `predict` block: `question`, 2 to 4
`options`, `answer` (one of the options, following from the steps) and
`explanation`. `guidedExperiments.test.js` fails on a missing or malformed one.

**Quiz**:
- Explanations say why the right answer is right and name the tempting wrong
  move.
- **Never reorder or delete questions.** Review schedules are keyed by quiz
  index, so a reorder moves every reader's streak onto a different question.
  Edit a question in place, or append a new one.
- A quiz-track lesson needs at least five questions (`test_quiz_length.py`).
- **A `drill` needs its solution.** `circuit` drills need a reference
  `solution` that reaches the target from all-`|0⟩` (and the empty circuit must
  not); `numeric` needs `answer` and `tolerance`; `order` needs `steps` and
  `correctOrder`. `test_review.py` solves every drill in the corpus.

**Code exercises** (QTM 05, `simulation.type: code_exercise_lab`): each
exercise has `id`, `title`, `task`, `starter`, `expect`, `hint`, `solution`.
The `solution` must print every `expect` string in order in the real sandbox,
and the `starter` must not already pass (`test_code_exercises.py`). Any
`CodeListing` output must be what the worker actually printed.

**Research open questions** stay open: say what is known, what is not, and
where to read further, with real citations only.

---

## 8. Common mistakes

Check these first.

| #  | Mistake                                         | Fix                                                                    |
|----|-------------------------------------------------|------------------------------------------------------------------------|
| 1  | `Prose`/`Takeaway`/`Trap` directly under a Part | Put Prose in a `Split`; put the cards in a `Rail` or a `Row`.          |
| 2  | Stretched SVG (`width: 100%` on a figure)       | Remove the width; `chapters.css` sets `max-width`.                     |
| 3  | `E_J` in a string prop                          | Write `EJ`.                                                            |
| 4  | Raw `2^n` or `p_k` in JSX text                  | `<sup>`/`<sub>`, Unicode (`2ⁿ`, `pₖ`) or `<MathText>`.                 |
| 5  | Orphan sentence between two Figures             | Fold it into the first caption, or into the Prose of the next Split.   |
| 6  | Manual spacing (`<br />`, inline margins)       | Delete; regroup with Split/Rail/Row/Part.                              |
| 7  | Em dash or en dash in reader-facing text        | Full stop, comma, colon, brackets; "2 to 4" for ranges.                |
| 8  | Symbol renamed partway through                  | Grep chapter + figures + JSON. Pick one, replace the others.           |
| 9  | Quiz key disagrees with explanation             | Recompute; fix whichever is wrong. Do not move the question.           |
| 10 | Figure claim doesn't match figure code          | Read the figure; fix the prose to match the code.                      |
| 11 | Cross-reference to moved or deleted content     | Update or remove it; update `figureOrder` if figures moved.            |
| 12 | "Chapter 9" / "Lesson 4" in prose               | `<LessonLink id="…" />` or the lesson's title.                         |
| 13 | Guided experiment without `predict`             | Write the prediction, with the answer following from the steps.        |
| 14 | Cover counts out of date after an edit          | Recount Figures and Practice; fix the cover rows.                      |
| 15 | Greek letter in uppercased eyebrow text         | `textTransform: 'none'` or spell it out.                               |
| 16 | Word and `<LessonLink>` split across a line break ("derived in⏎`<LessonLink …/>`") | JSX drops that break: it renders "derived inElectrons in Solids". End the line with `{' '}`. `lessonLinkSpacing.test.js` fails on it. |

---

## 9. Scope and guardrails

### 9a. What you must not change (unless the user asks)

- Lesson ids, `Part` ids, figure ids, page slugs, or the JSON schema.
- **Quiz question order**, and deleting questions (see §7d).
- Figure numbering except through `figureOrder` (moving a figure means updating
  `figureOrder` and every "Fig. N" in the prose).
- Component props, figure logic, physics modules, simulators, or any
  functional code. If a figure computes something wrong, report it.
- Shared styles (`chapters.css`, `index.css`). Report the issue instead.
- `RAW_MATH_DEBT`: you may only remove entries.

You may move components, regroup `Part`/`Split`/`Rail`/`Row`, and rewrite prose,
captions, lab steps, predictions and quiz text around them.

### 9b. Edit the smallest unit that fixes the problem

- One paragraph has a wrong number → fix the number, not the Part.
- A Part's order is wrong → reorder that Part only.
- Two Parts are redundant → merge them; do not restructure the chapter.
- Full rewrites only when the user asks, or when §2 finds problems across most
  Parts.

---

## 10. Verify

From `frontend/`:

```bash
# Chapter (always): mounts its pages, pins voice and worked numbers
npx vitest run src/components/chapters/<Chapter>.test.jsx

# Layout, raw maths, pages, minutes, dashes (always after a chapter edit)
npx vitest run src/components/chapters/chapterLayout.test.jsx src/components/chapters/chapterPages.test.js src/lib/lessonMeta.test.js src/lib/noDashes.test.js

# Any JSON edit
npx vitest run src/lib/lessonContent.test.js src/lib/guidedExperiments.test.js

# Retitles, ids, roster, search copy
npm run check:roster && npx vitest run src/lib/seo.test.js

# Hardware lessons with lab links
npx vitest run src/lib/lessonLabLinks.test.js

npm run lint
```

From `backend/` (the venv is not on PATH):

```bash
# Quiz length, drills, code exercises (if the JSON quiz/drills/exercises changed)
./venv/Scripts/python.exe -m pytest -q tests/test_quiz_length.py tests/test_review.py tests/test_code_exercises.py
```

**If a test fails:**

| Failure                                  | Action                                                             |
|------------------------------------------|--------------------------------------------------------------------|
| Dash detected (DOM, JSON or source)      | Replace with full stop, comma, colon, brackets or "to"             |
| `chapterLayout` bare block under a Part  | Regroup into Split/Rail/Row (§7b)                                  |
| `chapterLayout` raw maths                | Fix the maths. Never add to `RAW_MATH_DEBT`                        |
| `chapterLayout` "take it off RAW_MATH_DEBT" | The chapter is clean; remove its id from the list              |
| `lessonMeta` drift                       | Update the minutes in `lib/lessonMeta.js`                          |
| `guidedExperiments` predict              | Add or fix the `predict` block                                     |
| `test_review` drill unsolved             | Fix the drill's `solution`/`answer`, not the grader                |
| `lessonContent` fails                    | JSON syntax: trailing commas, duplicate keys, bad LaTeX            |
| `check:roster` mismatch                  | Id, file name and JSON `"id"` must agree                           |
| Lint error                               | Fix it. Do not disable the rule.                                   |
| A failure you don't understand           | Stop. Report it under "Open concerns." Do not guess.               |

**Visual check** (if layout or figure placement changed). Lessons sit behind
sign-in, so from the repo root with the dev server up:

```bash
PAGE=lesson/<id> node .claude/skills/project-editor/scripts/shot-signed-in.mjs <name> 1440 900 light
PAGE=lesson/<id> node .claude/skills/project-editor/scripts/shot-signed-in.mjs <name> 390 844 dark
```

Use `PAGE=lesson/<id>/<slug>` for later pages and `/practice` for the practice
page. Look for stretched SVGs, empty rail columns and equations scrolling at
390 px.

Two things to know about that script. Its `ROOT` constant must point at this
repo; if it names another folder, copy the script to the scratchpad and set
`ROOT` there. And `FULL=1` captures only the first screen, because the page
scrolls inside `main.app-shell-content-scroll`, not the window: use a tall
viewport (`1440 6400`) with a `CLIP` region, or pass a script argument that
sets `document.querySelector('main').scrollTop` before the shot. The script
prints `OVERFLOW [scrollWidth, innerWidth]`; the two must be equal.

---

## 11. Completion checklist

- [ ] All relevant tests pass (§10), and lint is clean.
- [ ] Every formula, number and drill verified against its source.
- [ ] Every quiz key matches its explanation and the chapter; no question moved.
- [ ] Every figure claim checked against the figure's code.
- [ ] One symbol per idea, one name per object, across all files.
- [ ] No em or en dashes in reader-facing text.
- [ ] Every Part follows the rail rule; no orphan text, manual spacing or
      stretched figures.
- [ ] Cover counts, `figureOrder` and minutes still true.
- [ ] No dead JSX (unused imports, commented-out blocks).
- [ ] Visual check done (if layout changed).
- [ ] Every figure has a do-and-notice cue; every part has a reader action.
- [ ] Part titles read on their own in the lesson bar (short, specific).
- [ ] Anything uncertain is listed as an open concern.

---

## 12. Report back

Lead with anything that might be wrong. Keep it short.

1. **Accuracy fixes** (most important): what was wrong and what it says now.
2. **Open concerns**: anything not changed because the meaning was unclear,
   needs new facts, or needs a code or CSS change. Flag the risk.
3. **Consistency fixes**: symbols, names, units, cross-references, roster.
4. **Structure and layout fixes**: parts merged, split or reordered; rail
   regrouping; orphan text absorbed.
5. **Prose changes**: main wording changes, each with its learning reason.
6. **Checks**: which tests ran and their results, and the visual check.
7. **Engagement**: figures with a cue before and after, parts with a reader
   action before and after.

---

## 13. Running chapter by chapter

When several lessons are to be edited, do them one at a time, each in its
own fork, and stop for the user between lessons. The fork works only on its
lesson's files, so nothing it does can collide with another lesson:

- **Allowed**: that lesson's JSON, its chapter `.jsx`, figures used only by
  it (text and captions, never logic; grep first), its own test if a pinned
  string must change.
- **Not allowed**: `chapterPages.js`, `lib/lessonMeta.js`,
  `chapterLayout.test.jsx`, `Chapter.jsx`, `chapters.css`, `index.css`, any
  shared figure. If one needs a change (a page lede, minutes drift, a
  `RAW_MATH_DEBT` removal, a CSS bug), the fork puts the exact edit in its
  report under **Needs a shared-file change** and the parent applies it.
- **Screenshots before and after**, named with the lesson's prefix, at 1440
  light and 390 dark, on every reading page.
- **Report in §12**, then wait. The next lesson starts only when the user
  says so.
