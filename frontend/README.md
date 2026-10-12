# Frontend

React 19 and Vite single-page app for Quantum Codebook. The current lesson roster is 31 lessons across five tracks; see `src/lib/lessons.js` for the canonical list. The app also contains projects, labs, the circuit sandbox, compiler UI, notebook, learning/account pages, assessments, contests, admin pages, and optional integration UIs.

For full product setup and system limits, see the root [`README.md`](../README.md). For behavioral and architectural contracts, read [`claude.md`](../claude.md).

## Run locally

```powershell
npm ci
Copy-Item .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm run dev
```

Vite runs at `http://localhost:5173`. Its `/api` proxy targets `http://127.0.0.1:8000` by default; start the backend separately. Set `API_TARGET` to use another backend URL. Supabase browser values are public project configuration and must never contain a service-role key.

## Checks

```powershell
npm test
npm run lint
npm run check:roster
npm run check:auth
npm run check:cryostat
npm run check:schema
npm run check:bundle
npm run build
```

`npm run build` generates the sitemap, runs Vite, and checks the eager bundle budget. GitHub Actions currently runs lint and build. Tests are in `src/**/*.test.*`.

## Code map

| Path | Responsibility |
|---|---|
| `src/pages/` | Route-level pages |
| `src/components/chapters/` | Hand-built paginated lesson chapters and figures |
| `src/components/simulators/` | Lesson-specific labs |
| `src/components/projects/`, `src/components/research/` | Project and research labs |
| `src/components/circuit/` | Circuit Sandbox UI |
| `src/components/notebook/`, `src/lib/notebook/` | Notebook editor, local state, sync, sharing, versions, attachments |
| `src/lib/quantum/` | Circuit model, statevector simulator, sampling, code generation, QASM |
| `src/lib/projectWorkspaces/` | Guided project content |
| `src/lib/lessons.js` | Canonical lesson and track roster |
| `src/App.jsx` | Route definitions |

`src/lib/quantum/circuitModel.js` is the canonical circuit model. Keep circuit layout and validation rules there rather than duplicating them in UI components.
