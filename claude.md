# Quantum Codebook - Application Overview

## Introduction
The **Quantum Codebook** (branded "Qaulium / Qualium AI" in assets) is a modern, interactive, full-stack educational platform designed to teach quantum computing concepts. It spans topics from beginner principles (like qubits and superposition) to intermediate algorithms (Grover's, QFT) and cutting-edge research topics (Fault Tolerant Computing, Quantum Machine Learning).

Beyond structured lessons, it ships hands-on tools: a drag-and-drop **Circuit Sandbox**, a Monaco-based **Python/Qiskit Compiler** that runs real quantum code server-side, and a block-based **Research Notebook**. User accounts and progress tracking are handled via **Supabase** (Google OAuth + lesson/quiz/code persistence).

The application is structured to deliver theory, mathematical foundations, interactive simulations (laboratories), and knowledge checks (quizzes) in a visually stunning, dynamic, and state-driven interface.

## Tech Stack

### Frontend
- **Framework**: React 19 (via Vite 8)
- **Styling**: A **vanilla CSS design system** (`index.css`) — deep customization, sleek dark modes, glassmorphism (`soft-panel`), semantic CSS variables — **plus Tailwind CSS 4** (`@tailwindcss/vite`, imported via `@import "tailwindcss"` in `index.css`). Both are used together: utility classes appear throughout components alongside the custom variable-driven system.
- **Routing**: React Router DOM 7, with all pages lazy-loaded / code-split (`App.jsx`)
- **Animation**: `framer-motion`
- **Icons**: `lucide-react`
- **Markdown/Math Rendering**: `@mdx-js/react`, `react-katex`, `rehype-katex`, `remark-math`, `remark-gfm` (used in `LessonContentRenderer.jsx`)
- **Code editor**: `@monaco-editor/react` (compiler + sandbox code panels)
- **HTTP**: `axios`
- **Auth/DB client**: `@supabase/supabase-js`

### Backend
- **Framework**: FastAPI (Python), running via Uvicorn; Pydantic v2 for validation.
- **Data Storage**: JSON-based static content (lessons) **plus Supabase (Postgres)** for user progress, quiz scores, and saved code.
- **Quantum engines**: **Stim** (Clifford/stabilizer sampling), **Qiskit** + **Qiskit-Aer** (statevector fallback), **PennyLane**, **Cirq**, with **NumPy**/**Matplotlib**.
- **API**: REST endpoints under `/api` across five routers — `lessons`, `simulate`, `execute`, `progress`, `saved_code`.

---

## Project Structure

```text
quantum codebook/
├── backend/
│   ├── app/
│   │   ├── main.py                    (FastAPI app; lifespan starts the WorkerPool)
│   │   ├── db.py                      (Supabase client init)
│   │   ├── routes/
│   │   │   ├── lessons.py             (read JSON lessons)
│   │   │   ├── simulate.py            (StimSimulator: Stim + Qiskit fallback)
│   │   │   ├── execute.py             (sandboxed Python/Qiskit execution)
│   │   │   ├── progress.py            (lesson + quiz persistence → Supabase)
│   │   │   └── saved_code.py          (CRUD for saved compiler snippets)
│   │   ├── simulator/                 (stim_simulator.py — dual-engine)
│   │   └── services/                  (worker_pool.py, executor_worker.py)
│   ├── content/
│   │   ├── beginner/        (JSON content files)
│   │   ├── intermediate/
│   │   ├── advance/
│   │   └── research/
│   ├── requirements.txt
│   └── venv/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── LessonContentRenderer.jsx
│   │   │   ├── QuizSection.jsx
│   │   │   ├── SimulationSection.jsx  (registry-driven simulator dispatcher)
│   │   │   ├── TheorySection.jsx
│   │   │   ├── circuit/               (sandbox UI: canvas, palette, panels)
│   │   │   ├── notebook/              (block-based notebook editor)
│   │   │   ├── topic_simulators/      (per-topic lesson labs)
│   │   │   └── research_simulators/   (custom research visualizations)
│   │   ├── lib/
│   │   │   ├── quantum/               (pure-JS state-vector sim + circuit model)
│   │   │   ├── notebook/              (notebookStore, templates)
│   │   │   ├── auth.js                (Supabase Google OAuth + local fallback)
│   │   │   ├── access.js              (freemium lesson gating)
│   │   │   └── progress.js
│   │   ├── pages/
│   │   │   ├── Lesson.jsx
│   │   │   ├── CircuitSandbox.jsx
│   │   │   ├── Compiler.jsx
│   │   │   ├── Notebook.jsx / NotebookNote.jsx
│   │   │   ├── Home.jsx / About.jsx / Papers.jsx / NotFound.jsx
│   │   ├── App.jsx                    (router; all pages lazy-loaded)
│   │   ├── index.css                 (Core Design System + `@import "tailwindcss"`)
│   │   ├── main.jsx
│   ├── vite.config.js                (react + tailwindcss plugins; /api dev proxy)
│   └── package.json
└── CLAUDE.md                        (You are reading this file)
```

---

## Core Systems & Features

### 1. Learning Tracks (`backend/content/`)
The curriculum is divided into four main tracks, built exclusively from JSON documents:
- **Beginner**: Fundamentals like single quotes, entanglement, measurement.
- **Intermediate**: Error correction, noise models, QFT.
- **Advanced**: Shor's algorithm, Hamiltonian simulation, QAOA.
- **Research**: High-level theory focuses (Fault Tolerance, QML, Chemistry).

Each JSON contains:
- `title`, `level`
- `theory`: Introductions, key points, and deep-dive conceptual keys.
- `mathematical_foundation`: Formulas defining states, Hamiltonians, or updates.
- `quiz` (For Beginner/Intermediate/Advanced) or `open_questions` (For Research).
- `simulation` data mapping theoretical context to interactive components.

### 2. Frontend Dynamic Lesson Page (`Lesson.jsx`)
The `Lesson.jsx` page acts as the main rendering orchestrator. It fetches a lesson by `id` from the backend and conditionally mounts appropriate subcomponents:
- **TheorySection**: Parses and structures the textual data (using `LessonContentRenderer` for MDX and customized `<MathText />`).
- **SimulationSection**: Renders the relevant interactive tool for standard levels. *Note: Disabled for the `research` level to prioritize deep conceptual overview.*
- **QuizSection**: Tests user knowledge using an interactive UI. Answers are submitted and explanations are generated dynamically. *Disabled for the `research` level.*
- **Open Questions**: Specifically activated on `research` tracks to provoke thought and highlight real-world physical and mathematical bottlenecks.

### 3. Interactive Quantum Simulators (`SimulationSection.jsx`)
Simulators are custom React components explicitly tailored to visualize quantum behaviors:
- Found inside `frontend/src/components/research_simulators/` and various other interactive directories.
- They visualize aspects like **Ansatz Generation**, **Cost Function Minimization**, **Topological Braiding**, and **Fault-Tolerant Surface Codes**.
- Often integrated with state arrays and graphical interfaces to manually manipulate "noise", "gates", or "parameters".

### 4. Content Renderer Engine (`LessonContentRenderer.jsx`)
Uses MDX evaluation at runtime to transform strings from the JSON data into styled React components.
- Handles `<Formula />` cards, inline LaTeX physics equations, inline gate sequence pills (`<GateSequence />`), and callouts (`<Callout />`), allowing the JSON texts to remain incredibly rich.

### 5. Hands-on Tools
Beyond lessons, three standalone tools share the same shell:
- **Circuit Sandbox** (`CircuitSandbox.jsx` + `components/circuit/*`): drag-and-drop circuit builder backed by the pure-JS quantum core (`lib/quantum/`). The canonical circuit model (`circuitModel.js`) handles layout/collision/auto-arrange; `simulator.js` recomputes statevector, probabilities, and per-qubit Bloch vectors entirely in the browser; `codegen.js` exports equivalent Qiskit code.
- **Compiler** (`Compiler.jsx`): Monaco editor that POSTs to `/api/execute`, runs real Qiskit/PennyLane/Cirq in a sandboxed worker subprocess, and renders stdout/stderr + base64 Matplotlib plots. Snippets persist via `/api/code`. Requires sign-in.
- **Research Notebook** (`Notebook.jsx`/`NotebookNote.jsx` + `components/notebook/*`): custom block-based editor (text, code, circuit, markdown) with its own `notebookStore.js`.

### 6. Quantum Simulation — two engines
- **Client-side** (`lib/quantum/simulator.js`): instant pure-JS state-vector math powering the sandbox and most labs; no network round-trip.
- **Server-side** (`backend/app/simulator/stim_simulator.py`): authoritative dual-engine — **Stim** for Clifford circuits with measurement (fast stabilizer sampling), **Qiskit `Statevector`** fallback for non-Clifford gates and pure statevector requests.

### 7. Auth, Persistence & Access
- **Supabase** (Postgres) stores lesson progress, quiz scores, and saved code. `auth.js` does Google OAuth with a localStorage fallback for local sign-in.
- **`access.js`** enforces freemium gating: a fixed number of free lessons per track for signed-out users; signed-in users get everything; the compiler requires sign-in.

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