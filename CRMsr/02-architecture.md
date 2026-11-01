# 02 — Architecture: the Signals layer

A thin internal layer, four parts, in strict dependency order. Every part
follows a pattern this repo already uses, so there is nothing novel to learn
and nothing novel to get wrong.

```
  browser ------> POST /api/events        (allowlisted names)
                         |
  server routes -------->|   service_db()
  (purchase, completion, |
   paywall hit)          v
                    user_events                 append only

        user_stats ----+
        subscriptions -+---> lifecycle_stage    a view, security_invoker
        login_days ----+            |
                                    |
               +--------------------+--------------------+
               v                                         v
      admin segments screen                    campaign runner (cron)
      (reads as the admin)                               |
                                                         v
                                              user_preferences   consent gate
                                                         |
                                                         v
                                                    email_log    idempotency
                                                         |
                                                         v
                                                   email provider
```

---

## Part 1 — Consent (`user_preferences`)

One row per account. Two booleans, because the two kinds of mail have
different legal bases:

- `product_email` defaults **true**. Service messages about something the user
  is already in a relationship over: a failed payment, a certificate earned, a
  contest they entered closing. Contractual or legitimate interest, not
  marketing. A toggle is still offered.
- `marketing_email` defaults **false**. Anything promotional. Opt-in only,
  which is what DPDP and GDPR require, and the default is the whole point.

Plus `consent_at`, `consent_source` (so you can prove *where* consent was
given) and an `unsubscribe_token` so the unsubscribe link works without a
session.

**Design note: absence means defaults.** There is deliberately no trigger on
`auth.users` and no change to `handle_new_user()`. A missing row is read as
`product_email = true, marketing_email = false` by the `mailable_users` view.
This keeps the whole feature strictly additive, which matters because
`handle_new_user()` is working code that already carries the admin bootstrap
and the three-way name fallback.

## Part 2 — Events (`user_events`)

Append-only. `(user_id, name, props jsonb, occurred_at)`.

**Service-role write only. No insert policy for any role.** This is the rule
established in `0018_server_owned_progress.sql` and applied to every table that
feeds a decision. The route writes with the uid taken from the verified token.

Client emits go through `POST /api/events` against a **name allowlist** in
`services/events.py`. Two reasons:

1. An unbounded `name` column becomes a junk drawer within a month.
2. A forged event must never grant value. Because the only thing events drive
   is *whether to send an email*, the worst case of a forged event is one wrong
   email to the forger themselves. That blast radius is acceptable, and it is
   acceptable **only** because events grant nothing. The moment an event would
   unlock content or pay credits, it must move to a server-side write, the way
   `lesson_progress` did in 0018.

Events that already have a trustworthy server-side origin (purchase, lesson
completion, hardware run) are recorded by the routes that already own those
writes, not by the browser.

## Part 3 — Segments as SQL views, not a rules engine

`lifecycle_stage` is a view over `user_stats`, `login_days`, `user_events` and
`subscriptions`, with `security_invoker = on` like every other view in this
schema.

**Do not build a visual segment builder.** This is the main overengineering
risk in the whole proposal. A view is readable in a diff, testable by
`supabase/tests/run.sh`, and reviewable by a person. A rules engine is a second
query language that you now have to maintain, debug and secure.

It also matches the repo's own stated position: derived numbers are derived,
and the sanctioned escape hatch when a view gets slow is a materialized view on
a schedule, not a hand-maintained counter.

## Part 4 — Outbound (`services/notify.py`, `email_log`, `campaigns.py`)

- One provider behind one adapter, so swapping it is one file.
- `email_log` with `unique (user_id, campaign, ref)`. Exactly the shape
  `credit_ledger` uses with `unique (user_id, reason, ref_id)`, for exactly the
  same reason: a retried job must not double-send.
- Campaigns are **data in a Python module**, not rows in a table and not a UI.
  That was the decision taken, and it keeps every message in code review.

### The scheduler question

This codebase states that it has no scheduler, on purpose: a contest window
closes by being in the past, and abandoned attempts are graded on the next
read. Triggered email genuinely needs something periodic, so this is a real new
operational dependency and should be chosen deliberately rather than smuggled
in.

Recommended: **a GitHub Actions cron hitting an admin-only endpoint.** It is
visible in the repo, version controlled, needs no new infrastructure, and fails
loudly where someone will see it. `pg_cron` is the alternative and keeps it in
the database, at the cost of logic living where nobody reviews it.

---

## The rules that keep this from rotting

### Rule 1 — Signals decides *whether* to speak, never *what* the next step is

`lib/qpath.js` deliberately holds no copy of its own: every label, blurb, href
and count derives from `courses.js`, `lessons.js`, `learningPath.js` and the
rest. A personalization layer that recomputed "what should this learner do
next" in Python would be precisely the duplicate that design exists to prevent.
It will drift, and the drift surfaces as an email that contradicts the page.

So:

- The campaign decides *that* a nudge is due.
- The next step is derived from `services/lesson_index.py`, which
  `npm run check:roster` already holds equal to the frontend roster.
- Or, cheapest and incapable of drifting: the email links to `/path` and says
  nothing about which lesson. Prefer this until there is a reason not to.

### Rule 2 — Events grant nothing

Covered above. If this is ever violated, the allowlist stops being a tidiness
measure and becomes a security boundary, and the design needs rethinking.

### Rule 3 — The admin screen reads as the calling admin

`routes/admin_crm.py` talks to PostgREST with the admin's own token, widened by
an explicit admin SELECT policy, never through `service_db()`. A handler that
forgets a filter then returns too much of what an admin may already see, rather
than opening a hole. This is the existing admin design and a new screen is not
a reason to break it.

Note this requires writing a policy, and one is genuinely missing today: see
the gap in `03-data-model.md`.

### Rule 4 — Suspension reaches the send path

Since 0018 a suspended account is blocked five ways. The send job must honour
`profiles.suspended_at` as well. A suspended user receiving a cheerful nudge is
the kind of bug that gets screenshotted.

---

## Where the code would live

```
supabase/migrations/
  0020_consent.sql              user_preferences + mailable_users view
  0021_events.sql               user_events, service-role write, indexes
  0022_lifecycle.sql            lifecycle view + admin SELECT policies
  0023_email_log.sql            idempotency + suppression

backend/app/
  routes/
    events.py                   POST /api/events          (allowlisted)
    preferences.py              GET/PATCH own preferences
    notify.py                   GET /unsubscribe/{token}  (public, token-keyed)
    admin_crm.py                segments screen, as the CALLING admin
  services/
    events.py                   record() and the allowlist, the only writer
    lifecycle.py                stage rules as pure functions over a stats row
    notify.py                   provider adapter + email_log idempotency
    campaigns.py                the triggered messages, as data
  content/emails/               templates, matching the content/ convention

frontend/src/
  lib/
    events.js                   tiny fire-and-forget emit(), zero new deps
    preferences.js
  pages/
    admin/AdminSegments.jsx     a seventh admin screen
    Unsubscribe.jsx             public, noindex
  components/settings/
    EmailPreferences.jsx
```

Placement follows existing convention: routes thin, services hold the rules,
`lib/` holds browser-side logic, admin pages sit outside the app `Layout`.
Nothing here needs a new folder concept.

### Bundle budget

`lib/events.js` must be tiny, dependency-free, fire-and-forget, batched on idle
and never blocking navigation. `check:bundle` fails the build over 160 kB of
gzipped JS for the eager set, and the current figure is 134 kB.

**Any third-party analytics SDK is disqualified on arrival**: PostHog's browser
bundle alone is around 50 kB gzipped and would break the build outright. That
is a good constraint, and one more argument for first-party events.

### SEO and headers

`lib/seo.js` is the one table for route metadata, and `seo.test.js` holds the
roster to it. Two new routes means two new entries, both `noindex`:
`/unsubscribe/:token` and `/admin/segments`.

If the email provider is ever given a tracking pixel or a click-wrapping
domain, it must be added to `public/staticwebapp.config.json` in the same
change, or the CSP silently breaks it in production with no report endpoint to
notice. The recommendation in `05-risks-and-compliance.md` is to use no pixel
at all, which avoids this entirely.
