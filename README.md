<p align="center">
  <img src="frontend/src/assets/Qualium-AI-Logo.png" alt="Qaulium AI" width="180" />
</p>

<h1 align="center">Quantum Codebook</h1>

<p align="center">
  An open-source platform for interactive quantum computing education.<br/>
  Theory. Simulation. Practice. From qubits to research frontiers.
</p>

<p align="center">
  <a href="#overview">Overview</a> &nbsp;&bull;&nbsp;
  <a href="#curriculum">Curriculum</a> &nbsp;&bull;&nbsp;
  <a href="#projects">Projects</a> &nbsp;&bull;&nbsp;
  <a href="#the-workbench">Workbench</a> &nbsp;&bull;&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;&bull;&nbsp;
  <a href="#getting-started">Getting Started</a> &nbsp;&bull;&nbsp;
  <a href="#api-reference">API</a> &nbsp;&bull;&nbsp;
  <a href="#contributing">Contributing</a>
</p>

---

## Overview

Quantum Codebook is a full-stack educational platform built by **Qaulium AI** that teaches quantum computing through structured lessons, guided reproductions of published results, and real-time circuit simulation.

Most lessons combine three layers:

1. **Theory** — conceptual foundations rendered with LaTeX mathematics
2. **Simulation** — an interactive lab built for that specific concept
3. **Assessment** — a knowledge check with instant feedback, or open research questions

Simulation runs on real frameworks (Qiskit, Cirq, PennyLane, Stim) plus a purpose-built in-browser statevector engine — not toy approximations. Students build circuits, watch measurement distributions converge, move states around the Bloch sphere, and reproduce research-grade algorithms, all in the browser.

---

## Curriculum

**26 lessons across four tracks.** `/learn` presents them as four concept maps rather than a numbered list: each track's core object sits at the centre, its lessons orbit it, and every edge is labelled with the relationship it stands for.

### Beginner — Foundations (5)
Qubits and States &bull; Single Gates &bull; Superposition &bull; Measurement &bull; Entanglement

### Intermediate — Core Algorithms (10)
Multi-Qubit Systems &bull; Superdense Coding &bull; Quantum Teleportation &bull; Deutsch–Jozsa &bull; Quantum Fourier Transform &bull; Quantum Phase Estimation &bull; Grover's Algorithm &bull; VQE &bull; Noise Models &bull; Quantum Error Correction

### Advanced — Specialization (5)
Shor's Algorithm &bull; Hamiltonian Simulation &bull; QAOA &bull; Quantum Walks &bull; Surface Codes

### Research — Frontiers (6)
Variational Quantum Algorithms &bull; Quantum Machine Learning &bull; Topological Quantum Computing &bull; Quantum Chemistry &bull; Fault-Tolerant Quantum Computing &bull; Quantum Networking

Research lessons have no quiz. They present open questions and a research-grade studio, and complete on being read to the end.

### Two lesson formats

Most lessons are generated: the JSON in `backend/content/` is compiled to MDX at runtime and rendered in a single column. A lesson registered in `frontend/src/components/chapters/chapterRegistry.js` opts out and ships a hand-built **chapter** instead — numbered parts, purpose-built interactive SVG figures, worked examples, self-checks, and the lab and knowledge check moved to the end. Long chapters are paginated at `/lesson/:id/:part`. `qubits_states` is the first of these.

---

## Projects

**24 guided projects**, each a reproduction of a real published result: 18 project workspaces at `/projects/:slug` and 6 research studios. A workspace opens with a brief on one side and a live Qiskit editor on the other, running server-side against the same engine as the Compiler, with the paper it reproduces linked alongside.

| Level | Projects |
|---|---|
| Beginner | Quantum RNG &bull; Bell states and CHSH &bull; Grover search &bull; Deutsch–Jozsa / Bernstein–Vazirani &bull; Teleportation &bull; BB84 key distribution |
| Intermediate | QAOA for Max-Cut &bull; VQE ground-state chemistry &bull; Quantum-kernel SVM &bull; Shor and RSA &bull; Phase estimation for chemistry &bull; Portfolio optimization |
| Advanced | Surface-code logical qubit &bull; Error mitigation (ZNE, PEC) &bull; Quantum GANs &bull; HHL linear systems &bull; Barren-plateau trainability &bull; QAOA logistics scheduling |
| Researcher | Lattice surgery &bull; Random-circuit sampling and XEB &bull; qLDPC decoding &bull; Utility-scale Trotter + PEC &bull; Provable quantum-kernel speedup &bull; Pulse-level DRAG control |

---

## The workbench

Three tools, indexed at `/tools`. They are not part of the syllabus: you use them against whatever you are working on, including nothing at all.

- **Circuit Sandbox** (`/sandbox`) — drag-and-drop composer for up to 12 qubits, running on an in-browser statevector engine with no round-trip. Live statevector, per-qubit Bloch spheres, Q-sphere and shot histogram; a classical register with multi-bit conditional gates; optional noise channels sampled as Monte-Carlo trajectories; import from OpenQASM 2, and export as Qiskit, Cirq, PennyLane or OpenQASM.
- **Research Notebook** (`/notebook`) — a TipTap block editor storing Markdown, mixing prose, LaTeX, runnable code blocks and live embedded circuits. Versions, backlinks, attachments and share-by-link.
- **Compiler** (`/compiler`) — Monaco editor wired to a real Python/Qiskit runtime in a sandboxed worker pool on the server. Requires sign-in, because it executes code on our machines.

Plus a **Dashboard** with progress, quiz history and an activity calendar, for signed-in users.

---

## Accounts and access

Auth is Supabase (email/password and Google OAuth). Signed-out visitors get a fixed number of free lessons per track (`frontend/src/lib/access.js`) plus the sandbox and the notebook; signing in unlocks the full library, the Compiler, and cloud-synced progress, saved code and saved circuits.

A lesson is completed by the **server**, in one of two ways: tracks 1–3 by scoring 70% or better on the knowledge check, and the research track by reading to the end. Opening a lesson does not complete it.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                          Frontend                            │
│      React 19 + Vite 8 + MDX + KaTeX + Tailwind 4 + CSS      │
│                                                              │
│  Routes:  / (overview)  /learn  /projects[/:slug]  /tools    │
│           /lesson/:id[/:part]  /sandbox  /compiler           │
│           /notebook[/:id]  /dashboard  /settings  /login     │
│  Engines: lib/quantum/*  (statevector, sampled in a Worker)  │
│  System:  auth · access · progress · theme · conceptMap      │
└───────────────────────────┬──────────────────────────────────┘
                            │ /api (proxied in dev)
┌───────────────────────────▼──────────────────────────────────┐
│                          Backend                             │
│                     FastAPI + Uvicorn                        │
│                                                              │
│  /api/lessons/*    JSON content from the filesystem          │
│  /api/simulate/*   Stim (Clifford) → Qiskit Statevector      │
│  /api/execute      user Python in a sandboxed worker pool    │
│  /api/progress · /api/quiz · /api/code · /api/circuits ·     │
│  /api/activity     persisted to Supabase, keyed on auth.uid  │
└───────────────────────────┬──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│           Supabase (Postgres + Auth + RLS)                   │
│  profiles · lesson_progress · quiz_scores · saved_code ·     │
│  saved_circuits · login_days · notebook_*                    │
└──────────────────────────────────────────────────────────────┘
```

Two simulation engines, on purpose. The client-side statevector engine in `frontend/src/lib/quantum/simulator.js` powers the sandbox and most lesson labs with no network round-trip, and shot sampling runs in a Web Worker. The server-side engine in `backend/app/simulator/stim_simulator.py` is dual-engine: **Stim** for Clifford circuits with measurement, falling back to **Qiskit `Statevector`** for non-Clifford gates.

### Frontend stack

| Dependency | Version | Role |
|-----------|---------|------|
| React | 19 | Component framework |
| Vite | 8 | Build tooling and dev server |
| React Router | 7 | Client-side routing |
| MDX | 3 | Lesson content compilation |
| KaTeX | 0.16 | LaTeX math rendering |
| Tailwind CSS | 4 | Layout utilities alongside the CSS design system |
| TipTap | 3 | Notebook block editor |
| Monaco | 4.7 | Compiler and code blocks |
| Framer Motion | 12 | Chapter and page motion |
| three / react-three-fiber | 0.185 / 9 | Cryostat and hero scenes |
| Supabase JS | 2 | Auth and data |
| Axios | 1.13 | API communication |
| Lucide | 0.577 | Iconography |
| Vitest | 3 | Test runner |

### Backend stack

| Dependency | Version | Role |
|-----------|---------|------|
| FastAPI | 0.115+ | Async web framework |
| Uvicorn | 0.30+ | ASGI server |
| Stim | 1.13+ | Clifford circuit simulation |
| Qiskit / Qiskit Aer | 1.0+ / 0.14+ | Circuit construction and statevector |
| Cirq | 1.4+ | Circuit construction and simulation |
| PennyLane | 0.44+ | Differentiable quantum programming |
| NumPy | 2.0+ | Numerical computation |
| Matplotlib | 3.9+ | Plot capture from executed code |
| Supabase | 2.x | Postgres client |
| PyJWT[crypto] | 2.8+ | Local access-token verification |

### Content system

Lessons are authored as JSON in `backend/content/`, organized by track, and version-controlled alongside the code. A lesson's canonical id is its file name, and `npm run check:roster` enforces that the file name, the roster entry in `frontend/src/lib/lessons.js` and the JSON's own `"id"` all agree.

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm
- A Supabase project (URL and key) for auth and persistence

### Backend

```bash
cd backend
python -m venv venv
source venv/Scripts/activate      # Windows (Git Bash)
# source venv/bin/activate        # macOS / Linux
pip install -r requirements.txt

# SUPABASE_URL and SUPABASE_KEY must be set in backend/.env
# or the app raises at import. See backend/README.md.
uvicorn app.main:app --reload
```

API at `http://localhost:8000`, interactive docs at `/docs`.

Database migrations in `supabase/migrations/` are applied **by hand** in the Supabase SQL editor, in numeric order. There is no migration runner; the files are the record of what was applied. `004` → `005` is a two-phase re-key with a required ordering — read `backend/README.md` before running either.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App at `http://localhost:5173`. Vite proxies `/api/*` to `localhost:8000` in development.

### Tests

```bash
cd frontend && npm test              # Vitest, ~825 tests
cd frontend && npm run lint
cd frontend && npm run check:roster  # + check:auth, check:cryostat

cd backend && ./venv/Scripts/python.exe -m pytest -q
```

Both suites are fast and expected to be green before any commit.

---

## Project Structure

```
Quantum-codebook/
│
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entry point
│   │   ├── auth.py                  # local JWT verification
│   │   ├── db.py                    # Supabase client (service role)
│   │   ├── routes/                  # lessons, simulate, execute, progress,
│   │   │                            # saved_code, saved_circuits, activity
│   │   ├── services/                # executor worker pool, rate limits,
│   │   │                            # rlimits, db errors, lesson index
│   │   └── simulator/
│   │       └── stim_simulator.py    # Stim + Qiskit execution
│   ├── content/
│   │   ├── beginner/                # 5 lesson JSONs
│   │   ├── intermediate/            # 10
│   │   ├── advance/                 # 5
│   │   └── research/                # 6
│   ├── tests/
│   └── requirements.txt
│
├── frontend/
│   ├── scripts/                     # check-roster, check-auth, check-cryostat
│   ├── src/
│   │   ├── components/
│   │   │   ├── chapters/            # long-form chapter format + figures
│   │   │   ├── circuit/             # sandbox panels
│   │   │   ├── notebook/            # TipTap editor, nodes, node views
│   │   │   ├── simulators/          # per-lesson labs
│   │   │   ├── projects/            # project labs
│   │   │   ├── research/            # research studios
│   │   │   ├── cryostat/            # 3D cryostat scene
│   │   │   ├── lesson_heroes/       # per-lesson hero art
│   │   │   └── ui/                  # shared primitives
│   │   ├── lib/
│   │   │   ├── quantum/             # statevector engine, codegen, QASM,
│   │   │   │                        # circuit model, algorithm modules
│   │   │   ├── notebook/            # store, sync, sharing, versions, assets
│   │   │   ├── projectWorkspaces/   # one brief per project
│   │   │   ├── research/            # research studio numerics
│   │   │   └── *.js                 # auth, access, progress, nav, tools,
│   │   │                            # conceptMap, lessons, theme
│   │   ├── pages/                   # routed pages
│   │   ├── index.css                # design system (dual theme)
│   │   └── App.jsx                  # route definitions
│   ├── vite.config.js
│   └── package.json
│
├── supabase/migrations/             # applied by hand, in numeric order
├── CLAUDE.md                        # engineering contracts and conventions
├── PLATFORM_OVERVIEW.md             # plain-language product summary
└── README.md
```

---

## API Reference

All routes are prefixed `/api`. Every authenticated route resolves the caller from the bearer token; **no route takes a user id from the client.**

| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| `GET` | `/lessons/` | — | List available lessons |
| `GET` | `/lessons/{id}` | — | Lesson content by id |
| `GET` | `/simulate/{topic}` | — | Prebuilt simulation for a lesson topic |
| `POST` | `/simulate/custom` | — | Run a supplied circuit (Stim / Qiskit) |
| `POST` | `/execute` | ✓ | Execute user Python in the sandboxed worker pool |
| `GET` | `/progress` | ✓ | Completed lessons for the caller |
| `POST` | `/progress/explored` | ✓ | Complete a **research** lesson by reading (refuses any other level) |
| `POST` | `/quiz/submit` | ✓ | Record a score, and write the completion if it passes |
| `GET` | `/quiz` | ✓ | Quiz history |
| `POST` | `/code/save` | ✓ | Save a snippet |
| `GET` | `/code` | ✓ | List snippets |
| `PUT` | `/code/{id}` | ✓ | Update a snippet |
| `DELETE` | `/code/{id}` | ✓ | Delete a snippet |
| `POST` | `/circuits` | ✓ | Save a sandbox circuit |
| `GET` | `/circuits` | ✓ | List saved circuits |
| `DELETE` | `/circuits/{id}` | ✓ | Delete a saved circuit |
| `POST` | `/activity/ping` | ✓ | Record today for the dashboard calendar (idempotent) |
| `GET` | `/activity` | ✓ | Activity days |

The notebook is local-first: it writes to `localStorage` synchronously and syncs notes, versions, attachments and shares straight to Supabase under RLS when signed in, so none of that traffic goes through this API.

Full interactive documentation is at `http://localhost:8000/docs` when the backend is running.

---

## Roadmap

- [x] Quantum compiler and code editor
- [x] Cloud-synced user accounts and progress
- [x] Research notebook with embedded circuits and code
- [x] Guided project workspaces and research studios
- [ ] Roll the long-form chapter format out beyond the first lesson
- [ ] Community-contributed lesson framework
- [ ] Quantum hardware backend integration
- [ ] Certification and assessment system
- [ ] Mobile application

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Keep both test suites green (`npm test`, `pytest -q`) and run the consistency guards
4. Commit your changes
5. Open a Pull Request against `main`

Read `CLAUDE.md` first. It records the non-obvious contracts — how completion is decided, how the classical register works, why noise is a simulation setting and not part of a circuit — that are easy to break by accident.

For bug reports and feature requests, please open an issue.

---

<p align="center">
  Built by <strong>Qaulium AI</strong><br/>
  Making quantum computing education accessible, interactive, and engineering-focused.
</p>
