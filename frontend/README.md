# Quantum Codebook — Frontend

React 19 + Vite 8 single-page app. All four tracks are live (26 lessons), along
with the guided projects, the research studios and the three workbench tools.

Setup, architecture, the API reference and the project structure are in the
root [`README.md`](../README.md). The engineering contracts you need before
changing anything are in [`CLAUDE.md`](../CLAUDE.md).

## Running

```bash
npm install
npm run dev          # http://localhost:5173
```

`/api/*` is proxied to `localhost:8000` in development, so the backend needs to
be running for lesson content, code execution and anything that persists.

## Checks

```bash
npm test             # Vitest, ~825 tests
npm run lint
npm run check:roster # lesson roster <-> backend/content
npm run check:auth   # auth policy guard
npm run check:cryostat
npm run build
```

Tests are colocated as `src/**/*.test.js`. They run in the Node environment by
default; a suite that needs the DOM opts in with a `@vitest-environment jsdom`
docblock, which costs real startup time, so prefer pure-logic tests.

The suite is expected to be green before any commit.

## Where things go

| Folder | What belongs there |
|---|---|
| `src/pages/` | One file per route |
| `src/components/chapters/` | Long-form chapter format, its primitives and its figures |
| `src/components/simulators/` | Per-lesson labs, dispatched from `SimulationSection.jsx` |
| `src/components/projects/` | Project labs, wired via `labRegistry.js` |
| `src/components/research/` | Research studios, wired via `lib/researchWorkspaces.js` |
| `src/components/circuit/` | Circuit Sandbox panels |
| `src/components/notebook/` | Notebook editor, TipTap nodes and node views |
| `src/components/ui/` | Shared primitives (Button, Panel, Tabs, …) |
| `src/lib/quantum/` | Statevector engine, circuit model, codegen, QASM, algorithms |
| `src/lib/notebook/` | Notebook store, sync, sharing, versions, attachments |
| `src/lib/projectWorkspaces/` | One brief per project, dynamically imported |
| `src/lib/research/` | Numerics behind the research studios |
| `src/index.css` | The design system (dual theme: Quantum Clear / Quantum Deep) |

Do not invent a parallel home for any of these — in particular there is no
`topic_simulators/` or `research_simulators/`; `components/simulators/` is the
single home for lesson labs.

`src/lib/quantum/circuitModel.js` is the canonical circuit model. Layout,
collision and auto-arrange belong there, never in a component.
