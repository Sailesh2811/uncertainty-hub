# Quantum Codebook - Application Overview

## Introduction
The **Quantum Codebook** (branded "Qaulium / Qualium AI" in assets) is a modern, interactive, full-stack educational platform designed to teach quantum computing concepts. It spans topics from beginner principles (like qubits and superposition) to intermediate algorithms (Grover's, QFT) and cutting-edge research topics (Fault Tolerant Computing, Quantum Machine Learning).

Beyond structured lessons, it ships hands-on tools: a drag-and-drop **Circuit Sandbox**, a Monaco-based **Python/Qiskit Compiler** that runs real quantum code server-side, and a block-based **Research Notebook**. User accounts and progress tracking are handled via **Supabase** (Google OAuth + lesson/quiz/code persistence).

The application is structured to deliver theory, mathematical foundations, interactive simulations (laboratories), and knowledge checks (quizzes) in a visually stunning, dynamic, and state-driven interface.

---

## Behavioral Contracts (non-obvious)

- **Research track renders differently.** `SimulationSection` and `QuizSection` are deliberately disabled for `level: "research"`; those lessons render `open_questions` instead of a quiz.
- **A lesson is completed two different ways, and the server decides which.** Tracks 1-3 complete on a knowledge check scoring `PASS_MARK` (0.7) or better — `/api/quiz/submit` records the score and writes the completion in the same request, so there is no client-facing "mark complete". The research track has no quiz, so it completes on reading to the end, via `/api/progress/explored` and the `ExploredSentinel` at the foot of the lesson. That route **refuses any lesson that is not research-level**: without the check, a client could POST every id in the roster and finish the course without answering a question. `lesson_progress.source` records which rule applied. Opening a lesson does not complete it — it used to, which meant the dashboard counted lessons opened once.
- **Access gating** lives in `lib/access.js`: signed-out users get a fixed number of free lessons per track; signed-in users get everything. The Compiler requires sign-in.
- **Two simulation engines, different jobs.** Client-side `lib/quantum/simulator.js` (pure JS statevector) powers the sandbox and most lesson labs with no network round-trip. Server-side `backend/app/simulator/stim_simulator.py` is dual-engine: **Stim** for Clifford circuits with measurement, falling back to **Qiskit `Statevector`** for non-Clifford gates and pure statevector requests.
- **`lib/quantum/circuitModel.js` is the canonical circuit model** — layout, collision, and auto-arrange all belong there, not in individual components.
- **Lesson content is JSON, rendered through MDX at runtime** (`LessonContentRenderer.jsx`). JSON strings may contain `<Formula />`, `<GateSequence />`, and `<Callout />` components plus inline LaTeX, so content edits are code-adjacent.
- **A lesson's canonical id is its content file name.** Routes and progress keys use it; `backend/content/<level>/<id>.json`, the `src/lib/lessons.js` roster entry, and the JSON's own `"id"` field must all agree. `npm run check:roster` enforces this (roster↔content and internal-id↔filename) — run it after touching lessons.

---

## Where things live (folder conventions)

Interactive simulators split by **feature**, not by a shared "simulator" bucket. Put new work in the matching home; do not invent a new one:

- **`components/simulators/`** — lesson simulators shown inside a lesson. All of them are dispatched from `SimulationSection.jsx` (topic→component maps); adding one means dropping the file here and registering it there. This is the single home — do not recreate `topic_simulators/` or `research_simulators/`.
- **`components/research/`** — self-contained "studios" for the Research Workspace, wired via `lib/researchWorkspaces.js`.
- **`components/projects/`** — project "labs", wired via `components/projects/labRegistry.js`.

Naming follows the folder: a lesson simulator is free-named, a Research studio ends in `Studio`, a project lab ends in `Lab`. `lib/quantum/circuitModel.js` remains the only place for circuit layout/collision logic.

---

## Data and auth (backend)

- **Rows are keyed by `auth.uid()`, never by email.** Supabase lets a user change their email, and `auth.users.email` is null for phone- and OAuth-only identities, so an email join key silently forks one account into two. `lesson_progress`, `quiz_scores` and `saved_code` all carry a `user_id uuid references auth.users(id) on delete cascade`. The same rule applies in the UI: gate on the user object, never on `user?.email`.
- **The API never takes a user identity from the client.** Every route resolves the caller through `get_authenticated_user(request)` and reads the uid off the token; the frontend helpers in `lib/progress.js` and `lib/savedCode.js` therefore take no user argument at all.
- **`db.py` uses the service-role key, which bypasses RLS.** An `.eq("user_id", user.id)` filter on a query is load-bearing authorization, not a redundant narrowing of an RLS-enforced result — dropping one lets any signed-in caller reach any row by id.
- **Database errors go through `app/services/db_errors.py`.** `run_query` converts a postgrest `APIError` into a 502 with a plain sentence, logging the real message server-side — Postgres names tables, columns and constraints in its errors, and an unhandled one hands the schema to whoever provoked it. `require_rows` rejects a write that reported success but touched nothing. Note postgrest 2.x has **no `response.error`**: failures raise. Convert only `APIError` and `httpx.HTTPError`; a `TypeError` is a bug and must keep its 500.
- **The dashboard calendar has one source per fact.** `login_days` stores only the days the user opened the app (pinged from `Layout.jsx`, idempotent, self-throttled to one request per UTC day). Lessons completed are read from `lesson_progress.completed_at` and are deliberately *not* copied into the activity table — duplicating them would let the calendar and the progress list disagree about the same event. Days are UTC on both sides; rendering them in local time would shift an evening session onto the wrong square.
- **Migrations in `supabase/migrations/` run in order and are applied by hand** in the Supabase SQL editor. The re-key is deliberately two-phase — `004` is additive (add, backfill, dual-accept RLS), `005` is destructive (NOT NULL, drop `user_email`, narrow RLS) — so run 004, confirm its orphan-count query returns 0 on all three tables, deploy the backend, *then* run 005. `006` follows and aborts with a named error if 004 has not run; it is also destructive — it deletes completions the new pass rule cannot justify. Files marked `-- SUPERSEDED` are history; do not re-run them.

---

## Tests

Both suites are fast and expected to be green before any commit.

- **Frontend — `npm test`** (Vitest, ~340 tests). Colocated as `src/**/*.test.js`. Node environment by default; a suite needing the DOM opts in with a `@vitest-environment jsdom` docblock, which costs real startup time, so prefer pure-logic tests.
  - The `lessonContent` suite is a **corpus test**: it walks every JSON in `backend/content` and compiles the generated MDX with the renderer's own plugin set. That is what catches escaping bugs, whose only other symptom is an error card in a lesson nobody re-reads.
  - `progress.test.js` and `savedCode.test.js` pin **opposite** contracts on purpose — see below.
- **Backend — `./venv/Scripts/python.exe -m pytest -q`** from `backend/` (the venv is not on PATH; a bare `pytest` will not resolve). `test_completion_rules.py` covers both completion paths, including the negative case that stops the research route completing a quiz lesson.
- **Consistency guards — `npm run check:roster`, `check:auth`, `check:cryostat`.** Cheap, and they catch drift the type system cannot.

---

## Error handling: two deliberate policies

Do not unify these; the difference is the design.

- **`lib/progress.js` swallows failures and falls back to localStorage.** Lesson progress must never blank a page over a sync problem. But every fallback calls `warn()` — a silent fallback is indistinguishable from working, which is how a broken sync reaches production.
- **`lib/savedCode.js` swallows nothing.** A save that quietly did nothing would tell the user their code is stored when it is gone at tab close, so every path rejects with the API's own message.

Known gap, documented at the call site: `getQuizScoresDB` returns `[]` for both failure and "no quizzes taken", so the dashboard cannot tell them apart. Fixing it properly needs a UI error state.

---

## Design Philosophy

The Quantum Codebook commits fully to an **advanced, premium aesthetic**.
- A custom, variable-driven CSS design system is the primary styling layer; Tailwind 4 utilities are used alongside it for layout/spacing.
- Utilizes "glassmorphism", subtle border glows (`var(--accent)`), vibrant interactive states, and detailed typography.
- Uses semantic CSS variables for consistency: `var(--surface-soft)`, `var(--text-primary)`, `var(--accent-strong)`, ensuring a harmonious and distinctly "quantum/high-tech" look across all lessons.

**The theme is dual: "Quantum Clear" (light, default) and "Quantum Deep" (dark).** Tokens flip between them, so:
- A **raw hex below the token layer is a bug** — it survives the flip and freezes one theme's colour into the other. This includes "harmless" fallbacks like `var(--danger, #d93025)`.
- **Check a token exists before using it.** `--text-tertiary` has never been defined; the real token is `--text-muted`, and rules referencing the former resolved to nothing (there is a comment at `index.css:2670` marking one such casualty).
- Hue carries **meaning, not category** — see the reasoning above `GATE_COLORS` in `lib/quantum/gates.js`, where eleven decorative hues were collapsed to five that encode what kind of operation a gate is.

---

## Ongoing Improvement Goals
- Improve content quality (theory depth, clarity, mathematical foundations) in all tracks 
- Fix simulations that don't match their lesson content
- Add inline visuals for select topics during explanation
- Refine UI consistency across components

### Open backlog: broken simulations
(Owner's notes, kept verbatim. `lib/quantum/grover.js` and `circuitModel.js` now
have test coverage, so changes here can be made against a green suite.)

- in single gates add and drop of gates is not efficient.. i mean we are adding one place and circuit is being generated at one place and gates desing is also not good i want it to simple each reperesenting their symbol or properties like for hadamard gate just H on top
- right now measurement and superpostion has same simulation can u make them more specific 
- in multi qubit syetem also gates are not good and add and drop has so many issues can u fix it 
- grovers algorithm also their so many issue with simulation and representation of oracle mark and aplitude view make sure they are represented properly and easy for user to understand by looking.. i mean graph section needs loot of improvement
