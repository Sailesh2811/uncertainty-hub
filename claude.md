# Quantum Codebook - Application Overview

## Introduction
The **Quantum Codebook** (branded "Qaulium / Qualium AI" in assets) is a modern, interactive, full-stack educational platform designed to teach quantum computing concepts. It spans topics from beginner principles (like qubits and superposition) to intermediate algorithms (Grover's, QFT) and cutting-edge research topics (Fault Tolerant Computing, Quantum Machine Learning).

Beyond structured lessons, it ships hands-on tools: a drag-and-drop **Circuit Sandbox**, a Monaco-based **Python/Qiskit Compiler** that runs real quantum code server-side, and a block-based **Research Notebook**. User accounts and progress tracking are handled via **Supabase** (Google OAuth + lesson/quiz/code persistence).

The application is structured to deliver theory, mathematical foundations, interactive simulations (laboratories), and knowledge checks (quizzes) in a visually stunning, dynamic, and state-driven interface.

---

## Behavioral Contracts (non-obvious)

- **Research track renders differently.** `SimulationSection` and `QuizSection` are deliberately disabled for `level: "research"`; those lessons render `open_questions` instead of a quiz.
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

## Design Philosophy

The Quantum Codebook commits fully to an **advanced, premium aesthetic**.
- A custom, variable-driven CSS design system is the primary styling layer; Tailwind 4 utilities are used alongside it for layout/spacing.
- Utilizes "glassmorphism", subtle border glows (`var(--accent)`), vibrant interactive states, and detailed typography.
- Uses semantic CSS variables for consistency: `var(--surface-soft)`, `var(--text-primary)`, `var(--accent-strong)`, ensuring a harmonious and distinctly "quantum/high-tech" look across all lessons.



## Ongoing Improvement Goals
- Improve content quality (theory depth, clarity, mathematical foundations) in all tracks 
- Fix simulations that don't match their lesson content
- Add inline visuals for select topics during explanation
- Refine UI consistency across components
## fixing broken simulations 
- in single gates add and drop of gates is not efficient.. i mean we are adding one place and circuit is being generated at one place and gates desing is also not good i want it to simple each reperesenting their symbol or properties like for hadamard gate just H on top
- right now measurement and superpostion has same simulation can u make them more specific 
- in multi qubit syetem also gates are not good and add and drop has so many issues can u fix it 
- grovers algorithm also their so many issue with simulation and representation of oracle mark and aplitude view make sure they are represented properly and easy for user to understand by looking.. i mean graph section needs loot of improvement
