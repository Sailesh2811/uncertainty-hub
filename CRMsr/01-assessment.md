# 01 — Assessment: is a CRM useful here?

## 1. "CRM" is three different products

The word covers three categories that solve different problems with different
software. Picking the wrong one is the main way this becomes an expensive line
item nobody opens.

| Category | What it is | Built for | Examples |
|---|---|---|---|
| **CRM proper** | System of record for people you *sell to*: contacts, companies, deals, pipeline stages, logged conversations | A sales team working named leads | Salesforce, HubSpot, Zoho, Pipedrive |
| **CDP / product analytics** | Unify behaviour into profiles and segments, measure funnels and retention | Growth and product | Segment, RudderStack, PostHog, Mixpanel |
| **Lifecycle messaging** | React to what a user does: triggered email, in-product nudges | Self-serve consumer products | Customer.io, Braze, Loops |

The request was "knowing user data and customizing according to it." That is
category three, with some of category two. It is not category one.

A CRM proper exists because a human sales rep needs somewhere to write down
what a prospect said on a call. There are no reps here, no calls, and no deals.

---

## 2. What the platform already has

This is the part that decides the verdict. The data is already rich.

**State, keyed by `auth.uid()` on every table:**
`profiles`, `lesson_progress`, `quiz_scores`, `project_progress`,
`review_items`, `review_days`, `login_days`, `user_achievements`, `bookmarks`,
`assessment_attempts`, `challenge_attempts`, `contest_sessions`,
`notebook_notes`, `saved_code`, `saved_circuits`

**Commercial:**
`subscriptions` (Razorpay), `credit_orders`, `credit_ledger`,
`content_unlocks`, `tool_usage`, `hardware_jobs`, `content_prices`

**Already derived, no new work needed:**
`user_stats` (streaks, XP, lessons completed/passed/explored, projects,
quizzes, notes, achievements, active days), `admin_user_overview`,
`admin_platform_stats`, `admin_lesson_stats`, `admin_project_stats`,
`credit_balance`, `contest_leaderboard`

**Personalization already shipped in-product:**
Q-Path (`lib/qpath.js`), `useResume`, the Daily Five, the tutor's
`site_context()`, the dashboard calendar, the entitlements layer

**Operational surface already shipped:**
A six-screen admin portal that reads as the calling admin, widened by explicit
admin SELECT policies in `0008_admin.sql`.

### Why this is the argument against buying

A HubSpot contact property named `lessons_completed` would be a lossy, stale,
hourly-synced mirror of a column that `user_stats` already computes and that
the admin portal already reads in a single request. You would pay to make your
own data worse, and then pay again to keep the copy in step.

---

## 3. What is actually missing

Four gaps, each verified against the repo rather than assumed.

### Gap 1: there is no outbound channel. At all.

`backend/requirements.txt` contains no SMTP library, no SendGrid, no Resend, no
Postmark, no Mailgun. A repo-wide search for send-mail code returns nothing.

The only email any user has ever received is Supabase Auth's own confirmation
and password-reset templates, which are configured in the Supabase dashboard,
not in this codebase.

Consequences today:
- A Razorpay subscription payment fails and nobody tells the customer. They
  churn silently. `subscriptions` tracks `halted` but nothing acts on it.
- A learner signs up, never returns, and is never nudged.
- Someone earns a course certificate and only finds out if they happen to open
  the page.

**This is the single largest gap on the platform, and it is not a CRM problem.
It is roughly a week of work.**

### Gap 2: there is no event log

Every table stores current *state*. `lesson_progress` records that a lesson is
done. Nothing anywhere records that someone opened `/pricing` three times and
did not buy, or hit the paywall twice, or stalled at lesson three eleven days
ago.

Timestamps exist (`completed_at`, `login_days.day`, `credit_ledger.created_at`)
but they are destinations, not a trajectory. You cannot define a behavioural
segment from destinations alone, and you cannot tell whether any change you
make worked.

### Gap 3: there is no consent record

A search of all nineteen migrations for
`consent|opt_in|unsubscribe|marketing|newsletter|notification` returns **zero
hits**.

Under India's DPDP Act 2023 and under GDPR for any EU learner, marketing
contact needs recorded, informed, withdrawable consent, obtained before the
first message. This must be built *before* Gap 1 is used, not after. See
`05-risks-and-compliance.md`.

### Gap 4: there is no lifecycle stage

No notion of new, activated, engaged, at risk, lapsed, or paying exists in the
schema or the code. `profiles.role` is `learner` or `admin` and nothing more.

---

## 4. Verdict

**Yes to the capability. No to the category. Build, do not buy.**

Reasons to not buy a CRM at this stage:

1. **The expensive part is the pipeline, and it would run the wrong way.**
   You would be exporting data out of a database that models it well, into one
   that models it badly, and maintaining the sync forever.
2. **Cost against stage.** HubSpot Marketing Hub Professional is roughly
   USD 800 to 900 per month plus onboarding. Zoho CRM is far cheaper but still
   solves a sales-pipeline problem that does not exist here. The paywall went
   live this month and Razorpay keys are not yet exercised on a dev machine.
3. **Privacy surface.** Shipping learner identity plus behaviour to a US SaaS
   adds a processor relationship, a cross-border transfer question under DPDP,
   and a second place where a breach can happen, in exchange for capability
   your own Postgres already has.

### The one thing worth buying

**Email sending.** Deliverability is genuinely hard and genuinely a
commodity. Do not run your own SMTP. A transactional provider (Resend,
Postmark, or Amazon SES) handles IP reputation, DKIM signing, bounce handling
and suppression lists. At current scale this costs nothing: Resend's free tier
is 3,000 emails per month, which is far more than 100 accounts can consume.

That is buying the hard part and building the part that is specific to you,
which is the right division.

### The other thing worth buying, but only if the team shape changes

If a non-engineer ever needs to compose and send campaigns without a deploy, an
admin campaign UI is the wrong thing to build and a purpose-built tool
(Loops.so, around USD 49/month) beats it. The answer given was "engineers, in
code", so this is out of scope, recorded here in case that changes.

---

## 5. When a real CRM *would* be right

The day Qaulium starts selling to institutions: colleges, universities, or
corporate training programmes, most likely in India.

That is a genuine pipeline. Named accounts, multi-month cycles, procurement,
purchase orders, invoices, a human following up. A CRM is exactly the right
tool and building one would be absurd.

When that day comes:

- Buy Zoho CRM (strong India presence, GST-aware invoicing, inexpensive) or
  Pipedrive (simpler, better UX, weaker India billing).
- Give it to the people doing sales.
- **Do not connect it to the learner database.** An institutional buyer is a
  different entity from a learner account. Joining them creates a privacy
  problem and a data model that serves neither.

That is a sales tool, not a web feature, and it shares no code with anything in
this folder.
