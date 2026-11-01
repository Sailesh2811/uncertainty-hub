# CRMsr — customer data and lifecycle design

**Status: design only. Nothing here is implemented, applied or wired in.**
No file outside this folder was created or modified to produce it.

This folder answers one question asked on 2026-10-28: should the Quantum
Codebook add a CRM, and if so, what shape should it take.

---

## The short answer

Do not buy a CRM. The capability you want is real, but it is not the product
category called CRM, and most of the data a CRM would hold you already own in
Postgres in a better form than a CRM could express it.

What is genuinely missing is narrower and cheaper:

1. no outbound email channel of any kind
2. no event log, so only current state is knowable, never a trajectory
3. no consent record, which legally has to exist before (1) is used
4. no lifecycle stage derived from any of it

The proposal is a thin internal layer, built from patterns already in this
repo, called **Signals**.

---

## Decisions taken

| Question | Answer | Consequence |
|---|---|---|
| Which problem first | B2C lifecycle | Build Signals. Institutional sales CRM is a separate, later, bought thing. |
| Who sends campaigns | Engineers, in code | No campaign UI. Campaigns are data in a Python module, version controlled. |
| Scale today | Under 100 accounts | Reshapes the plan: instrument now, systematise later. See `04-plan.md`. |

The scale answer is the one that matters most. At under 100 accounts a
lifecycle segment contains about six people, and six people are better served
by a founder writing six emails by hand than by any system. What is **not**
premature is recording events, because events not recorded now are gone
forever, and consent, because retrofitting it means re-consenting the base.

---

## Reading order

| File | What it covers |
|---|---|
| `01-assessment.md` | What CRM actually means, what the platform already has, build vs buy, and when a real CRM would be right |
| `02-architecture.md` | The Signals layer, its four parts, and the rules that keep it from rotting |
| `03-data-model.md` | Tables, policy posture, and one gap in the existing admin policies |
| `04-plan.md` | Scale-aware phasing, and an explicit list of what not to build yet |
| `05-risks-and-compliance.md` | DPDP Act, GDPR, deliverability, and the risk register |
| `drafts/` | Draft SQL and the event allowlist. Suffixed `.draft.sql` so the migration runner cannot pick them up. |

---

## Ground rules for this folder

- Nothing here is applied. The real migration series ends at
  `supabase/migrations/0019_timed_course_access.sql`.
- Draft SQL is numbered 0020 onward to show intended order only. If other
  migrations land first, renumber before applying.
- No existing file is to be edited to implement any of this without a separate
  decision. Where a design would touch working code (for example
  `handle_new_user()`), the draft says so and offers an additive alternative.
