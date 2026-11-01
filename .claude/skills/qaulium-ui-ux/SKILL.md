---
name: qaulium-ui-ux
description: Qaulium AI product design system and UX decision framework for Uncertainty Hub (the Quantum Codebook app) and future Qaulium products. Use when designing a new page or component, redesigning or polishing an existing one, auditing usability or accessibility, choosing layout, type, colour, motion or interaction patterns, or implementing frontend UI for lessons, labs, simulators, the circuit sandbox, the compiler, the notebook, projects, research studios, the dashboard, assessments or pricing. Encodes the learning progression (Understand, Explore, Practice, Build, Master, Investigate), the Lineup visual system, per-experience layout patterns, learning interaction patterns, WCAG 2.2 AA rules and a weighted review rubric.
---

# Qaulium UI/UX

Qaulium AI builds tools for learning, running and researching quantum
computing. Its learning product is **Uncertainty Hub** (this repo, Quantum
Codebook). It serves beginners, university students, developers, researchers
and educators. It should feel like a serious scientific instrument that is
easy to start using. It is not a generic LMS, a template SaaS dashboard, or a
children's game.

## The one-line philosophy

**Every screen does one learning job, makes the next action obvious, and
never lets presentation outrun the physics.**

## Six principles (use these to settle any design argument)

1. **Act before you are told.** Prefer a prediction, a control or a question
   over a paragraph, but only where acting teaches something reading cannot.
2. **One model, many views.** When a state changes, every view of it (circuit,
   Bloch sphere, amplitudes, histogram, formula) changes together. A view that
   lags or disagrees is a bug, not a style issue.
3. **Completion is not mastery.** Opening, reading or finishing is recorded as
   such. Mastery is claimed only from evidence: a passed check, a correct
   retrieval on separate days, a passed challenge.
4. **Rigor is not a difficulty setting.** Simplify the path, never the claim.
   A beginner view may hide a derivation; it may not state something false.
   An analogy is labelled as an analogy.
5. **Hierarchy is size, not decoration.** One family, size steps and rules
   separate groups. No cards as structure, no gradients as content, no icon
   tiles, no eyebrow labels for their own sake.
6. **Motivation serves learning.** Streaks, credits and badges are optional
   and quiet. No guilt copy, no reward for opening a page, no animation that
   competes with the content.

Detailed reasoning and decision rules: [references/design-philosophy.md](references/design-philosophy.md).

## The learning progression

**Understand → Explore → Practice → Build → Master → Investigate**

| Stage | Purpose | Where it lives in this app |
|---|---|---|
| Understand | Exact idea, then the maths, then an analogy | Chapter parts (`components/chapters/`), `Prose`, `Figure`, `Worked` |
| Explore | Manipulate a model, see synchronized views | Lesson lab (`SimulationSection.jsx`), guided experiments with `PredictPrompt` |
| Practice | Low-stakes checks with feedback | `SelfCheck`, `Trap`, knowledge check (`QuizSection`) |
| Build | Code, circuits, experiments | Projects, `CircuitSandbox`, `Compiler`, `HardwareRun` |
| Master | Spaced retrieval and assessed evidence | Daily Five (`ReviewDialog`), challenges, certificates |
| Investigate | Papers, derivations, open problems | Research track, research studios, Notebook |

Skip a stage the content does not need. A vocabulary lesson does not need a
lab; a research studio does not need a quiz.

## How to work when this skill is invoked

1. **Read before you design.** Open the page, its stylesheet and the
   components it uses. Tokens live in the `:root` block of
   `frontend/src/index.css`; primitives in `components/ui/` and
   `components/chapters/Chapter.jsx`. Read the relevant `.claude/rules/` file
   for lessons, circuits or projects.
2. **Name the user, the task and the outcome** in one sentence each. If the
   page has two primary tasks, that is the first finding.
3. **Pick the experience pattern** (learning, lab, coding, notebook, library,
   dashboard, expert workspace). See [references/learning-patterns.md](references/learning-patterns.md).
4. **Apply only the relevant principles.** Do not add a streak to a lab or a
   quiz to a research studio.
5. **Reuse tokens and components.** A raw hex, a new font, a new radius or a
   new shadow below the token layer is a bug. See [references/design-system.md](references/design-system.md).
6. **Build every state:** loading, empty, error, offline, success, disabled,
   locked (paywall), signed out. Use real content, not lorem ipsum.
7. **Verify:** keyboard pass, 360px and 1440px widths, reduced motion, the
   tests in [references/frontend-implementation.md](references/frontend-implementation.md).
   Check [references/accessibility-and-responsive.md](references/accessibility-and-responsive.md).
8. **Score it** with [references/design-review-checklist.md](references/design-review-checklist.md)
   and report decisions, changed files, assumptions and open issues.

Ask a question only when the answer changes the design (for example, which of
two primary tasks wins). Otherwise assume, say so in one line, and proceed.

**Audits:** list concrete problems with file and line, rank them by impact
(critical, major, minor), and say what to change. **Implementation:** change
the code; do not stop at a mockup unless asked.

## Non-negotiables for this repo

- **Two themes, one set of token names, two colours.** Champagne peach
  (#FDE0B4) and pure black (#000000), since 2026-10-31. Night (black ground,
  peach accent) is the default and is the `:root[data-theme="dark"]` block in
  `index.css`; day (champagne paper, black ink) is the `:root` block. The
  header toggle (`ThemeToggle.jsx`, `lib/themeMode.js`) chooses; the OS
  preference does not. Components reference tokens only
  and never ask which mode is on. A new token gets its dark value in the
  same change, and every screen is checked in both. Paper surfaces
  (certificate sheet, notebook print) stay light on purpose.
- **No em dash or en dash in any reader-facing string.** Use a full stop,
  comma, colon or brackets. `lib/noDashes.test.js` enforces it.
- **Cyan (`--signal`) means measured or collapsed, nothing else.**
  `--danger` means an error, nothing else.
- **Every number is tabular.** Measured values use JetBrains Mono.
- **Never fake a feature.** If a control needs backend data or a simulator
  that does not exist, say what is missing instead of wiring a placeholder.
- **No secrets in frontend code.** Keys stay on the server.
- **Keep the eager bundle inside budget** (`npm run check:bundle`): heavy
  views (Three.js, Monaco, chapters) stay behind lazy routes.

## Reference files

| File | Read when |
|---|---|
| [design-philosophy.md](references/design-philosophy.md) | Making a product or structure decision; resolving a trade-off |
| [design-system.md](references/design-system.md) | Choosing type, colour, spacing, components, motion values |
| [learning-patterns.md](references/learning-patterns.md) | Designing a lesson, lab, exercise, feedback, review or any of the seven experiences |
| [accessibility-and-responsive.md](references/accessibility-and-responsive.md) | Any interactive control, simulator, maths, layout change |
| [frontend-implementation.md](references/frontend-implementation.md) | Writing or changing code |
| [design-review-checklist.md](references/design-review-checklist.md) | Before calling any significant change done; during audits |
