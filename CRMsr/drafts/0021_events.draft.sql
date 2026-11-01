-- ═══════════════════════════════════════════════════════════════════════════
-- DRAFT — NOT APPLIED. NOT A MIGRATION. See the header of 0020_consent.draft.sql.
--
-- 0021 — events: the append-only record of what happened.
--
-- WHY THIS EXISTS
--   Every table in 0001..0019 stores current STATE. lesson_progress records
--   that a lesson is done. Nothing records that someone opened /pricing three
--   times and did not buy, or hit the paywall twice, or stalled at lesson
--   three eleven days ago.
--
--   Timestamps exist (completed_at, login_days.day, credit_ledger.created_at)
--   but they are destinations, not a trajectory. You cannot define a
--   behavioural segment from destinations, and you cannot tell whether a
--   change worked.
--
--   This is also the one item in the whole proposal that is strictly worse to
--   delay: an event not recorded today is gone. The table is cheap now and
--   the history it accumulates cannot be backfilled later.
--
-- THE SECURITY POSTURE, AND ITS ONE LOAD-BEARING ASSUMPTION
--   Service-role write only, no insert policy for any role, exactly as 0018
--   did for every table that completes a lesson or feeds a certificate.
--
--   Client-originated events still exist (a page view has no server to see
--   it), and they are written by routes/events.py against a NAME ALLOWLIST,
--   with the uid taken from the verified token, never from the body.
--
--   A forged event is therefore possible but worthless: events grant nothing.
--   The worst case is that the forger causes one wrong email to themselves.
--   THIS HOLDS ONLY WHILE EVENTS GRANT NOTHING. The day an event would unlock
--   content, pay credits or complete a lesson, it must move to a server-side
--   write like lesson_progress did, and this comment is the reason why.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

create table public.user_events (
  -- An identity bigint, not a uuid: this table is append-only, insert-heavy
  -- and read in time order, which is the one case where a monotonic key
  -- genuinely beats a random one for index locality.
  id bigint generated always as identity primary key,

  user_id uuid not null references auth.users(id) on delete cascade,

  -- Shape-checked, not foreign-keyed, for the same reason is_content_id()
  -- bounds lesson_id without a reference: a catalogue table would make every
  -- new event name a two-step deploy. Membership is the allowlist's job in
  -- services/events.py, enforced at the route.
  name text not null,

  -- Small, unindexed by default, and bounded. Anything that deserves an index
  -- deserves a column.
  props jsonb not null default '{}'::jsonb,

  occurred_at timestamptz not null default now(),

  constraint user_events_name_shape
    check (name ~ '^[a-z][a-z0-9_]{2,47}$'),

  -- Bounds the column so it cannot be used as free storage, the same instinct
  -- as text_array_bounded() on profiles.interests.
  constraint user_events_props_bounded
    check (pg_column_size(props) <= 2048)
);

comment on table public.user_events is
  'Append-only behavioural events. Service-role write only; routes/events.py validates the name against an allowlist and takes the uid from the token.';
comment on column public.user_events.name is
  'Allowlisted event name. Shape-checked here, membership enforced in services/events.py.';

-- ── indexes ────────────────────────────────────────────────────────────────
-- One per question actually asked:

-- "what did this person do, most recent first" — the admin user detail screen
-- and any per-user campaign check.
create index user_events_user_time_idx
  on public.user_events (user_id, occurred_at desc);

-- "how many people hit the paywall this week" — the segments screen.
create index user_events_name_time_idx
  on public.user_events (name, occurred_at desc);

-- ── row level security ─────────────────────────────────────────────────────

alter table public.user_events enable row level security;

-- Owner SELECT, and this is not only tidiness. DPDP and GDPR both give a data
-- principal the right to access what is held about them. A policy that already
-- permits it makes that request a query instead of a project.
create policy "Users read their own events"
  on public.user_events for select
  using (auth.uid() = user_id);

-- No insert, update or delete policy for ANY role. See the header.

commit;

-- ── retention ──────────────────────────────────────────────────────────────
-- Deliberately NOT automated, and deliberately not partitioned.
--
-- At the current scale (under 100 accounts) this table will hold four figures
-- of rows and partitioning it would be ceremony. The arithmetic that decides
-- when that stops being true:
--
--   10,000 monthly actives x 20 events/session x 10 sessions/month
--     = ~2,000,000 rows/month
--
-- Until then, retention is this statement, run by hand when someone thinks of
-- it, which at four figures of rows is never urgent:
--
--   delete from public.user_events
--    where occurred_at < now() - interval '180 days';
--
-- When the table passes a few million rows: partition by month (RANGE on
-- occurred_at), and drop old partitions instead of deleting rows, because a
-- DELETE of millions of rows leaves bloat that a DROP PARTITION does not.
-- That is a later migration, written when it is needed and not before.

-- ── open questions for review ──────────────────────────────────────────────
-- 1. Should server-side events (purchase, lesson completion) be written here
--    at all, given those tables already record them with timestamps? Argument
--    for: one timeline to query. Argument against: duplication, and the
--    source tables are authoritative. Leaning: write only what the source
--    tables cannot express, and join for the rest.
-- 2. props is unindexed. If a campaign ever needs "everyone whose
--    hit_paywall props->>'kind' = 'lab'", that wants a partial or GIN index,
--    added then rather than speculatively now.
