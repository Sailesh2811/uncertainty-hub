# 04 — Plan

**Reshaped around the answer "under 100 accounts."** That number changes what
is worth doing more than any other input, so it is worth being blunt about it
before the phasing.

---

## The honest position at under 100 accounts

**The systematic version of this is premature. The recording is not.**

A lifecycle segment over 80 accounts contains about six people. Six people do
not need a campaign engine, a segment builder or an A/B test. They need a
founder writing six emails by hand, and that will outperform any automation
you could build this quarter, because the replies are worth more than the
sends.

Two things are nonetheless worth doing *now*, and both are cheap:

1. **Events, because instrumentation debt is the one kind you cannot repay.**
   Every event not recorded today is gone. In six months at two thousand users
   you will want to know what the first hundred did, where they stalled and
   which ones converted, and that history exists only if the table exists now.
   A table and one endpoint is a day of work and it buys a call option on every
   growth question you will ask later.

2. **Consent, because retrofitting it means re-consenting everybody.**
   A consent record written at signup from day one is free. A consent record
   backfilled after you have mailed people is a campaign asking permission you
   should already have had, sent to a base that will partly not answer, and
   permanently smaller than it needed to be.

And one thing is worth doing now for a different reason entirely:

3. **Transactional email, because you currently lose customers silently.**
   `subscriptions` records a `halted` state when Razorpay payments start
   failing, and nothing anywhere tells the customer or you. At under 100
   accounts every paying subscriber is a large fraction of revenue. This is
   revenue protection, it needs no marketing consent, and it is the highest
   return item in this entire folder.

---

## Phasing

Effort figures assume one developer already fluent in this codebase.

### Now — worth doing at current scale

| # | Work | Effort | Why now |
|---|---|---|---|
| 1 | `0020_consent.sql` + settings toggle + public unsubscribe page | ~2 days | Legally load-bearing, and cheap only while the base is small |
| 2 | `0021_events.sql` + `POST /api/events` + allowlist + `lib/events.js` | ~2 days | Instrumentation debt. The only item that is strictly worse to delay. |
| 3 | Email provider + `services/notify.py` + `email_log` | ~2 days | Buys deliverability, which you should not build |
| 4 | Two transactional messages: **payment failed** and **welcome** | ~1 day | Revenue protection, and the first thing a new account should receive |

Total: roughly a week and a half. Nothing in it is speculative.

**Ship 1 before 3.** Never the other way round.

### Next — at roughly 300 to 500 accounts

| # | Work | Why wait |
|---|---|---|
| 5 | `0022_lifecycle.sql` + the admin SELECT policy on `subscriptions` | A stage column is meaningless until the stages have populations |
| 6 | `AdminSegments.jsx`, read only | Build the screen when there is something to look at |
| 7 | **Then stop and watch for two weeks** | You cannot write good lifecycle email before you know where people actually drop off, and nobody knows that today |
| 8 | Two or three triggered nudges, chosen from what step 7 showed | Writing them before step 7 is guessing with extra steps |

### Later — at roughly 5,000 accounts

| # | Work | Trigger |
|---|---|---|
| 9 | Materialize `lifecycle_stage` on a schedule | When the nightly job's full scan over `user_stats` stops being instant |
| 10 | Partition `user_events` by month, automate retention | When the table passes a few million rows |
| 11 | In-product personalization band reading the same view | Only once the email proved the segments are real |

---

## What NOT to build yet

This list is the most valuable part of this document. Each of these is a
plausible-sounding thing that would cost real time and return nothing at
current scale.

- **No CRM.** Covered in `01-assessment.md`. Not at any scale, until
  institutional sales exist.
- **No visual segment builder.** Segments are SQL views. A builder is a second
  query language you have to maintain, debug and secure.
- **No campaign UI.** The decision taken was engineers, in code. A UI is a
  worse product than a `$49/month` tool, and you need neither yet.
- **No CDP.** Segment and RudderStack exist to fan one event stream out to many
  tools. You will have one tool. The fan-out is the product and you do not need
  it.
- **No third-party analytics SDK.** PostHog's browser bundle alone is around
  50 kB gzipped against a 160 kB eager budget currently sitting at 134 kB. It
  would fail `check:bundle` on the first build.
- **No A/B testing.** At 80 accounts no test reaches significance this decade.
- **No lead scoring.** Scoring exists to rank a queue for a human. There is no
  human and no queue.
- **No materialized views, partitioning or retention automation.** Premature at
  four figures of rows. The draft ships a documented manual delete.
- **No tracking pixel.** See `05-risks-and-compliance.md`: open rates have been
  unreliable since Apple Mail Privacy Protection, and a pixel costs a CSP
  change plus a privacy disclosure to measure a number that lies.
- **No WhatsApp or SMS yet.** Both are strong channels in India and the
  `notify` adapter is designed so they slot in. Neither is worth the sender
  registration overhead before email is working.

---

## Definition of done for the "Now" phase

- A new account can set email preferences in Settings, and the state persists.
- An unsubscribe link works with no session and no login.
- `user_events` is accumulating rows from the allowlist, and `npm run build`
  still passes `check:bundle`.
- A deliberately failed Razorpay payment produces exactly one email, and
  running the job twice produces no second email.
- A suspended account receives nothing.
- `npm test`, `pytest -q` and `supabase/tests/run.sh` are all green.

The last one matters most. `supabase/tests/run.sh` is where a mistake is cheap,
and every one of these tables has a policy claim that is worth asserting rather
than assuming: that a user cannot insert an event, that an admin cannot read
another user's notebook, that the suppression list is honoured.

---

## Open questions to settle before building

1. **Provider.** Resend is the lightest and free at this volume. Amazon SES is
   cheapest at scale and the most work. Postmark has the best transactional
   deliverability and costs more. Recommendation: Resend now, behind the
   adapter, because the adapter makes it reversible.
2. **Sending domain.** Recommend `mail.qauliumai.com` or similar for bulk, kept
   separate from the root domain used for human mail, so a deliverability
   problem in one cannot poison the other.
3. **Is any part of the audience under 18?** This materially changes what is
   permitted. See `05-risks-and-compliance.md`. It is the one question here
   that is a legal question rather than an engineering one.
4. **Who owns the copy?** The messages are code, but the words are marketing.
   Worth naming a person before writing them.
