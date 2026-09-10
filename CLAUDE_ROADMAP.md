# CLAUDE_ROADMAP.md

> **Status: not the shipped design.** This is the v1 spec for a "Roadmaps"
> feature: DAG-modelled concept paths with per-user progress, backed by its own
> tables and a `/api/roadmaps` router. It was prototyped and then dropped; the
> only trace left in the tree is a stale `routes/__pycache__/roadmaps.*.pyc`
> with no `.py` beside it.
>
> What shipped instead is the **concept maps** on `/learn`
> (`frontend/src/lib/conceptMap.js`): one radial map per track, relationships
> drawn as labelled edges, no new tables and no second progress model. Kept as
> a record of the design that was considered. Do not build from it without
> re-deciding the question.

> Build spec for the **Roadmaps** feature in Quantum Codebook.
> Stack: FastAPI (Python) backend + React frontend + Postgres. Real user accounts.
> Status: **v1 spec, first iteration.** Meant to be refined.

---

## 1. What we're building (and what we're explicitly NOT building yet)

A guided learning feature where a user picks a quantum domain (or an *outcome*) and follows a structured path of concept nodes toward a goal. Progress is tracked per-user in the backend.

**v1 scope (build this):**
- Domain roadmaps modeled as a **DAG** (directed acyclic graph) of concept nodes, not a flat list.
- One roadmap fully authored to start: **Quantum Machine Learning (QML)**. Schema supports more.
- Per-user progress, milestones, and "what unlocks next" — computed by **graph traversal, no AI**.
- Outcome-based entry ("I want to apply to QOSF" → mapped to a roadmap).
- At least 2–3 milestones that are **verified through the existing sandbox/compiler**, not self-checked.

**Explicitly deferred (do NOT build in v1):**
- AI / LLM personalization (phase 2).
- Community-contributed roadmaps.
- "Research-oriented" open-ended stages — replaced in v1 with a concrete "reproduce a paper result" milestone.

---

## 2. Core data model

Three big ideas: **nodes** are shared concept units; a **roadmap** is a curated path through nodes; **progress** is per-user node completion. Because nodes are shared, completing "linear algebra" in QML also counts toward Quantum Chemistry.

### 2.1 Tables (Postgres)

```
concept_node
  id              uuid pk
  slug            text unique        -- "linear-algebra-basics"
  title           text
  summary         text
  domain_tags     text[]             -- ["qml","hardware","chemistry"]
  difficulty      int                -- 1..5
  est_minutes     int
  resources       jsonb              -- [{type, title, url}]
  created_at      timestamptz

concept_edge                          -- the DAG: prerequisite relationships
  id              uuid pk
  from_node_id    uuid fk -> concept_node   -- prerequisite
  to_node_id      uuid fk -> concept_node   -- unlocked node
  -- enforce acyclic in app logic + a periodic check; SQL can't enforce DAG natively

roadmap
  id              uuid pk
  slug            text unique        -- "quantum-machine-learning"
  title           text
  domain          text               -- "qml"
  description     text
  ordered_stages  jsonb              -- [{stage_name, node_slugs:[...]}] for display order
  is_published    bool

roadmap_node                          -- which nodes belong to a roadmap + position
  roadmap_id      uuid fk
  node_id         uuid fk
  stage_index     int
  order_in_stage  int
  pk (roadmap_id, node_id)

milestone
  id              uuid pk
  node_id         uuid fk
  type            text               -- "quiz" | "sandbox" | "notebook" | "manual"
  title           text
  spec            jsonb              -- verification spec, see §4
  required        bool               -- must pass to complete the node?

user_node_progress
  user_id         uuid fk
  node_id         uuid fk
  status          text               -- "locked"|"available"|"in_progress"|"completed"
  completed_at    timestamptz
  pk (user_id, node_id)

user_milestone_attempt
  id              uuid pk
  user_id         uuid fk
  milestone_id    uuid fk
  passed          bool
  detail          jsonb              -- score, circuit hash, error, etc.
  created_at      timestamptz

user_outcome                          -- optional: chosen goal
  user_id         uuid fk
  outcome_slug    text               -- "qosf-ready"
  roadmap_id      uuid fk
```

### 2.2 Why a DAG and not a list

A linear list forces a CS grad who knows linear algebra to re-learn it, and duplicates shared foundations across domains. With a DAG:
- A node is `available` when **all its prerequisite edges point to `completed` nodes**.
- "What's next" = nodes that just became `available`.
- Personalization later is *free*: it's already graph traversal.

---

## 3. Backend (FastAPI)

### 3.1 Endpoints

```
GET  /api/roadmaps                          -> list published roadmaps (+ user % if authed)
GET  /api/roadmaps/{slug}                   -> roadmap with stages, nodes, user status per node
GET  /api/roadmaps/{slug}/next              -> nodes currently available/recommended for user
POST /api/nodes/{node_id}/start             -> mark in_progress
GET  /api/nodes/{node_id}                   -> node detail + its milestones + attempts
POST /api/milestones/{id}/verify            -> run verification, record attempt, maybe complete node
GET  /api/outcomes                          -> outcome catalog -> roadmap mapping
POST /api/outcomes/select                   -> set user's chosen outcome/roadmap
```

### 3.2 Status computation (the heart of it)

On `GET /api/roadmaps/{slug}`, for each node compute status:

```python
def compute_status(node, completed_ids, prereqs_by_node):
    if node.id in completed_ids:
        return "completed"
    prereqs = prereqs_by_node.get(node.id, [])
    if all(p in completed_ids for p in prereqs):
        return "available"   # or "in_progress" if a row says so
    return "locked"
```

Keep this **stateless/derived** where possible. Persist only `completed` and `in_progress`; derive `locked`/`available` from the graph so the rules can change without migrating data.

### 3.3 Completing a node

A node is `completed` when all its `required` milestones have a passing attempt. Recompute downstream node availability after each completion (just re-run the traversal for that user).

---

## 4. Verified milestones (the differentiator)

Self-marked checkboxes are worthless. Tie completion to something real. Milestone `type` drives verification in `POST /milestones/{id}/verify`.

**`sandbox`** — user builds a circuit; backend checks the result against expected.
```json
{
  "task": "Build a Bell state |Φ+>",
  "check": "statevector",
  "expected": {"00": 0.5, "11": 0.5},
  "tolerance": 0.01,
  "max_qubits": 2
}
```
Verify by running the submitted circuit through the existing compiler/simulator and comparing output distribution / statevector to `expected` within `tolerance`. This is the moat — competitors can't verify because they don't own the execution environment. You do.

**`quiz`** — short concept check.
```json
{"questions": [{"q":"...","choices":["..."],"answer_index":2}], "pass_pct": 70}
```

**`notebook`** — a research notebook cell must run and assert correctly.
```json
{"required_cell_id":"bell_check","assert":"fidelity > 0.99"}
```

**`manual`** — fallback honor-system step (use sparingly, mark `required:false` where possible).

> Replace the vague "research-oriented stage" with a concrete final milestone:
> `notebook` type — *"Reproduce Figure 2 from [paper]: your variational circuit reaches energy within 1% of reported value."*

---

## 5. Outcome-based entry

Beginners don't want "Quantum Chemistry," they want an outcome. Offer a short outcome picker that maps to a roadmap + optional placement skip.

```
outcomes:
  - slug: qosf-ready        -> roadmap: quantum-algorithms   end: "Apply to QOSF mentorship"
  - slug: pass-uni-course   -> roadmap: qml (foundations-heavy)
  - slug: quantum-startup   -> roadmap: software-dev
  - slug: first-paper       -> roadmap: qml  end: "Reproduce a paper result"
```

This is where your QOSF / Qiskit Advocate / unitaryHACK credibility angle plugs in — roadmaps can *end* by pointing learners at those programs.

---

## 6. Frontend (React)

### 6.1 Views
- **Roadmap catalog** — cards per domain, % complete if logged in.
- **Outcome picker** — "What do you want to achieve?" → maps to a roadmap.
- **Roadmap view** — stages top-to-bottom; nodes as a graph/tree with status colors:
  - `completed` (green/check), `available` (active), `in_progress`, `locked` (dimmed + "needs X").
- **Node detail** — summary, resources, milestone(s) with a verify button; on sandbox milestones, embed/deep-link the existing circuit sandbox.

### 6.2 Components
```
RoadmapCatalog
OutcomePicker
RoadmapGraph          // renders DAG; react-flow or a simple staged column layout for v1
  NodeCard            // status-aware
NodeDetailPanel
  MilestoneRunner     // dispatches by type: QuizRunner | SandboxLink | NotebookCheck
ProgressBar
```

For v1, a staged-column layout (stages = columns/rows, nodes stacked) is far simpler than a full graph renderer. Add `react-flow` later only if the graph genuinely needs free-form layout.

### 6.3 Progress UX
- Show "Next up" prominently — the 1–3 nodes that just unlocked.
- Show % complete and milestones cleared.
- Don't let users mark `locked` nodes complete; show the missing prerequisite instead.

---

## 7. Placement / skip (rule-based, no AI)

Optional short placement quiz at roadmap start. Each question maps to node slugs; passing marks those nodes `completed` so confident learners skip ahead. Deterministic, debuggable, covers ~80% of what people think they need AI for.

---

## 8. Build order (suggested)

1. Schema + migrations (`concept_node`, `concept_edge`, `roadmap`, `roadmap_node`, progress tables).
2. Author the **QML roadmap** content (one excellent roadmap > five mediocre). ~12–18 nodes, 3–4 stages.
3. Status-computation service + the 3 read endpoints.
4. React: catalog + roadmap view (staged columns) + node detail, read-only progress.
5. Milestones: start with `quiz`, then wire `sandbox` verification to the existing compiler.
6. Outcome picker + mapping.
7. Placement skip.
8. (Phase 2, later) AI recommendations layered on the same graph.

---

## 9. Open questions to resolve before/while building

- **Content ownership:** who authors & updates roadmaps? Quantum moves fast; a stale roadmap is worse than none. Start curated-by-you, one domain.
- **Sandbox contract:** what exact API does the existing compiler expose for programmatic circuit submission + result retrieval? The `sandbox` milestone depends on this.
- **DAG integrity:** add a cycle-detection check on edge creation (admin side).
- **Auth:** confirm the existing user/session model so progress tables FK correctly.

---

## 10. What to cut if time is short

- Drop `notebook` milestone type in the very first cut; ship `quiz` + `sandbox` only.
- Drop placement skip; add after core flow works.
- Drop outcome picker; land users directly on the QML roadmap. Add outcomes once one roadmap proves the model.
