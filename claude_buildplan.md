# Quantum Research Notebook — Phase 1 Build Plan

> **Status: shipped, and the plan is now history.** This is the Phase 1 build
> plan for the Research Notebook, written while the product was still called
> "Uncertainty Hub" and the sandbox was called the "Composer". The notebook
> shipped and has since gone well past this scope: TipTap v3 storing Markdown,
> embedded circuit and code blocks, versions, backlinks, attachments, asset
> storage and share-by-link.
>
> For what exists now see `frontend/src/lib/notebook/` and
> `frontend/src/components/notebook/`. For what is still outstanding see
> [`NOTEBOOK_IMPROVEMENT_PLAN.md`](NOTEBOOK_IMPROVEMENT_PLAN.md), which
> supersedes this file.

A focused, buildable plan for the MVP. This is a standalone tool inside Uncertainty Hub that sits alongside the **Composer** and **Compiler**, with the ability to **import circuits and code exported from those tools**.

The guiding principle for Phase 1: **build only what is unique to a quantum-native notebook, and adopt off-the-shelf libraries for everything that is a commodity.** Note-taking, math rendering, search, and tags are solved problems — do not rebuild them. Your moat is executable circuit blocks, code-block execution, and the experiment log.

---

## 1. Phase 1 Scope (locked)

### In scope

| # | Feature | Build vs. Adopt | Why it's in MVP |
|---|---------|-----------------|-----------------|
| 1 | Rich text editor | **Adopt** (TipTap/BlockNote) | Foundation; never build from scratch |
| 2 | LaTeX / math support | **Adopt** (KaTeX) | Core to quantum notes |
| 3 | Embedded circuit blocks | **Build** | The differentiator |
| 4 | Circuit import from Composer | **Build** (lightweight) | Connects your existing tools |
| 5 | Code blocks | **Adopt + thin layer** | Store experiments with notes |
| 6 | Code import from Compiler | **Build** (lightweight) | Connects your existing tools |
| 7 | Experiment log template | **Build** (template only) | Research workflow, low effort |
| 8 | Search | **Adopt** (client-side index) | Cheap with right library |
| 9 | Tags & collections | **Build** (simple) | Low effort, high organization value |
| 10 | Notebook templates | **Build** (just seed content) | Trivial once editor exists |

### Explicitly deferred to Phase 2+

Research paper annotation, formula library, project notebooks, learning timeline, concept linking, reference manager, full circuit export *from the notebook*, multi-format export (PNG/SVG/QASM round-trip), and all AI features. None of these change the core Phase 1 hypothesis.

### The Phase 1 hypothesis to validate

> "Learners will keep notes inside our platform — instead of Notion — because they can embed live circuits and runnable code that connect to the tools they already use here."

Everything in scope serves that sentence. If a feature doesn't, it waits.

---

## 2. Architecture Decisions

### 2.1 Editor framework

Use a **block-based, extensible editor**. Recommended: **TipTap** (ProseMirror under the hood) or **BlockNote** (higher-level, faster to start, built on TipTap).

- TipTap → more control, slightly more setup. Best if you want custom block behavior.
- BlockNote → Notion-like out of the box, fastest path to a polished MVP.

**Recommendation:** Start with **TipTap**. You need custom node types (circuit block, code block with execution) and TipTap's custom-node API is the cleanest way to embed React components as first-class editor blocks.

### 2.2 The interop contract (most important decision)

The notebook talks to the Composer and Compiler through **one shared format each**, not through tight coupling.

- **Circuit interchange format:** a single JSON schema (call it `qcircuit.json`) that the Composer exports and the notebook imports. Define this once; both tools agree on it.
- **Code interchange:** plain text + a small metadata header (`{ framework: "qiskit" | "cirq" | "pennylane", version }`).

This keeps the three tools loosely coupled. The notebook never needs to understand the Composer's internals — only the exported JSON.

### 2.3 Circuit block rendering

The embedded circuit block should **reuse the Composer's rendering component** if it's already a React component. Two options:

1. **Shared component (preferred):** extract the Composer's circuit-canvas into a shared package both apps import. One source of truth.
2. **Read-only SVG render in v1:** if extraction is hard, the notebook block first renders a static view of the imported circuit, with an "Open in Composer" link. Live editing inside the note comes in a fast-follow.

**Recommendation:** Ship **read-only render + "Open in Composer"** in the first MVP cut, then upgrade to embedded live editing. This de-risks the timeline massively while still proving the thesis.

### 2.4 Code execution

Route code blocks to your **existing Compiler backend**. The notebook does not run a new execution engine — it sends `{ code, framework }` to the same endpoint the Compiler uses and renders the result. If the Compiler exposes an API, this is a thin client.

### 2.5 Persistence

- Notes stored as the editor's JSON document (TipTap outputs JSON).
- Embedded circuits stored **inline as `qcircuit.json`** within the note document, so a note is self-contained.
- One `notebook` table/collection: `{ id, userId, title, content(JSON), tags[], createdAt, updatedAt }`.

---

## 3. Data Models

```
Note {
  id: string
  userId: string
  title: string
  content: JSON        // TipTap document; embedded circuit + code blocks live here
  tags: string[]
  templateType?: string
  createdAt, updatedAt
}

CircuitBlock (inline node in content) {
  type: "circuit"
  format: "qcircuit.json@1"
  data: { qubits, gates[], measurements[] }
  source: "composer-import" | "manual"
}

CodeBlock (inline node in content) {
  type: "code"
  framework: "qiskit" | "cirq" | "pennylane" | "python"
  code: string
  lastResult?: { output, status, runAt }
}
```

Keep the `qcircuit.json` schema versioned (`@1`) from day one so future Composer changes don't break old notes.

---

## 4. Build Sequence (milestones)

### Milestone 0 — Foundations (setup)
- Scaffold the notebook route inside Uncertainty Hub.
- Install TipTap, KaTeX, code-highlight library.
- Define and document the `qcircuit.json` schema (coordinate with whoever owns the Composer).
- Stub the persistence layer (create / read / update / list notes).

**Exit:** you can create a blank note, type text, and it saves.

### Milestone 1 — Core editor
- Rich text: headings, lists, checklists, quotes, tables, links, images.
- LaTeX: inline `$...$` and block `$$...$$` via KaTeX.
- Auto-save.

**Exit:** a usable notes app with math. (This is "Notion-lite" and should feel solid.)

### Milestone 2 — Code blocks
- Custom code-block node with syntax highlighting + language selector.
- Copy button.
- "Import from Compiler" — accept exported code + metadata header, drop it into a block.
- "Run" button → calls Compiler backend → renders output inline.

**Exit:** a learner can paste/import Qiskit code and run it from inside a note.

### Milestone 3 — Circuit blocks (the differentiator)
- Custom circuit-block node.
- "Import from Composer" → reads `qcircuit.json` → renders the circuit (read-only SVG in v1).
- "Open in Composer" deep link.
- *(Fast-follow)* swap read-only render for embedded live editing via shared component.

**Exit:** a learner can import a circuit they built in the Composer and see it live in their note.

### Milestone 4 — Organization
- Tags + filter-by-tag.
- Client-side search across note titles and text content.
- Notebook list / dashboard view.

**Exit:** users can find and organize notes.

### Milestone 5 — Templates & experiment log
- Template picker on note creation.
- Seed templates: Study Notes, Experiment Log, Algorithm Analysis, Quantum Lab Report.
- Experiment Log template wires together: objective → embedded circuit block → code block → results/observations fields.

**Exit:** a learner can start a structured experiment in two clicks.

---

## 5. Suggested Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Editor | TipTap (React) | Custom nodes for circuit + code |
| Math | KaTeX | Faster than MathJax; sufficient for quantum notation |
| Code highlight | Shiki or CodeMirror 6 | CodeMirror if you want in-block editing |
| Circuit render | Shared Composer component, or SVG fallback | Decide in Milestone 0 |
| Search | FlexSearch or MiniSearch | Client-side, zero backend cost for MVP |
| Storage | Whatever Hub already uses | Notes are just JSON documents |
| Code execution | Existing Compiler API | Do **not** build a new engine |

---

## 6. Key Risks & Mitigations

1. **Scope creep back toward all 15 features.** Mitigation: the hypothesis in §1 is the gate. If a feature doesn't serve it, it's Phase 2.
2. **Tight coupling to the Composer.** Mitigation: the `qcircuit.json` contract. The notebook only ever sees JSON.
3. **Live circuit editing inside a note is hard.** Mitigation: ship read-only render first; live editing is a fast-follow, not a blocker.
4. **Code execution security/sandboxing.** You already solved this in the Compiler — reuse it, don't reinvent. Confirm the Compiler API can be called from the notebook context.
5. **Editor JSON lock-in.** Mitigation: TipTap JSON is portable and well-documented; export-to-markdown is trivial later.

---

## 7. Definition of Done for Phase 1

A learner can:
- Open the notebook and write formatted notes with rendered LaTeX.
- Import a circuit they built in the Composer and see it rendered inline.
- Import code from the Compiler, edit it, and run it inside the note.
- Use the Experiment Log template to document a full experiment in one place.
- Tag and search their notes.

If those five things work, the "single quantum-native environment" thesis is validated and you've earned the right to build Phase 2.

---

## 8. First Things To Do (this week)

1. Decide: **TipTap** confirmed? (Recommended yes.)
2. Write the **`qcircuit.json` schema** and get the Composer owner to agree to export it.
3. Confirm the **Compiler exposes a callable API** for `{ code, framework } → result`.
4. Scaffold the route + persistence (Milestone 0).
5. Build the core editor (Milestone 1) — this alone is demoable and motivating.

The two decisions in steps 2 and 3 are the real unlocks. Everything else is execution.
