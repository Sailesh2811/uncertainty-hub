# Progress — Uncertainty Hub (Qaulium AI)

> Running log of what the project is **right now** and what we're working on **next**.
> For how things *work* read `claude.md` / `CLAUDE.md`. For launch-gating work read `PRODUCTION_READINESS_LIMITATIONS.md`. For the notebook roadmap read `NOTEBOOK_IMPROVEMENT_PLAN.md`. This file carries dates and state; those three carry rules.

---

## Snapshot

- **Date:** 2026-10-15
- **Branch:** `sr` (main is `main`)
- **Last commit:** `76d18c1` — Fix the four failing frontend tests and keep local payment keys out of pytest
- **DB migrations:** 0001 → 0016 (`0016_coursework_meter` adds a meter for code runs claiming `surface = 'project'` / `'assessment'`)
- **Content:** 31 lessons (5 beginner, 10 intermediate, 5 hardware, 5 advance, 6 research), 7 courses, 18 guided projects, 6 research studios, 3 Three.js hardware labs
- **Live app:** `https://uncertainty.qauliumai.com` (per `PRODUCTION_READINESS_LIMITATIONS.md`; verify before quoting)

---

## Recently shipped

- **2026-10-15** — repo cleanup: deleted `test.md` and `output.json` (scratch files); bumped `CLAUDE.md` migration range to 0016
- **2026-10-??** `76d18c1` — fixed four failing frontend tests; kept local payment keys out of pytest
- **2026-10-??** `7c03b65` — beginner chapter rewrites, neutral-atom lab room built, pricing page hides hardware when the IBM keys are off
- **2026-10-??** `9eeba10` — notebooks error fix
- **2026-10-??** `4aa804e` — projects improvements
- **2026-10-??** `df83c14` — hardware runs merged (PR #56)
- **2026-10-??** `5050437` — deterministic guardrails for Sindhu (the tutor)
- **2026-10-??** `38935e2` — Sindhu mounted on every page, with site map when outside a lesson

(Dates on older commits are approximate — fill in from `git log --date=short` when needed.)

---

## In progress

- *(empty — add in-flight threads here)*

---

## Next up

### Platform (from `PRODUCTION_READINESS_LIMITATIONS.md`, Priority 0)
1. Re-scan the live domain and resolve any medium/high findings; switch CSP from `Report-Only` to enforced without breaking Supabase / Monaco / math / workers
2. Pick and document the one authoritative production deployment (Azure vs. Vercel+Railway); confirm secrets, CORS, redirect URLs
3. Turn on Sentry in production (frontend + backend), add health check + alerts, run a Supabase restore drill, write the rollback checklist
4. Put the Supabase RLS/schema tests in CI against a disposable DB; audit each `service_db()` call site

### Platform (Priority 1)
5. Load-test the executor/API, replace process-local rate limits with shared coordination before adding replicas
6. Add frontend Vitest to CI; reconcile Python version (README says 3.11, `pyproject.toml` says ≥3.13, Docker uses 3.13)
7. Make engine/hardware/tutor availability + limits visible in each surface

### Notebook (from `NOTEBOOK_IMPROVEMENT_PLAN.md`)
8. Phase 6 — "Explain this" AI assist. Gated on: `routes/assist.py` with per-uid rate + concurrency limits, hard daily budget, server-built prompts only (never a free-form client prompt), `db_errors`-style error sentences

---

## Open decisions

- *(empty — list items that are waiting on a call from you)*

---

## Pointers

- `claude.md`, `CLAUDE.md` — engineering contracts (how things work)
- `PRODUCTION_READINESS_LIMITATIONS.md` — launch-gating work list (dated 2026-10-07)
- `NOTEBOOK_IMPROVEMENT_PLAN.md` — notebook roadmap (Phases 0–5 + Sprint 1 shipped; Phase 6 next)
- `README.md`, `PLATFORM_OVERVIEW.md`, `PRODUCT.md` — public overviews
- `backend/README.md`, `frontend/README.md`, `supabase/README.md` — subsystem setup
- `.claude/rules/` — content and sandbox rules loaded only when editing those surfaces
- `PROJECT_REPORT.md`, `CLAUDE_ROADMAP.md`, `claude_buildplan.md`, `circuit_build.md`, `ASSESSMENT_COMPETITION_IMPROVEMENTS.md` — historical, superseded

---

## How to keep this file useful

- **Update it at the end of a working session**, not during. One line per shipped change, one line per in-flight thread.
- **Trim "Recently shipped" aggressively** — six months of history belongs in `git log`, not here. Keep the last ~15 bullets.
- **Move an item out of "Next up" into "Recently shipped" when it ships.** Don't leave both.
- **"Open decisions" is for things only you can decide.** Clear it as decisions land.
- **If a rule changes how the system works**, write it in `claude.md`, not here.
