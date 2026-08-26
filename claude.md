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
- **State Analysis has two modes, and the shot count governs all four tabs.** Exact shows one run — with a Measure gate that is a single collapsed outcome, which is why the panel says so and offers a shot count. Shot sampling reports `shots` repetitions instead: exact multinomial draws from the uncollapsed state when every Measure is terminal, and a full re-run per shot (capped at `MAX_TRAJECTORY_SHOTS`) once an outcome can change what the circuit does. `needsTrajectorySampling` is the switch — a mid-circuit measurement *or* any conditional gate. In trajectory mode the register is mixed, so `sampleShots` returns `amplitudes: null` rather than inventing a statevector and the Statevector/Q-sphere tabs say so instead of drawing one branch. Bloch survives because a Bloch vector is linear in the density matrix, so `reducedStates` averaged across trajectories is the mixture's reduced state exactly.
- **Two simulation engines, different jobs.** Client-side `lib/quantum/simulator.js` (pure JS statevector) powers the sandbox and most lesson labs with no network round-trip. Server-side `backend/app/simulator/stim_simulator.py` is dual-engine: **Stim** for Clifford circuits with measurement, falling back to **Qiskit `Statevector`** for non-Clifford gates and pure statevector requests.
- **The sandbox has a classical register, and it is implicit.** One bit per qubit wire: `c[q]` is written by a Measure on qubit `q`, which is the shape codegen has always declared (`creg c[n]`). A gate may carry `condition: { bits: [{ bit, value }, ...] }` — clauses ANDed — and runs only when every listed bit already holds its listed value, so an unwritten bit matches nothing — `validateCircuit` reports a gate conditioned on a bit nothing writes, because silently never firing is indistinguishable from a broken simulator. Read conditions through `conditionClauses()`, never off `gate.condition` directly: it also accepts the legacy one-bit shape still present in saved projects and share links. Multi-bit is not a nicety — one bit cannot tell syndrome 10 from 11, so single-bit conditions can only ever repair one of the three errors in the bit-flip code. Three consequences elsewhere: `autoArrange` must not left-pack a conditional gate ahead of the Measures feeding it; `optimizeCircuit` never cancels or merges a conditional gate at all (a Measure between two candidates can rewrite the bit); and the canvas draws one connector per *gate*, never per clause — six markers do not fit on 56px of classical wire, so a lone clause keeps its control-style dot and anything wider collapses to a pattern chip.
- **OpenQASM 2 cannot express any of this directly.** Its `if` compares a whole register against an integer, with no single-bit addressing and no boolean operators, so each distinct set of bits a condition reads gets a register of its own (`k0`, `k1`, …) and every Measure copies its outcome into the sets that need it. Re-reading an already-collapsed qubit is deterministic, so the copy is exact. Qiskit needs `qiskit.circuit.classical.expr` for anything past a single bit-equals-one test; Cirq needs sympy for any clause testing zero.
- **Noise is a simulation setting, never part of the circuit.** It is passed as an option to `simulate`/`sampleShots` and held as view state next to the shot count — so a saved project stays a pure circuit, exports stay exact, and no lesson lab is affected. The engine stays a statevector engine: noise is Monte-Carlo trajectories (one sampled error history per shot), not a density matrix, which would be O(4^n) and a second implementation of every gate. Any noise forces trajectory sampling. Two channels exist because the choice changes the conclusion — under **depolarizing** (the honest default) the three-qubit code is strictly *worse* than a bare qubit, since it cannot touch a Z error and its syndrome CNOTs inject more than the correction removes; the classic below-threshold demonstration needs the **bit-flip** channel. Readout error deliberately flips the qubit as well as the bit: a shot is read off the final statevector, so under the strict model readout error would be invisible in the very histogram it explains.
- **The trajectory shot cap is a work budget, not a constant.** One run costs O(2^n · gates), so `trajectoryShotCap(circuit)` lets a cheap circuit run every preset and throttles an expensive one. A flat cap punished the common case once noise made this path the default.
- **QASM import is deliberately partial and never silent.** `lib/quantum/qasmImport.js` accepts the gate set the sandbox can represent and returns `{ circuit, warnings }`; anything it cannot represent becomes a warning naming the line, because a quietly shorter circuit is worse than a refused one. It reads back the bit-mapping comment `generateQASM` writes on each condition register, which is what lets a multi-bit condition survive a round trip. QASM has no initial-state preset, so a `|+>` init returns as a real H — same physics, different spelling, and the round-trip tests therefore compare distributions rather than gate lists.
- **Dragging a control re-points it; dragging a target moves the gate.** `makeGate` builds every multi-qubit gate as a contiguous block, so without `rewireControl` a drag could only ever produce adjacent wires and a CX from q0 to q2 was reachable only through the inspector. An illegal drop (onto the gate's own target, or another control) returns the circuit unchanged rather than corrupting it, and the caller must not push an undo step for it.
- **The state is two `Float64Array`s, not an array of `{re, im}`.** Gates ran hot enough to allocate one object per amplitude per gate, which trajectory sampling multiplied by the shot count. The `{re, im}` form still exists but is materialised once at the boundary for the lesson modules that index it — and `simulate(circuit, { lean: true })` skips both it and the labelled `amplitudes` map entirely. Trajectory sampling passes `lean`: it reads neither, and building them anyway cost more than the simulation. That rewrite is what let `MAX_QUBITS` go from 8 to 12.
- **`trajectoryShotCap` costs the fixed sweeps, not just the gates.** One run is `2^n · (gates + n + 2)`: building the initial state is one sweep, the probabilities another, and every qubit's reduced state is one more. Costing a gateless 12-qubit circuit as ~1 sweep let the sampler run for seconds.
- **Sampling runs in a worker** (`sampler.worker.js` via `sampleClient.js`). Only the newest request resolves — an older run landing after a newer one would draw a chart that does not match the circuit on screen — and it falls back to sampling inline wherever `Worker` is unavailable, so no caller carries a "no worker" branch.
- **A barrier spans the whole register.** It holds every wire, so span reservation, `autoArrange` and the drawing all agree that nothing packs across it; `setNumQubits` re-spans it rather than dropping it, and a drag can only move it in time. It was withheld from the palette while it drew as a one-wire box — a learner who placed one saw every panel stay identical and concluded the tool was broken — and is back now that it reads as a divider.
- **Saved circuits live in two places on purpose.** `lib/quantum/persistence.js` is localStorage and belongs to the machine, which is all a signed-out visitor can have; `lib/savedCircuits.js` follows the account. The latter swallows nothing, for the same reason `savedCode.js` does not. `persistence.js` also keeps a **working draft** — the composer used to hold the only copy of an unsaved circuit in React state, so a refresh threw away the work and the whole undo stack.
- **Challenge targets are explicit amplitudes, never reference circuits.** A reference circuit *is* the solution, and shipping it in the data is one devtools glance from spoiling every challenge. Scoring is `|⟨target|ψ⟩|²`, which ignores global phase, and skips measurement — a collapsed run is one sample, not the state being asked for. Scoring on probabilities instead would mark `|−⟩` correct for a `|+⟩` challenge.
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
