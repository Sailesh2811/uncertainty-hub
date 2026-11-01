# Draft event allowlist

The list that would live in `backend/app/services/events.py`. The route refuses
anything not on it.

**The rule for adding one: name the question it answers.** An event that does
not answer a question nobody can currently answer is a row you pay to store
forever. This list is deliberately short; it is easier to add the fifteenth
event later than to remove the fiftieth.

---

## Client-emitted (allowlisted, uid from the token, never from the body)

| Event | Props | The question it answers |
|---|---|---|
| `viewed_pricing` | `from` | How many people reach pricing, and from where. The single most important conversion signal, and today it is completely invisible. |
| `hit_paywall` | `kind`, `item` | Which gate actually bites. The paywall shipped this month and nobody knows whether it is lessons, labs or note slots that people run into. |
| `opened_lesson` | `lesson_id` | Opened but not completed. This distinction matters here: completion used to be triggered by opening, and the fix means opening is now invisible. This makes "started and abandoned lesson three" answerable. |
| `opened_tool` | `tool` | Whether the Compiler, Notebook and Sandbox are used at all, or whether they are a feature nobody finds. |
| `started_lab` | `lab` | The 3D labs are the most expensive thing on the platform to build and maintain. Nothing currently records a visit, which is also why Q-Path treats a lab as optional. |
| `started_review` | | Daily Five engagement, which the whole retention model rests on. |
| `viewed_certificate` | `course` | Whether the certificate is a motivator people check on, or a thing they see once. |

## Server-recorded (written by the route that already owns the action)

| Event | Props | The question it answers |
|---|---|---|
| `signed_up` | `source` | Cohort start date, and where accounts come from. |
| `subscription_started` | `plan` | Conversion, with the plan. |
| `subscription_halted` | `plan` | **The dunning trigger.** Razorpay payments are failing. This is the single highest-value event in the list. |
| `subscription_cancelled` | `plan`, `at_cycle_end` | Churn, and whether it was immediate or at cycle end. |
| `credits_purchased` | `pack`, `amount` | The other revenue line. |
| `certificate_earned` | `course` | The strongest moment to ask for a referral or a testimonial. |
| `contest_entered` | `slug` | Whether contests drive anything beyond the day they run. |

---

## Deliberately not events

- **`lesson_completed`** — `lesson_progress.completed_at` already records it,
  authoritatively, and that table is the thing certificates read. Duplicating
  it into the event log creates two sources for one fact, which is exactly
  what the schema's own rules refuse elsewhere (the dashboard calendar
  deliberately does not copy completions into the activity table, for this
  reason). Join to `lesson_progress` instead.
- **`page_view`** — a generic catch-all is how the vocabulary becomes a junk
  drawer and how the row count becomes a bill. Every page worth knowing about
  has a named event above.
- **`clicked_button`** and friends — these answer no question. If one later
  does, it earns a name.

---

## Props discipline

- Small, bounded (the draft migration caps `props` at 2 KB).
- **Never personal data.** No email, no name, no free text a user typed. The
  uid is already the key, and anything else is a copy that has to be found and
  deleted when someone exercises an erasure right.
- Anything worth an index deserves a column, not a JSON key.

---

## The children question gates this list

If any part of the audience is under 18, behavioural event collection against
those accounts is restricted under the DPDP Act, which limits tracking and
behavioural monitoring of children. That is an open question in `04-plan.md`
and it should be answered **before** this list is implemented, not after,
because the remedy afterwards is deleting rows you should not have collected.
