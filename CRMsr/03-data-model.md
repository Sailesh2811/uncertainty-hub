# 03 — Data model

Four new tables and two views. Draft SQL is in `drafts/`, suffixed
`.draft.sql` so `supabase/migrate.mjs` cannot pick it up.

Policy posture follows the rule already established in this schema: a table
whose contents decide something is **service-role write only, with no insert
policy for any role**, and the route writes it with the uid taken from the
verified token.

---

## `user_preferences` (0020)

| Column | Type | Note |
|---|---|---|
| `user_id` | uuid pk | references `auth.users(id) on delete cascade` |
| `product_email` | boolean not null default **true** | service mail: payment failed, certificate earned |
| `marketing_email` | boolean not null default **false** | promotional. Opt-in only. |
| `consent_at` | timestamptz | when marketing consent was given |
| `consent_source` | text | where it was given: `signup`, `settings`, `pricing` |
| `unsubscribe_token` | uuid not null unique default `gen_random_uuid()` | one-click unsubscribe without a session |
| `created_at` / `updated_at` | timestamptz | `touch_updated_at()` trigger, as everywhere else |

**Policies:** owner reads, owner updates. Same split as `profiles`, for the
same reason: a future feature might widen read without widening write.

**No row is created at signup.** There is no trigger on `auth.users` and
`handle_new_user()` is untouched. Absence is read as the defaults by
`mailable_users` below. This keeps the feature strictly additive.

**Why `product_email` defaults true and `marketing_email` defaults false:**
they have different legal bases. Telling a paying customer their card failed is
servicing a contract. Telling them about a new course is marketing and needs
consent. Collapsing the two into one toggle means either spamming people or
failing to tell a customer their subscription died.

## `mailable_users` (0020, a view)

The single source of "may we email this person, and about what".

Left joins `profiles` to `user_preferences` and coalesces the missing row to
defaults. Also carries the three hard gates so no caller can forget them:

- `profiles.suspended_at is null`
- `email is not null` (phone-only identities exist; see the ownership rule)
- not present in `email_suppression`

`security_invoker = on`, so a user reading it sees only themselves.

---

## `user_events` (0021)

| Column | Type | Note |
|---|---|---|
| `id` | bigint generated always as identity pk | |
| `user_id` | uuid not null | references `auth.users(id) on delete cascade` |
| `name` | text not null | shape-checked: lowercase slug with underscores, max 48 |
| `props` | jsonb not null default `'{}'` | bounded in size by a check |
| `occurred_at` | timestamptz not null default `now()` | |

**Policies:** owner SELECT only. **No insert, update or delete policy for any
role.** Writes go through `service_db()` from `services/events.py`.

Owner SELECT exists for one concrete reason beyond tidiness: DPDP and GDPR both
give a data principal the right to access what you hold about them, and a
policy that already permits it makes that request a query rather than a
project.

**Indexes:** `(user_id, occurred_at desc)` for per-user timelines, and
`(name, occurred_at desc)` for "how many people hit the paywall this week".

**Shape check on `name`, not a foreign key.** Same reasoning as
`is_content_id()`: a foreign key to an event catalogue would make every new
event a two-step deploy. Membership is the allowlist's job, in
`services/events.py`, enforced at the route.

**Retention.** One row per page view per user gets large faster than it looks.
At 10,000 monthly actives, 20 events per session, 10 sessions a month, that is
2 million rows a month. At current scale it is nothing, so the draft ships a
documented manual delete rather than automation. See `04-plan.md` for when that
changes.

## `email_log` (0023)

| Column | Type | Note |
|---|---|---|
| `id` | bigint generated always as identity pk | |
| `user_id` | uuid not null | |
| `campaign` | text not null | which message |
| `ref` | text not null | what occasion: `welcome`, `invoice-<id>`, `week-2026-44` |
| `sent_at` | timestamptz not null default `now()` | |
| `provider_id` | text | the provider's own message id, for support tickets |
| | | **`unique (user_id, campaign, ref)`** |

The unique key is the whole design. It is the same shape as
`credit_ledger`'s `unique (user_id, reason, ref_id)` and does the same job: a
job that crashes halfway and is retried must not send the second half twice.
The `ref` is what makes a recurring campaign safe, because it names the
occasion rather than the message.

**Policies:** no policy for anyone. Service role only. A user has no reason to
read it and an admin reads it through an aggregate.

## `email_suppression` (0020)

Hard bounces and spam complaints, keyed by email address rather than uid,
because a bounce is a fact about an address and the address may outlive the
account. Written by the provider webhook. This is the one place an address is
the key, which matches the existing exception made for contest invites.

## `lifecycle_stage` (0022, a view)

One row per account.

| Column | Meaning |
|---|---|
| `stage` | `new`, `activated`, `engaged`, `at_risk`, `dormant` |
| `is_pro` | active subscription today |
| `has_paid_ever` | any paid credit order or subscription |
| `lessons_completed`, `current_streak` | passed through from `user_stats` |
| `days_since_login` | from `login_days` |
| `signed_up_at` | from `profiles` |

Stage is one column because the five values are mutually exclusive. Paying is a
separate boolean because it is orthogonal: a dormant Pro subscriber is both,
and is the single most valuable person to email.

Draft thresholds, deliberately arbitrary and meant to be revised once there is
data to revise them against:

| Stage | Rule |
|---|---|
| `new` | 0 lessons completed |
| `activated` | 1 or 2 lessons completed |
| `engaged` | 3+ lessons and a login within 7 days |
| `at_risk` | previously active, last login 8 to 28 days ago |
| `dormant` | last login over 28 days ago |

---

## One gap in the existing policies, verified

`0008_admin.sql` widened admin SELECT on `profiles`, `lesson_progress`,
`quiz_scores`, `project_progress`, `login_days`, `user_achievements`,
`assessment_attempts` and `challenge_attempts`.

It did **not** widen `subscriptions`, `credit_orders`, `credit_ledger`,
`tool_usage` or `content_unlocks`, because 0012 and 0015 landed after 0008 and
no admin screen has needed them yet. Checked: those tables carry only
`"Users read their own ..."` policies.

### Why this matters, and why it is nastier than an error

`lifecycle_stage` is `security_invoker`, so it runs with the caller's
permissions. An admin opening the segments screen would see every other user's
`subscriptions` rows filtered away by RLS, the left join would yield NULL, and
**every user would render as `is_pro = false`**.

Not an error. Not a permission denied. A silently wrong screen that says you
have no paying customers.

So `0022` must write an admin SELECT policy on `subscriptions` and
`credit_orders` and defend it. The defence is straightforward, and it is the
same one `admin_user_overview` already rests on: an admin running a business
needs to know who is paying, and the portal is the place that is already
behind `RequireAdmin` plus `require_admin` plus the suspension check.

It should **not** be widened on `credit_ledger` beyond an aggregate, and not at
all on `saved_code`, `saved_circuits`, `notebook_notes` or `bookmarks`. Those
are the user's own work, the existing design deliberately refuses them, and
`01_schema_assertions.sql` asserts it. A segments screen has no reason to open
one.

This is exactly the case the repo's own rule describes: adding a screen that
needs a policy means writing the policy and defending it, not reaching for
`service_db()`.
