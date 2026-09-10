# Quantum Codebook — Project Report

> **Status: historical snapshot, superseded.** Written 2026-06-14, when the
> platform had 22 lessons, no guided projects, no research studios, no saved
> circuits and no chapter format. Kept as a record of that point in the build.
> For the current system read [`README.md`](README.md) (what it is and how to
> run it) and [`CLAUDE.md`](CLAUDE.md) (the contracts that are easy to break).

*Generated 2026-06-14. A full technical overview of the codebase: tech stack, architecture, features, and how the pieces connect.*

---

## 1. What the project is

**Quantum Codebook** (branded "Qaulium / Qualium AI" in assets) is a full-stack, interactive educational platform for learning quantum computing. It combines:

- **Structured lessons** across four difficulty tracks (Beginner → Intermediate → Advanced → Research), each with theory, mathematical foundations, interactive simulators, and quizzes.
- **Hands-on tools**: a drag-and-drop circuit sandbox, a Python/Qiskit code compiler that runs real quantum code server-side, and a research notebook.
- **User accounts & progress tracking** via Supabase (Google OAuth + lesson/quiz persistence).

It is split into a **React (Vite) frontend** and a **FastAPI (Python) backend**, talking over a REST API.

---

## 2. Tech stack

### Frontend (`frontend/`)
| Concern | Choice |
|---|---|
| Framework | **React 19** via **Vite 8** |
| Routing | **react-router-dom 7** (with lazy/code-split routes) |
| Styling | **Vanilla CSS design system** (`index.css`) + **Tailwind 4** (`@tailwindcss/vite`) |
| Animation | **framer-motion** |
| Icons | **lucide-react** |
| Math/Markdown | **@mdx-js/react**, **react-katex**, **rehype-katex**, **remark-math**, **remark-gfm** |
| Code editor | **@monaco-editor/react** (compiler + sandbox code panels) |
| HTTP | **axios** |
| Auth/DB client | **@supabase/supabase-js** |
| Fonts | Inter, JetBrains Mono, Space Grotesk (`@fontsource/*`) |

### Backend (`backend/`)
| Concern | Choice |
|---|---|
| Web framework | **FastAPI** + **Uvicorn** |
| Validation | **Pydantic v2** |
| Database/auth | **Supabase** (Postgres) via `supabase` Python client |
| Numerics | **NumPy**, **Matplotlib** |
| Quantum engines | **Stim** (Clifford/stabilizer), **Qiskit** + **Qiskit-Aer**, **PennyLane**, **Cirq** |
| Content | Static **JSON** lesson files |

> Note: the stack has grown well beyond the original `CLAUDE.md` description (which said "Vanilla CSS only, JSON-only, no DB"). Tailwind, Supabase, Monaco, and a multi-engine code executor are all now part of the system.

---

## 3. High-level architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         BROWSER (React SPA)                   │
│                                                               │
│  Pages: Home, Lesson, CircuitSandbox, Compiler, Notebook,     │
│         Papers, About, NotFound      (all lazy-loaded)        │
│                                                               │
│  ├─ Client-side quantum simulator (lib/quantum/*)  ◀── fast,  │
│  │   state-vector math in pure JS                  no network │
│  ├─ Supabase JS client  ── Google OAuth + session             │
│  └─ axios ── /api/* ───────────────────────────────┐          │
└────────────────────────────────────────────────────│─────────┘
                             │ Vite dev proxy
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI BACKEND (Uvicorn)                  │
│                                                               │
│  /api/lessons/*    → reads JSON content files                 │
│  /api/simulate/*   → StimSimulator (Stim + Qiskit fallback)   │
│  /api/execute      → WorkerPool → sandboxed Python subprocess │
│  /api/progress/*   → Supabase tables (lesson_progress, quiz)  │
│  /api/code/*       → Supabase table (saved_code)              │
│                                                               │
│  content/{beginner,intermediate,advance,research}/*.json      │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
                       ┌───────────────┐
                       │   Supabase    │  (Postgres: progress,
                       │   (Postgres)  │   quiz scores, saved code)
                       └───────────────┘
```

**Key architectural decision:** quantum simulation happens in **two places**:
1. **Client-side** (`lib/quantum/simulator.js`) — a pure-JS state-vector simulator powering the interactive Circuit Sandbox and most lesson labs. Instant, no network round-trip.
2. **Server-side** (`/api/simulate`, `/api/execute`) — for real Stim/Qiskit/PennyLane execution, sampling shots, and running arbitrary user Python code.

---

## 4. Backend in detail (`backend/app/`)

### `main.py` — app entry
- Creates the FastAPI app, enables permissive CORS (`allow_origins=["*"]`).
- Uses a **lifespan** context to start/stop the persistent code-execution **WorkerPool** on server boot/shutdown.
- Mounts five routers under `/api`.

### Routes (`routes/`)
| File | Endpoints | Purpose |
|---|---|---|
| `lessons.py` | `GET /api/lessons/` (list, optional `?level=`), `GET /api/lessons/{name}` | Reads JSON lesson files from `content/`, builds summaries, returns full lesson on demand. Searches all four track folders if no level given. |
| `simulate.py` | `POST /api/simulate/custom`, `GET /api/simulate/{topic}` | Runs the `StimSimulator` on either ad-hoc operations or a lesson's embedded `simulation.operations`. |
| `execute.py` | `POST /api/execute` | Runs user-submitted Python/Qiskit code in a sandboxed subprocess; captures stdout/stderr and Matplotlib plots as base64 PNGs. |
| `progress.py` | `POST /api/progress/mark`, `GET /api/progress/{email}`, `POST /api/quiz/submit`, `GET /api/quiz/{email}` | Lesson completion + quiz score persistence in Supabase. |
| `saved_code.py` | `POST/GET/PUT/DELETE /api/code/...` | CRUD for saved compiler snippets in Supabase. |

### Quantum simulation engine (`simulator/stim_simulator.py`)
A smart **dual-engine** simulator:
- **Stim** is used when all gates are Clifford-supported *and* a measurement is present (fast stabilizer sampling of shots).
- **Qiskit `Statevector`** is the fallback for non-Clifford gates (T, rotations, controlled-U, QFT†, Toffoli, etc.) or pure statevector requests.
- Returns amplitudes, probabilities, measurement counts, and a pre-measurement state. Includes a hand-rolled inverse-QFT builder and a probability→counts rounding routine that preserves the total shot count.

### Code executor (`services/`)
This is the most security-sensitive subsystem (the "compiler" backing `/api/execute`):
- **`worker_pool.py`** — a pool of 4 long-lived worker subprocesses, each talking to the server over an authenticated `multiprocessing` socket. Workers are **recycled after 50 jobs** and **killed/restarted on timeout or error**. Jobs are dispatched via an `asyncio.Queue`.
- **`executor_worker.py`** — the actual subprocess that imports quantum libs once and executes code on demand.
- **Safety layer** (in `execute.py`): a regex blocklist rejects `os.system`, `subprocess`, `open`, `eval`/`exec`, `__import__`, sockets, `requests`/`urllib`, `ctypes`, etc. before execution. A 30s timeout, 100KB code cap, 50KB output cap, and a restricted env are enforced. Matplotlib is forced to the `Agg` backend and figures are auto-saved/returned as base64.

### `db.py`
Initializes the Supabase client from environment variables (`.env` / `python-dotenv`).

### Content (`content/`)
Static JSON, one file per lesson, grouped by track:
- **beginner** (5): qubits_states, single_gates, measurement, superposition, entanglement
- **intermediate** (10): multi_qubit_system, superdense_coding, quantum_teleportation, deutsch_jozsa, qft, phase_estimation, grovers_algorithm, vqe, noise_model, quantum_error_correction
- **advance** (5): shors_algorithm, hamiltonian_simulation, qaoa, quantum_walks, surface_code
- **research** (6): variational_quantum_algorithms, quantum_machine_learning, topological_quantum_computing, quantum_chemistry, fault_tolerant_quantum_computing, quantum_networking

Each JSON carries `title`, `level`, `theory`, `mathematical_foundation`, `simulation` (operations for the backend simulator), and `quiz` (or `open_questions` for research).

---

## 5. Frontend in detail (`frontend/src/`)

### Routing & shell
- **`App.jsx`** — `BrowserRouter` with all pages **lazy-loaded** (code-split) so heavy deps (Monaco, MDX/KaTeX) only download on the routes that need them. A `Suspense` skeleton fallback covers load time.
- **`Layout.jsx`** — shared chrome (`Header`, `Sidebar`, `<Outlet/>`).
- Routes: `/` (Home), `/about`, `/lesson/:id`, `/compiler`, `/sandbox`, `/notebook` + `/notebook/:id`, `/papers`, and a catch-all 404. `/track/:level` redirects to home.

### Pages (`pages/`)
| Page | Role |
|---|---|
| `Home.jsx` | Landing page; track/lesson browser. |
| `Lesson.jsx` | **The orchestrator.** Fetches a lesson by `id` via axios, gates access (free vs signed-in), and conditionally mounts `TheorySection`, `SimulationSection`, `QuizSection` (or open questions for research), plus a `WorkflowDiagram`. Marks progress on visit. |
| `CircuitSandbox.jsx` | Full drag-and-drop circuit builder (uses `components/circuit/*` + the client-side simulator). |
| `Compiler.jsx` | Monaco-based Python/Qiskit editor that POSTs to `/api/execute` and renders stdout/stderr + plot images; saves snippets via `/api/code`. |
| `Notebook.jsx` / `NotebookNote.jsx` | Research notebook with block-based notes (text, code, circuit, markdown). |
| `Papers.jsx`, `About.jsx`, `NotFound.jsx` | Supporting pages. |

### Lesson rendering pipeline
`Lesson.jsx` → `TheorySection` → **`LessonContentRenderer.jsx`** (runtime **MDX** evaluation turning JSON strings into styled React: `<Formula/>`, `<Callout/>`, `<GateSequence/>`, inline LaTeX) + **`MathText.jsx`** (KaTeX). Math normalization helpers live in `lib/mathNormalize.js` / `lib/quantumText.js`.

### Simulation system (`SimulationSection.jsx` — the dispatcher)
`SimulationSection` maps each lesson `topic` to the right interactive component via three registries:
1. **`RESEARCH_SIMULATORS`** — bespoke research visualizations (`research_simulators/`): QML, Topological, Quantum Chemistry, Fault-Tolerant, Quantum Network, and a VQA simulator (the VQA one has its own sub-engine in `vqa/`: `ansatzGenerator.js`, `costFunction.js`, `optimizer.js`, `VisualizationPanel.jsx`).
2. **`TOPIC_LABS`** — per-topic labs (`topic_simulators/`): Grover, QAOA, NoiseModel, Superposition, Measurement, QFT, PhaseEstimation, QEC, VQE, Hamiltonian, QuantumWalk, Shor, SurfaceCode. Some also include the standard circuit view.
3. **Fallbacks** — `MultiQubitSimulator`, `QubitLab`, `StateVisualizationLab`, or the generic `StandardCircuitSimulation` driven by the lesson's `simulation` JSON.

### Client-side quantum library (`lib/quantum/`)
This is the engine behind the sandbox and most labs — a clean, pure-function design:
| File | Responsibility |
|---|---|
| `gates.js` | Gate definitions, static 2×2 matrices, rotation matrices, init-state presets. |
| `circuitModel.js` | **Canonical circuit model** `{ numQubits, gates[], inits[] }` + a pure **layout engine**: span reservation, collision detection, `findFreeColumn`, drag/move, `autoArrange` (greedy left-packing), and `optimizeCircuit` (cancels inverse pairs, merges rotations). |
| `simulator.js` | Pure-JS **little-endian state-vector simulator**: builds initial state, applies controlled gates/SWAP, computes probabilities, per-qubit **reduced Bloch vectors** (partial trace), and labelled amplitudes. |
| `codegen.js` | Exports a circuit to code (e.g. Qiskit). |
| `analysis.js` | Derived circuit metrics/analysis. |
| `templates.js` / `persistence.js` | Prebuilt circuits + save/load. |

### Circuit UI (`components/circuit/`)
`CircuitCanvas`, `GatePalette`, `GateInspector`, `CodePanel`, `ProbabilityGraph`, `StatevectorPanel`, `StatsPanel`, `QSphere`, `VizDock`, `ValidationPanel`, `TemplatesMenu`, `ProjectMenu` — the building blocks of the sandbox, all reading from the canonical circuit model.

### Visualization components
`BlochSphere.jsx` (+ `lib/blochSphere.js`), `QuantumComputer3D.jsx`, `HeroAtom.jsx`, `ProbabilityChart.jsx`, `CircuitRenderer.jsx`, `CircuitComposer.jsx`.

### Notebook (`components/notebook/` + `lib/notebook/`)
Block-based editor: `TextBlock`, `CodeBlock`, `CircuitBlock`, `MarkdownView`, `NotebookCircuitView`. State managed by a custom `notebookStore.js` with `templates.js`. (Per project memory, this was built custom rather than with TipTap.)

### Auth & access (`lib/`)
- **`auth.js`** — Supabase Google OAuth with a **localStorage fallback** (name+email local sign-in). Handles session checks and auth-change subscriptions; stores a normalized user (name, email, initials, avatar, provider).
- **`access.js`** — freemium gating: a fixed number of **free lessons per track** for signed-out users (3 beginner, 2 each elsewhere); signed-in users get everything; the compiler requires sign-in.
- **`progress.js`** — marks lessons visited locally and syncs to the DB.
- Other libs: `lessons.js` (single source of truth for tracks/lesson lists), `theme.js` (track colors), `branding.js`, `headerState.js`, `lessonContent.js`.

---

## 6. Data flow examples

**Viewing a lesson:**
`/lesson/qft` → `Lesson.jsx` axios `GET /api/lessons/qft` → backend reads `content/intermediate/qft.json` → renders Theory (MDX+KaTeX) + `SimulationSection` mounts `QftLab` + `QuizSection` → on visit, `progress.js` POSTs to `/api/progress/mark` (Supabase).

**Building a circuit (sandbox):**
User drags gates → `circuitModel.js` mutates the canonical model & auto-arranges → `simulator.js` recomputes statevector/probabilities/Bloch vectors **entirely in the browser** → `codegen.js` shows equivalent Qiskit code. No backend needed unless shot-sampling.

**Running code (compiler):**
Monaco editor → `POST /api/execute` → safety regex check → `WorkerPool` hands the job to a worker subprocess → real Qiskit/PennyLane/Cirq runs → stdout/stderr + base64 plots returned → rendered. Snippets saved via `/api/code` (Supabase).

---

## 7. Dev/build setup
- **Frontend:** `npm run dev` (Vite dev server). Vite **proxies `/api/*` → `http://localhost:8000`** so there's no CORS/URL juggling in dev. `npm run build` for production, `npm run lint` for ESLint.
- **Backend:** Uvicorn serving the FastAPI app on `:8000`; interactive docs at `/docs`. Deps in `requirements.txt`; secrets via `.env`.

---

## 8. Notable strengths & observations

**Strengths**
- Clean separation: a **pure, side-effect-free quantum core** (`lib/quantum/`) cleanly separated from UI.
- **Dual simulation strategy** (instant client-side JS vs. authoritative server-side Stim/Qiskit) is a smart performance/accuracy trade-off.
- **Security-conscious code executor**: subprocess isolation, worker recycling, regex blocklist, timeouts, output caps, restricted env.
- **Performance-conscious frontend**: route-level code splitting keeps the initial bundle small.
- Rich, registry-driven simulator dispatch makes adding per-topic labs straightforward.

**Things worth noting / potential follow-ups**
- **`CLAUDE.md` is out of date** — it still describes a vanilla-CSS, JSON-only, no-DB app. Worth updating to reflect Tailwind, Supabase, Monaco, and the executor.
- **Supabase anon key & URL are hardcoded** in `frontend/src/lib/auth.js`. That's fine for a publishable anon key, but worth being deliberate about.
- **CORS is fully open** (`allow_origins=["*"]`) — acceptable in dev, should be tightened for production.
- The code-executor blocklist is regex-based (deny-list). Robust for an educational tool, but a true sandbox (container/seccomp) would be stronger if ever exposed publicly.
- Per `CLAUDE.md`, there are known UX issues to address in the gate add/drop interactions and several lesson simulators (single gates, multi-qubit, Grover graph view) — these are tracked improvement goals.
```    