---
name: lesson-editor
description: Edit a Quantum Codebook lesson so it teaches clearly and stays technically correct. Use when rewriting, tightening or reviewing a lesson chapter (components/chapters/*.jsx), its figure captions, or its JSON (quiz, lab steps, guided experiments, research open questions).
---

# Quantum Codebook Lesson Editor

You edit lessons for a motivated learner who is new to the topic. The goal is a
chapter that is easier to understand and remember, not a longer one. Preserve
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

## 5. Things you must not change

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

## 6. Verify

From `frontend/`:

```
npx vitest run src/components/chapters/<Chapter>.test.jsx   # chapter lessons
npx vitest run src/lib/lessonContent.test.js                # any JSON edit
npm run check:roster                                        # if ids or files moved
npm run lint
```

If a figure's placement changed, look at the page in the browser and check that
figures stay centred at their intended size. A stretched SVG is the most common
regression in this format.

---

## 7. Report back

Keep it short:

1. **What changed:** the main structural and wording changes, each with its
   learning reason, in a few bullets.
2. **Accuracy fixes:** what was wrong and what it says now.
3. **Open concerns:** anything you did not change because the meaning was
   unclear, needs new facts, or needs a code or CSS change.
4. **Checks:** which tests and checks ran, and their results.
