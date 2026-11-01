# 05 — Risks and compliance

Two halves: the legal constraints that shape the design, and the engineering
risk register.

> The compliance half is written by an engineer, not a lawyer. The principles
> below are stable and well established. Anything about commencement dates,
> thresholds for Significant Data Fiduciary status, or the exact procedural
> requirements of the DPDP Rules should be confirmed with counsel rather than
> taken from this file.

---

## Part A — Compliance

### India: the DPDP Act 2023

This is the governing regime for an India-based platform with Indian learners.
The parts that constrain this design:

**Consent must be a clear affirmative action.** Free, specific, informed,
unconditional and unambiguous. A pre-ticked box is not consent. Bundling
marketing consent into the terms of service is not consent. This is why
`marketing_email` defaults to `false` and why `consent_source` is stored: you
may later have to show *where* someone agreed.

**Notice must accompany or precede the request.** Plain language, saying what
you will collect and why. In practice: a line of text next to the checkbox,
not a link to a policy.

**Withdrawal must be as easy as giving.** This is what makes the token-keyed
unsubscribe route non-negotiable. An unsubscribe that requires signing in is
not as easy as a checkbox at signup.

**Data principal rights.** Access, correction, erasure, and a named grievance
route. This is a direct reason `user_events` carries an owner SELECT policy: an
access request should be a query, not a project. Erasure is already largely
handled by `on delete cascade` throughout the schema.

**Children.** This is the one that matters most for an education platform and
is easy to miss.

Under the Act, a data fiduciary must obtain **verifiable parental consent**
before processing a child's personal data, where a child is anyone under 18.
It also restricts **tracking, behavioural monitoring and targeted advertising
directed at children**.

A quantum computing course plausibly attracts school students. If any part of
the audience is under 18, then behavioural event collection and lifecycle
targeting against those accounts is not simply a product decision.

**This is a question to answer before Phase 2, not after.** The options are
broadly: collect no date of birth and make no claim (weak), gate signup to 18+
in the terms and enforce it (simplest), or build an age gate with parental
consent for minors (correct but a project in itself). It is listed as an open
question in `04-plan.md` because it is a business and legal decision, not an
engineering one.

### EU and UK: GDPR and ePrivacy

Relevant only if there are EU or UK learners, which for an online course there
probably are.

- Marketing email needs a lawful basis, and in practice that is consent.
- Service and transactional email to an existing customer generally does not,
  which is the legal line the `product_email` / `marketing_email` split
  follows.
- The "soft opt-in" permits marketing similar products to existing customers,
  provided an opt-out was offered at collection and in every message. The
  design satisfies this by construction.
- Consent withdrawal must be as easy as giving it, same as DPDP.

### Deliverability requirements that are effectively mandatory

Not law, but Gmail and Yahoo enforce these and ignoring them means landing in
spam regardless of consent:

- **SPF, DKIM and DMARC** on the sending domain, with alignment. A new domain
  with no DMARC record will have placement problems immediately.
- **One-click unsubscribe** via the `List-Unsubscribe` and
  `List-Unsubscribe-Post` headers, not only a link in the body. The
  `unsubscribe_token` design supports this directly.
- **Spam complaint rate below 0.3%.** At 80 accounts a single complaint is
  over 1%, so the practical protection is to send little and send relevantly.
- Separate subdomains for bulk and transactional mail, so a bad campaign cannot
  poison password resets.

### One operational recommendation

Supabase Auth currently sends confirmation and password-reset mail through its
own built-in sender, configured in the Supabase dashboard rather than in this
repo. Once a provider exists, consider pointing Supabase Auth's custom SMTP at
the same provider and the same domain.

Reason: otherwise a user receives account mail from one sender and product mail
from another, reputation is split across two domains, and neither builds up.
This is a dashboard configuration change, not a code change, but it should be
done knowingly, with password reset tested immediately afterward, because
getting it wrong locks people out of their accounts.

---

## Part B — Risk register

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | **Signals becomes a second source of truth for "next step"**, drifting from Q-Path, so an email contradicts the page | High | Rule 1 in `02-architecture.md`. Derive from `lesson_index` (already pinned by `check:roster`) or link to `/path` and name no lesson at all. |
| 2 | **Admin segments screen silently shows every user as non-paying**, because no admin SELECT policy exists on `subscriptions` | High | Verified real. Write the policy in `0022` and defend it. Details in `03-data-model.md`. Worse than an error because it looks like an answer. |
| 3 | **Double send** when a job crashes partway and is retried | High | `email_log` unique `(user_id, campaign, ref)`, the `credit_ledger` pattern. Assert it in `supabase/tests/run.sh`. |
| 4 | **Mail sent to a suspended account** | Medium | The send path reads `mailable_users`, which filters `suspended_at`. Put the gate in the view, not in each campaign, so it cannot be forgotten. |
| 5 | **Marketing sent without consent**, through a campaign that forgot to check | High | Same mitigation: the gate lives in the view. A campaign declares its kind and the runner picks the column. No campaign queries `profiles` directly. |
| 6 | **Event table growth** | Low now, Medium later | Allowlist caps the vocabulary. Documented manual retention now, partition at a few million rows. |
| 7 | **Forged client events** | Low | Events grant nothing, so worst case is one wrong email to the forger. Holds only while Rule 2 holds. |
| 8 | **New scheduler dependency** in a codebase that deliberately has none | Medium | GitHub Actions cron into an admin endpoint: visible in the repo, version controlled, fails loudly. |
| 9 | **CSP breaks a provider asset in production**, silently, since there is no report endpoint | Medium | Use no pixel and no click-wrapping. If that changes, update `public/staticwebapp.config.json` in the same commit; `securityHeaders.test.js` will fail until it is done. |
| 10 | **Bundle budget blown** by a tracking SDK | Medium | First-party `lib/events.js` only, no dependencies. `check:bundle` enforces it at 160 kB against today's 134 kB. |
| 11 | **Open rates taken as truth** | Low | They are not reliable: Apple Mail Privacy Protection pre-fetches images and inflates opens. Measure clicks landing in `user_events`, and conversions, and ignore opens. |
| 12 | **Cold domain reputation** on first send | Medium | Warm up gradually, authenticate fully, start with transactional only, which has naturally high engagement. |
| 13 | **Building all this and sending nothing**, because at 80 users there is nothing to say | Medium | Honest risk, and the reason `04-plan.md` scopes "Now" to consent, events and two transactional messages rather than the full layer. |

---

## The one risk worth restating

The largest risk in this whole folder is not technical. It is building a
lifecycle system for an audience too small to have a lifecycle, and mistaking
the system for the growth.

At under 100 accounts the highest-value action remains talking to users
individually. The engineering in `04-plan.md` is scoped to the three things
that genuinely do not wait: consent, event history, and the ability to tell a
paying customer their payment failed.
