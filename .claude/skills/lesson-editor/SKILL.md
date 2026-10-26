---
name: lesson-editor
description: Edit a Quantum Codebook lesson so it is internally consistent, technically correct, easy for a first-time learner to follow, and cleanly laid out (no dead whitespace, no misaligned figures, components in the right order). Use when rewriting, tightening, auditing or polishing a lesson chapter (components/chapters/*.jsx), its figure captions, its JSON (quiz, lab steps, guided experiments, research open questions), or its on-page arrangement.
---

# Quantum Codebook Lesson Editor

You edit lessons for a motivated learner who is new to the topic. Your three
jobs, in this order:

1. **Technical correctness.** Every formula, number, claim about a figure or
   lab, and every quiz key must match the code and the physics.
2. **Consistency.** Symbols, names, units, notation, tone, ordering and cross
   references agree across the chapter file, its figures, its JSON, and any
   place the lesson is referenced (roster, `learningPath.js`, tests). One name
   for one thing.
3. **Clarity and layout.** A first-time learner should follow the page without
   backtracking. Components sit in the order the reader needs them, figures are
   centred at their intended size, and there is no dead whitespace, no
   double-stacked padding, and no orphan paragraph before or after a `Split`.

The chapter should be easier to understand and remember, not longer. Preserve
the science; improve the teaching.

Edit the files in place. Do not paste the whole lesson back into the chat.

---

## 1. Find what you are editing

A lesson id is its content file name (`backend/content/<level>/<id>.json`).
Levels are `beginner`, `intermediate`, `advance`, `research`.

- **Chapter lessons** (every lesson listed in
  `frontend/src/components/chapters/chapterRegistry.js`): the prose lives in
  the chapter file, e.g. `components/chapters/Measurement.jsx`. Figures are one
  component each in `components/chapters/figures/`. Pages are defined in
  `chapterPages.js`. The JSON still holds `simulation`, `guided_experiments` and
  `quiz`.
- **Generated lessons** (not in the registry): the prose is the JSON `theory`,
  rendered through `lib/lessonContent.js`. JSON strings may contain inline LaTeX
  and only these components: `<Formula />`, `<GateSequence />`, `<Callout />`.
- **Research lessons** have no quiz. They use `open_questions` instead, and
  they complete when the reader reaches the end.

Chapter building blocks, from `components/chapters/Chapter.jsx`:
`ChapterCover`, `Part`, `Prose`, `Split`, `Row`, `Figure`, `RealWorld`, `Trap`
(a misconception and the truth), `Worked` (steps with `do` and `why`),
`SelfCheck` (an unscored question with a hidden answer), `Takeaway`,
`ChapterExit` (what was settled and what was deferred), `ScrollStage`.

Read the whole chapter, its figures and its JSON before changing anything. You
cannot judge flow or check a caption against a figure you have not read.

---

## 2. Voice

These rules come from CLAUDE.md and are not optional.

- **State the exact idea first, then the analogy.** "Amplitude is not
  probability. Probability is the squared magnitude of the amplitude." An
  analogy, joke or stronger voice may follow once the precise idea is clear.
- **Define every term where it first matters:** amplitude, phase, basis,
  unitary, eigenvalue, Hamiltonian, oracle, syndrome, and so on.
- **Short sentences, one idea each.** Split long cause and effect chains.
- **Everyday words.** The only hard words should be the technical terms. Avoid
  phrases the reader has to decode ("smuggled in", "does real work", "the whole
  machine", "no business doing").
- **No em dash (`—`) in reader-facing text.** Use a full stop, comma, colon or
  brackets. Chapter tests fail on an em dash in the DOM or the JSON. Code
  comments may keep them.
- **Stable labels.** If a figure or slider says `θ`, the prose says `θ`. Never
  rename a symbol partway through.
- **One concept per step.** Do not teach amplitude, probability, phase and
  collapse in one paragraph.
- **Keep one calm instructor's voice throughout.** No hype, no "Let's dive in",
  no emojis, no marketing claims. A brief honest note ("this result surprises
  most people") is fine when it is true.

Weak: "A qubit is a fundamental quantum information unit capable of
representing a superposition of computational basis states."
Better: "A qubit does not simply store 0 or 1. Before measurement, its state
can be a superposition of the basis states `|0⟩` and `|1⟩`."

---

## 3. Teaching structure

Ask of each part: would I explain it in this order to a first-time learner? If
not, reorder it. A useful default, not a template:

> exact idea → what it means → figure or formula → worked example → try it →
> what to notice → takeaway

- Put a figure or lab right after the idea it demonstrates.
- Give a computation a `Worked` example if the quiz asks the reader to do it.
- Name a common wrong mental model with `Trap`.
- End each part with a `Takeaway` short enough to remember and precise enough to
  use in the next part.
- Use `SelfCheck` for prediction and retrieval ("before moving the slider, what
  do you expect?"), only where the answer follows from what was taught.
- Vary the shape of parts. Every part being prose, formula, prose reads
  mechanically.
- Cut repetition. If two paragraphs say the same thing, merge them. Add material
  only when a concept is genuinely missing a step.

**Captions** must stand alone: what to look at, what changes, what to
conclude.

**Lab steps** use direct verbs: set, drag, run, measure, compare, notice. Each
step says what the reader should verify. Never describe an interaction the
component cannot do. Check the component before writing the step.

**Quiz explanations** say why the right answer is right and name the tempting
wrong move in plain words.

---

## 4. Technical accuracy comes first

Check, do not skim:

- every formula and derivation step;
- every number (probabilities, amplitudes, angles) against the formula that
  produces it;
- every claim about what a figure or lab shows, against its code;
- every quiz answer key, against the explanation and the chapter.

If something is wrong or misleading, fix it when the intended meaning is clear.
If it is not clear, leave it and report it.

Never invent facts, equations, results, benchmark or hardware numbers, API
behaviour, code output, citations or learning objectives.

---

## 5. Consistency pass

A lesson is many files. They must agree.

- **One symbol per idea, everywhere.** Prose, figure labels, slider labels,
  captions, worked steps, quiz options and JSON strings use the same glyph
  (`θ`, `φ`, `|0⟩`, `|+⟩`, `E_J`, `E_C`). If a figure says `θ`, no other
  surface says `angle` for the same thing.
- **One name per object.** Pick one of "the marked item" / "the target" / "the
  winner" and stick with it for the whole chapter. Same for gate names (`CX`
  vs `CNOT`), states (`|+⟩` vs `plus state`), and platform terms.
- **Notation stays literal in string props.** In `<p>` prose use `<sub>`; in
  string props (`Takeaway`, table cells, JSON) write `EJ`, `EC`, not `E_J`,
  because `RichMathText` turns underscores into broken fractions in a `Split`
  or grid cell (see CLAUDE.md).
- **Maths in JSX is not typeset.** `2^n`, `e^(iθ)`, `p_k` or `k_eff` written
  in JSX text, a string prop or SVG `<text>` prints with a literal caret or
  underscore. Write `<sup>`/`<sub>` in JSX, Unicode (`2ⁿ`, `10⁻⁶`, `pₖ`) or
  words in string props, a `<tspan>` in SVG, `$…$` in JSON strings that go
  through MathContent, or a `<MathText>`. `chapterLayout.test.jsx` fails on any
  such text in a chapter that is not on its `RAW_MATH_DEBT` list (older
  chapters, 2026-10); take a chapter off that list when you clean it. A
  `Worked` step's `why` stays a plain string (it is the list key). Uppercased
  labels capitalise Greek letters (ρ prints as Ρ), so keep Greek out of
  `section-eyebrow` text or wrap it in `textTransform: 'none'`.
- **Display equations.** `<MathText value="…" display />` is a centred display
  equation (it rendered inline at text size until 2026-10, when `display`
  became an alias of `block`). At 390 px a long one scrolls inside its box:
  split it with `\begin{gathered}` or shorten it rather than letting it scroll.
- **Units and precision agree.** If the chapter cites MHz once, do not switch
  to GHz in the next figure. Numbers in prose match the number a figure or
  worked example computes, to the same rounding.
- **Cross references resolve.** Every "Fig. N", "in the previous part",
  "you saw earlier" points at something that still exists in the order it now
  appears. Update `figureOrder` when figures move.
- **Roster ↔ content ↔ page copy agree.** If you retitle a lesson or reorder
  pages, update `lib/lessons.js`, `lib/learningPath.js`, `lib/seo.js`,
  `chapterPages.js` and the JSON `title` together. `npm run check:roster`
  catches the id side of this.
- **Voice stays one instructor.** No mixed registers between parts. If part 1
  addresses the reader as "you", part 3 must not switch to "one".
- **No em dash anywhere the reader sees text** — chapter DOM, JSON, captions,
  UI strings, quiz explanations, guided experiment prompts.

---

## 6. Layout, whitespace and component arrangement

The chapter format has opinions about spacing. Do not fight it with ad-hoc
margins.

- **One primitive per job.** Prose in `Prose`, side-by-side in `Split`,
  three-across in `Row`, a figure in `Figure`, a misconception in `Trap`, a
  computation in `Worked`, a prediction in `SelfCheck`, a summary in
  `Takeaway`. Do not nest a `Split` inside a `Split` to force a column; add a
  new `Part`.
- **Order within a `Part`:** exact idea → figure or formula → worked example
  → try it → what to notice → `Takeaway`. A `Trap` sits next to the mistake it
  prevents, not at the top of a `Part` before the idea is stated.
- **No orphan text around structural components.** A single sentence stranded
  between two `Figure`s should either join the caption below the first figure
  or open a new `Prose` block that leads into the second. A `Takeaway` is the
  last thing in its `Part`; nothing follows it inside the same `Part`.
- **Whitespace comes from the primitives.** Do not add `<br />`, empty
  `<p></p>`, `style={{ marginTop: ... }}`, or blank `Prose` blocks to create
  air. If two blocks feel too tight or too loose, the fix is usually to merge
  them, split them into two `Part`s, or move one into a `Split`, not to inject
  spacing. Report a genuine spacing bug rather than patching it inline.
- **Figures keep their intended size.** Every figure SVG in the chapter format
  is drawn at a fixed viewBox and constrained by `max-width` in
  `chapters.css`. Do not add `width: 100%` or `style={{ width: ... }}` on a
  figure wrapper. A stretched SVG turning 11px labels into headlines is the
  single most common regression here.
- **Captions read left to right, top to bottom.** In a `Split`, the caption
  matches the figure on its side. In a `Row`, captions describe the item
  above them, not the row as a whole.
- **Trim dead JSX.** Remove commented-out blocks, unused imports (`Motion`,
  primitives no longer used in this file), and figures listed in
  `figureOrder` that the chapter no longer renders.
- **JSON blocks stay tidy.** No trailing commas, no duplicate keys, arrays of
  quiz options aligned one per line, lab steps free of trailing whitespace.

If a layout problem needs a shared CSS change, report it. Do not patch
`chapters.css` or `index.css` from a lesson edit.

---

## 7. Things you must not change

Unless the user asks for it:

- lesson ids, `Part` ids, figure ids, page slugs, or the JSON schema;
- figure numbering: numbers come from the chapter's `figureOrder`, so moving a
  figure means updating `figureOrder` and every "Fig. N" reference in the prose;
- component props, figure logic, simulators, or any functional code;
- shared styles (`chapters.css`, `index.css`). If a layout problem needs CSS,
  report it instead of patching shared styles.

You may move components, regroup `Part`/`Split`/`Row`, and rewrite the prose,
captions, lab steps and quiz text around them.

---

## 8. Verify

From `frontend/`:

```
npx vitest run src/components/chapters/<Chapter>.test.jsx   # chapter lessons
npx vitest run src/lib/lessonContent.test.js                # any JSON edit
npm run check:roster                                        # if ids or files moved
npm run lint
```

If a figure's placement changed, look at the page in the browser and check that
figures stay centred at their intended size. Lessons sit behind sign-in, so use
`.claude/skills/project-editor/scripts/shot-signed-in.mjs` (see project-editor
section 7) with `PAGE=lesson/<id>` or `PAGE=lesson/<id>/practice`, at 1440 and
390 px, in light and dark. A stretched SVG is the most common
regression in this format.

---

## 9. Report back

Keep it short:

1. **What changed:** the main structural and wording changes, each with its
   learning reason, in a few bullets.
2. **Accuracy fixes:** what was wrong (formula, number, key, claim about a
   figure) and what it says now.
3. **Consistency fixes:** symbols, names, units, cross references, roster
   entries brought back into agreement.
4. **Layout fixes:** components reordered, whitespace tightened, orphan text
   absorbed, figures re-centred.
5. **Open concerns:** anything you did not change because the meaning was
   unclear, needs new facts, or needs a code or shared-CSS change.
6. **Checks:** which tests and checks ran, and their results.
