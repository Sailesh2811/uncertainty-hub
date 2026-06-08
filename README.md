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
  <a href="#architecture">Architecture</a> &nbsp;&bull;&nbsp;
  <a href="#getting-started">Getting Started</a> &nbsp;&bull;&nbsp;
  <a href="#api-reference">API</a> &nbsp;&bull;&nbsp;
  <a href="#roadmap">Roadmap</a> &nbsp;&bull;&nbsp;
  <a href="#contributing">Contributing</a>
</p>

---

## Overview

Quantum Codebook is a full-stack educational platform built by **Qaulium AI** that teaches quantum computing through structured lessons and real-time quantum circuit simulation.

Each lesson combines three layers:

1. **Theory** — conceptual foundations rendered with LaTeX mathematics
2. **Simulation** — interactive quantum circuits with live state visualization
3. **Assessment** — quizzes with instant feedback, or open research questions

The platform runs quantum simulations on real frameworks (Qiskit, Cirq, PennyLane, Stim) — not toy approximations. Students build circuits, observe measurement distributions, manipulate Bloch sphere states, and explore research-grade algorithms, all in the browser.

---

## Curriculum

The curriculum spans four progressive tracks covering 22 topics.

### Beginner — Foundations
Qubits & States &bull; Single Gates &bull; Measurement &bull; Superposition &bull; Entanglement

### Intermediate — Core Algorithms
Multi-Qubit Systems &bull; Quantum Fourier Transform &bull; Grover's Algorithm &bull; VQE &bull; Noise Models &bull; Quantum Error Correction

### Advanced — Specialization
Shor's Algorithm &bull; Hamiltonian Simulation &bull; QAOA &bull; Quantum Walks &bull; Surface Codes

### Research — Frontiers
Variational Quantum Algorithms &bull; Quantum Machine Learning &bull; Topological Quantum Computing &bull; Quantum Chemistry &bull; Fault-Tolerant Quantum Computing &bull; Quantum Networking

Each topic includes dedicated interactive simulators. Research topics feature purpose-built laboratories for ansatz optimization, anyon braiding, molecular energy surfaces, surface code error correction, entanglement distribution, and QML training loops.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                     Frontend                         │
│  React 19 + Vite 8 + MDX + KaTeX + Custom CSS       │
│                                                      │
│  Pages:  Home / Lesson / About / 404                 │
│  Labs:   BlochSphere / CircuitComposer / 6 Research  │
│  System: theme.js / lessons.js / auth.js / progress  │
└──────────────────────┬──────────────────────────────┘
                       │ /api (proxied)
┌──────────────────────▼──────────────────────────────┐
│                     Backend                          │
│  FastAPI + Uvicorn                                   │
│                                                      │
│  /api/lessons/:id    → JSON content from filesystem  │
│  /api/simulate       → Qiskit + Stim execution       │
│  /api/execute        → Python quantum code compiler  │
│                                                      │
│  Content: 22 structured JSON files (no database)     │
└─────────────────────────────────────────────────────┘
```

### Frontend Stack

| Dependency | Version | Role |
|-----------|---------|------|
| React | 19 | Component framework |
| Vite | 8 | Build tooling and dev server |
| React Router | 7 | Client-side routing |
| MDX | 3 | Lesson content compilation |
| KaTeX | 0.16 | LaTeX math rendering |
| Tailwind CSS | 4 | Layout utilities |
| Axios | 1.13 | API communication |
| Lucide | 0.577 | Iconography |

### Backend Stack

| Dependency | Version | Role |
|-----------|---------|------|
| FastAPI | 0.115+ | Async web framework |
| Uvicorn | 0.30+ | ASGI server |
| Qiskit | latest | Quantum circuit construction |
| Cirq | latest | Quantum circuit construction and simulation |
| PennyLane | latest | Quantum differentiable programming |
| Stim | 1.13+ | Circuit simulation engine |
| NumPy | 2.0+ | Numerical computation |

### Content System

Lessons are authored as JSON documents stored in `backend/content/` and organized by track. Each document contains structured fields for theory, mathematical foundations, simulation configuration, and assessment. No database is required — content is version-controlled alongside code.

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm

### Backend

```bash
cd backend
python -m venv venv
source venv/Scripts/activate      # Windows (Git Bash / PowerShell)
# source venv/bin/activate        # macOS / Linux
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API available at `http://localhost:8000`. Interactive docs at `/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App available at `http://localhost:5173`.

> Vite proxies all `/api/*` requests to `localhost:8000` automatically during development.

---

## Project Structure

```
Quantum-codebook/
│
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI entry point
│   │   ├── routes/
│   │   │   ├── lessons.py              # Lesson content endpoints
│   │   │   └── simulate.py             # Simulation endpoints
│   │   └── simulator/
│   │       └── stim_simulator.py       # Qiskit/Stim execution engine
│   ├── content/
│   │   ├── beginner/                   # 5 lesson JSONs
│   │   ├── intermediate/               # 6 lesson JSONs
│   │   ├── advance/                    # 5 lesson JSONs
│   │   └── research/                   # 6 lesson JSONs
│   └── requirements.txt
│
├── frontend/
│   ├── public/                         # Hero SVGs, favicon
│   ├── src/
│   │   ├── components/                 # UI components
│   │   │   ├── research_simulators/    # QML, VQA, Topological, etc.
│   │   │   └── ...
│   │   ├── lib/                        # Theme, lessons, auth, progress
│   │   ├── pages/                      # Home, Lesson, About, NotFound
│   │   ├── index.css                   # Design system
│   │   └── App.jsx                     # Route definitions
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/lessons/{id}` | Returns lesson content by topic ID |
| `POST` | `/api/simulate` | Executes a quantum circuit and returns measurement results |

Full interactive documentation is available at `http://localhost:8000/docs` when the backend is running.

---

## Roadmap

- [ ] Quantum compiler and code editor
- [ ] Cloud-synced user accounts and progress
- [ ] Community-contributed lesson framework
- [ ] Quantum hardware backend integration
- [ ] Certification and assessment system
- [ ] Mobile application

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes
4. Open a Pull Request against `main`

For bug reports and feature requests, please open an issue.

---

<p align="center">
  Built by <strong>Qaulium AI</strong><br/>
  Making quantum computing education accessible, interactive, and engineering-focused.
</p>
