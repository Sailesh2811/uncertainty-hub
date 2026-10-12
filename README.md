# Quantum Codebook

Quantum Codebook is an interactive quantum computing learning platform built by Qaulium AI. It pairs lessons with browser-based labs, a circuit sandbox, a Python quantum-code compiler, research projects, and learning progress tools.

> **Project status:** feature-rich MVP / early beta. The repository contains a broad working feature set and CI checks, but this README does not claim production availability, user adoption, or educational outcomes. External integrations require deployment credentials and configuration.

## Current product

The curriculum roster in [`frontend/src/lib/lessons.js`](frontend/src/lib/lessons.js) contains **31 lessons across five tracks**:

| Track | Lessons | Topics |
|---|---:|---|
| Beginner | 5 | Qubits, gates, superposition, measurement, entanglement |
| Intermediate | 10 | Multi-qubit systems, protocols, algorithms, VQE, noise, error correction |
| Hardware | 5 | Qubit platforms, superconducting devices, ions and atoms, spin qubits, cryogenics and control |
| Advanced | 5 | Shor, Hamiltonian simulation, QAOA, quantum walks, surface codes |
| Research | 6 | Variational algorithms, QML, topological computing, chemistry, fault tolerance, networking |

Some lessons use hand-built, paginated chapters; others use JSON lesson content rendered by the frontend. Research lessons use open questions and reading completion rather than the standard quiz completion rule.

Other areas in the repository include **24 guided project/research workspaces**, **Circuit Sandbox**, **Research Notebook**, **Compiler**, dashboard and progress, assessment and contests, review, certificates, tutor, administrator pages, and optional IBM Quantum hardware jobs. Availability of IBM runs and AI tutor responses depends on provider credentials and deployment settings. Verify the deployment before advertising any external integration as active.

## Simulation and execution limits

- The browser circuit sandbox is designed for small statevector circuits and allows up to 12 qubits. Statevector memory grows exponentially with qubit count.
- The backend simulation service uses Stim for supported Clifford circuits and Qiskit for supported general statevector circuits. These are simulators, not quantum hardware.
- The Compiler runs user Python in a managed worker pool with execution and resource limits. It is a bounded educational environment, not a general-purpose hosted Python service.
- IBM hardware jobs are optional and constrained by configuration, device availability, and service quota. The hardware service currently limits circuits to 5 qubits, depth 40, and 1,024 shots; the site-wide monthly cap is configurable.
- In-process rate limits apply per backend process. The Docker image starts one Uvicorn worker; multi-replica deployments need shared rate limiting and capacity review.

## Architecture

- **Frontend:** React 19, Vite 8, React Router, MDX/KaTeX, TipTap, Monaco, and a browser-side quantum simulator in `frontend/`.
- **Backend:** FastAPI in `backend/`, including lesson and project APIs, simulations, execution workers, auth, assessment, review, tutor, contest, admin, and hardware routes.
- **Persistence and identity:** Supabase Auth and Postgres with migrations and row-level security in `supabase/`. Notebook synchronization also uses Supabase directly from the browser under RLS.
- **Deployment files:** GitHub Actions include Azure Static Web Apps frontend deployment and Azure Container Apps backend deployment workflows. `frontend/vercel.json` separately proxies `/api` to a Railway URL. Treat these as distinct environment configurations and confirm which is authoritative for a given release.

## Local development

### Requirements

- Node.js 24 (CI version; recent Node versions compatible with Vite 8 may work locally)
- Python 3.11 for backend CI, plus the packages in `backend/requirements.txt`
- A Supabase project for authenticated and persistent features

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Fill SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_KEY in .env
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`; interactive API docs are at `http://localhost:8000/docs`.

### Frontend

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173` and proxies `/api/*` to the local backend. Some features require Supabase frontend environment values; see `frontend/.env.example` and the deployment workflow configuration.

### Database

Migrations are managed by `supabase/migrate.mjs`:

```powershell
npm run db:status
npm run db:migrate
```

See [`supabase/README.md`](supabase/README.md) before changing a database. Do not use reset commands against a database with data you need.

## Checks

CI runs frontend lint and production build, plus backend import and pytest checks. Useful local commands:

```powershell
cd frontend
npm run lint
npm test
npm run check:roster
npm run check:auth
npm run check:schema
npm run build
```

```powershell
cd backend
python -m pytest -q
```

The build also checks the eager frontend bundle budget. Database integration checks live in `supabase/tests/` and require the documented local database test setup.

## Documentation

- [`PLATFORM_OVERVIEW.md`](PLATFORM_OVERVIEW.md): concise product overview and current boundaries.
- [`PRODUCT.md`](PRODUCT.md): product direction and principles; distinguish the intended experience from confirmed outcomes.
- [`backend/README.md`](backend/README.md): API, authentication, executor, and operations details.
- [`frontend/README.md`](frontend/README.md): frontend setup and code map.
- [`supabase/README.md`](supabase/README.md): migration workflow and database safety notes.
- [`claude.md`](claude.md): detailed engineering contracts for contributors.
- [`PROJECT_REPORT.md`](PROJECT_REPORT.md): historical architecture snapshot, explicitly superseded by this README.

## Known operational limitations

- This repository cannot prove which cloud deployment is currently serving users or whether production configuration matches these files.
- Auth, persistence, tutor, and hardware features need correctly configured external services and secrets.
- Rate limits and worker capacity are process-local. Plan shared coordination before scaling horizontally.
- Python resource limits use POSIX facilities; Windows development does not provide the same worker isolation as the Linux container.
- No user counts, retention measurements, learning outcomes, or service-level objectives are recorded here.

For code changes, read [`claude.md`](claude.md) first. Keep the roster, lesson content, backend behavior, and database schema in sync.
