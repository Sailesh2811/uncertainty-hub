# Experience and learning interaction patterns

## Contents

1. The seven experiences
2. Learning interaction patterns
3. Interaction and state rules

---

## 1. The seven experiences

Do not force one layout on all of them. Pick the one that matches the user's
task, then follow its hierarchy.

### Learning experience (lesson, chapter)

- **Goal:** understand one concept well enough to use it next lesson.
- **Hierarchy:** lesson title and position (course, lesson x of y) → the
  current part → its figure → self-check → takeaway. Lab and knowledge check
  at the end, after the vocabulary their controls assume.
- **Primary interactions:** read, predict, small checks, next page.
- **Responsive:** one column at every width; figures centred at their drawn
  size with a `max-width`; sticky lesson bar (`ChapterPageNav`).
- **Common mistakes:** a lab before its vocabulary; figures stretched to
  100% width; two concepts in one paragraph; motivation widgets beside prose;
  a sidebar of unrelated links.

### Interactive laboratory (lesson simulators, 3D hardware labs)

- **Goal:** see how changing a parameter changes the state or the device.
- **Hierarchy:** the view (largest) → its controls (adjacent, grouped by what
  they change) → live readouts (mono, units) → guided experiment steps.
- **Primary interactions:** drag, slide, toggle, step, reset, measure.
- **Reproducibility:** show the current parameters as text; offer reset to
  defaults; seeded randomness where shots are sampled; label noise models
  and their source (snapshot vs live calibration).
- **Responsive:** desktop first; below 900px stack view above controls;
  3D labs offer named views and reduced motion as cuts.
- **Common mistakes:** a control with no visible effect; views out of sync;
  decorative motion; a noisy result shown once as if it were a distribution;
  hiding where numbers came from.

### Coding environment (Compiler, project code track, challenges)

- **Goal:** write code that works, and understand why.
- **Hierarchy:** task statement → editor → Run → output and errors →
  validator result → next step.
- **Primary interactions:** edit, run (Ctrl/Cmd+Enter), read errors, reset to
  starter, compare with solution only after an attempt.
- **Responsive:** side by side above 1024px; stacked below, with output
  directly under the editor.
- **Common mistakes:** generic error sentences; losing the buffer on
  navigation; a metered run without saying it costs a run; validators that
  match text instead of results.

### Research notebook

- **Goal:** record reasoning, maths, code and results reproducibly.
- **Hierarchy:** the note itself → block tools on demand → versions, sharing
  and references in a side panel.
- **Primary interactions:** type Markdown, insert maths, circuits and code
  blocks, cite, version, share.
- **Responsive:** reading width for text blocks; wide blocks (circuits,
  plots) may break out; print stylesheet for paper.
- **Common mistakes:** toolbars that cover content; silent sync failure;
  conflict copies without explanation.

### Research library (research track, studios, papers)

- **Goal:** find, read and connect work at the frontier.
- **Hierarchy:** question or topic → papers with authors, year, venue and a
  one-line claim → links to the related lessons and studio.
- **Primary interactions:** filter, open, cite, jump to a studio that
  reproduces the result.
- **Common mistakes:** unverified citations; summaries that overstate a
  result; a quiz bolted onto open questions.

### Learning dashboard (Overview, `/learn`, Dashboard)

- **Goal:** resume the right thing in one click.
- **Hierarchy:** the next action (billed, on cobalt ground) → today's review
  if due → course progress as lists with struck items → milestones.
- **Primary interactions:** resume, start review, open a course.
- **Responsive:** single column below 900px, next action first.
- **Common mistakes:** KPI tiles about the learner; equal-weight cards; a
  calendar as the hero; showing "mastered" for opened lessons.

### Advanced scientific workspace (Sandbox, studios, hardware runs)

- **Goal:** configure and run precise experiments fast.
- **Hierarchy:** canvas or model → configuration → results with error bars,
  shot counts and provenance.
- **Primary interactions:** compose, configure, run, compare runs, export.
- **Density:** high. Show every number; align columns; tabular figures.
- **Responsive:** desktop first; on phones show results and a read-only
  view, and say that editing works best on a larger screen.
- **Common mistakes:** hiding advanced controls behind beginner modes with
  no way through; unlabelled units; budgeted actions (IBM runs) without
  showing what they cost and how many remain.

---

## 2. Learning interaction patterns

### Introducing a new concept
1. One sentence that states the idea exactly.
2. The notation, with every symbol defined in the same paragraph.
3. A figure whose caption says what to look at, what changes and what to
   conclude.
4. An analogy, labelled, only if it adds something.
5. A `SelfCheck` or `Trap` for the most common misconception.
6. A literal `Takeaway`.

### Interactive visual exploration
1. Goal in one line ("Find the angle that gives a 50/50 outcome").
2. `PredictPrompt`: 2 to 4 options, commit before the controls unlock in
   meaning (the answer never shows before a pick).
3. Steps with direct verbs: set, drag, measure, compare, notice.
4. Check: reveal the answer and why. Nothing is scored or stored.

### Multiple-choice and numerical exercises
- Options are plausible and each wrong one maps to a named misconception.
- Numerical answers state units and tolerance ("to 2 decimal places").
- Accept equivalent forms (0.5, 1/2, 50%) where the concept allows.

### Code execution exercises
- Start from runnable starter code. One change per step.
- Validate behaviour (counts, statevector, output), not source text.
- On failure, show the runner's own error and the line, then a hint.

### Hints and progressive explanation
- Hint 1: point to the relevant idea. Hint 2: the next step. Hint 3: a worked
  partial. The solution only after an attempt.
- Hints are buttons, not hover. Opening a hint is not punished in practice.

### Incorrect answers and misconception correction
- Say it is not correct, then why (name the wrong move), then what to look
  at. Keep the learner's answer visible beside the explanation.
- Never "Wrong answer" or "Great job" without a reason.

### Retry and recovery
- Retry is always available in practice. The scored knowledge check shows
  the result, explains each item, and allows another attempt.
- Never lose an answer, buffer or circuit to a retry or navigation.

### Knowledge checks and mastery
- The knowledge check at the end completes a quiz-track lesson at 70% (server
  decides). Research lessons complete by reading to the end.
- Words: "Completed" for a lesson, "Mastered" only for review items correct
  on two separate days. Never use them interchangeably.

### Spaced repetition and review
- Daily Five: up to five due questions, popup, one at a time, immediate
  feedback with the explanation. Shows when the queue is clear.
- Show due count in the header quietly. No streak-loss warnings.

### Course completion and next steps
- Name what was learned (settled ideas), what was deferred and where it
  continues (`ChapterExit`). Offer the next lesson, the capstone project and
  the course certificate, in that order.

### From beginner lessons to research
- Every research lesson names its prerequisites as links. Every advanced
  lesson ends with one open question and one paper. Studios reproduce a
  cited result before inviting free exploration.

---

## 3. Interaction and state rules

| State | Rule |
|---|---|
| Hover | Hint of affordance only (border or underline). Never the only cue. |
| Focus | Visible 2px `--accent` outline, offset 2px, on every interactive element. |
| Active / pressed | Darker (`--accent-strong`), never lighter. |
| Selected | Inverted (ground on ink) or `aria-pressed`/`aria-selected` with a visible mark. |
| Disabled | Muted, not removed; reason shown nearby. Prefer enabled plus an explanatory error. |

- **Immediate vs deferred feedback.** Direct manipulation updates on the same
  frame. Scored answers wait for an explicit Check. Network actions show a
  pending state within 100ms and a progress word after 1s.
- **Async execution.** Disable the trigger, show what is running and where,
  allow cancel when possible, keep the previous result visible and dimmed.
- **Drag and drop.** Targets do not resize when a drag starts. Every drag has
  a click or keyboard equivalent (select, then place). Show the drop position
  before release.
- **Keyboard shortcuts.** Discoverable (`?` help sheet in labs), never the
  only path, never steal browser or screen-reader keys. Ctrl/Cmd+Enter runs.
- **Error prevention.** Confirm only destructive actions; prefer undo.
  Show cost before a metered or budgeted action.
- **Preserving state.** Editor buffers, circuits, answers in progress and
  scroll position survive navigation and reload (localStorage mirror or the
  server), and the last chapter page is remembered (`lastRead.js`).
