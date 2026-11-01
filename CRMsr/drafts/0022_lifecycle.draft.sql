-- ═══════════════════════════════════════════════════════════════════════════
-- DRAFT — NOT APPLIED. NOT A MIGRATION. See the header of 0020_consent.draft.sql.
--
-- 0022 — lifecycle: one derived row per account saying where they are.
--
-- WHY A VIEW AND NOT A RULES ENGINE
--   This is the main overengineering risk in the whole proposal, so it is
--   worth stating plainly: segments are SQL views. A view is readable in a
--   diff, testable by supabase/tests/run.sh, and reviewable by a person. A
--   visual segment builder is a second query language that you then have to
--   maintain, debug and secure, and it would be the only one in the codebase.
--
--   This also follows the schema's own position: derived numbers are derived,
--   and the sanctioned escape hatch when a view gets slow is a materialized
--   view on a schedule, not a hand-maintained counter.
--
-- WHY THIS FILE WRITES A POLICY BEFORE IT WRITES THE VIEW
--   See the long comment above the admin policies below. Without them this
--   view does not error for an admin; it silently reports that nobody pays.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── the missing admin reads ────────────────────────────────────────────────
-- 0008 widened admin SELECT on profiles, lesson_progress, quiz_scores,
-- project_progress, login_days, user_achievements, assessment_attempts and
-- challenge_attempts. It could not widen the billing tables, because 0012 and
-- 0015 had not been written yet. Checked against the repo: subscriptions and
-- credit_orders carry only "Users read their own ..." policies today.
--
-- THE FAILURE THIS PREVENTS IS A SILENT ONE, WHICH IS WHY IT MATTERS.
-- lifecycle_stage below is security_invoker, so it runs with the caller's
-- permissions. An admin opening the segments screen would have every other
-- user's subscription rows filtered away by RLS, the left join would yield
-- NULL, and every single user would render as is_pro = false. Not an error.
-- Not a permission denied. A clean-looking screen reporting that the business
-- has no paying customers.
--
-- The defence for widening these two is the same one admin_user_overview
-- already rests on: an admin running the business has to know who is paying,
-- and the portal is already behind RequireAdmin, then require_admin, then the
-- suspension check, and talks to PostgREST as the calling admin rather than
-- through service_db().
--
-- Deliberately NOT widened: credit_ledger beyond an aggregate, and nothing at
-- all on saved_code, saved_circuits, notebook_notes, notebook_note_versions or
-- bookmarks. Those are the user's own work, no screen has a reason to open
-- one, and 01_schema_assertions.sql asserts an admin reading another user's
-- snippet gets zero rows. A segments screen does not change that.

create policy "Admins read all subscriptions"
  on public.subscriptions for select
  using (public.is_admin());

create policy "Admins read all credit orders"
  on public.credit_orders for select
  using (public.is_admin());

-- ── is_pro, per user ───────────────────────────────────────────────────────
-- public.is_pro() takes no argument by design: it reads auth.uid(), which is
-- right for every caller that exists today. A view over every account needs
-- the predicate per row, so it needs an argument.
--
-- This adds an overload rather than editing the existing function, so nothing
-- that works today changes. The cost is that the rule now lives in two places.
-- Two ways to settle that, to be decided at review:
--   (a) make the existing zero-arg is_pro() a one-line delegate to this one.
--       Correct, removes the duplication, but edits working billing code.
--   (b) keep both and add a schema test asserting they agree for a fixture
--       user in each status. Cheaper, and catches the drift rather than
--       preventing it.
-- Leaning (a), done deliberately as its own change, with (b) written either way.
--
-- The status list mirrors is_pro() exactly: a cancelled subscriber keeps what
-- they paid for until current_end, and 'halted' (payments failing) does not
-- count as Pro, which is precisely the person the dunning campaign is for.

create or replace function public.is_pro(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
      from public.subscriptions s
     where s.user_id = uid
       and s.status in ('active', 'authenticated', 'pending', 'cancelled', 'completed')
       and s.current_end > now()
  );
$fn$;

comment on function public.is_pro(uuid) is
  'Per-user form of is_pro(). security definer so a view over every account can call it. Must agree with the zero-arg version.';

-- ── the view ───────────────────────────────────────────────────────────────

create or replace view public.lifecycle_stage
with (security_invoker = on) as
select
  p.id as user_id,
  p.created_at as signed_up_at,

  coalesce(st.lessons_completed, 0) as lessons_completed,
  coalesce(st.current_streak,    0) as current_streak,
  st.last_completed_at,

  ld.last_login,
  case when ld.last_login is null then null
       else ((now() at time zone 'utc')::date - ld.last_login)
  end as days_since_login,

  -- Orthogonal to stage on purpose. A dormant Pro subscriber is both, and is
  -- the single most valuable person on this list to email.
  public.is_pro(p.id) as is_pro,
  exists (
    select 1 from public.credit_orders co
     where co.user_id = p.id and co.status = 'paid'
  ) or public.is_pro(p.id) as has_paid_ever,

  -- Five mutually exclusive values, so one column rather than five booleans.
  -- The thresholds are arbitrary and meant to be revised against real data.
  -- They are written here, once, rather than in each campaign.
  case
    when coalesce(st.lessons_completed, 0) = 0                      then 'new'
    when ld.last_login is null
      or ld.last_login < (now() at time zone 'utc')::date - 28       then 'dormant'
    when ld.last_login < (now() at time zone 'utc')::date - 7        then 'at_risk'
    when coalesce(st.lessons_completed, 0) >= 3                      then 'engaged'
    else 'activated'
  end as stage

from public.profiles p
left join public.user_stats st on st.user_id = p.id
left join lateral (
  select max(day) as last_login
    from public.login_days l
   where l.user_id = p.id
) ld on true;

comment on view public.lifecycle_stage is
  'One derived row per account: stage, paying status and the numbers behind them. security_invoker, so a learner reading it sees only their own row.';

grant select on public.lifecycle_stage to authenticated;

commit;

-- ── performance ────────────────────────────────────────────────────────────
-- The hotspot is user_stats, which is already six CTEs with a window function
-- over login_days, and it is computed for EVERY user when this view is
-- selected without a user_id filter.
--
-- At under 100 accounts that is instant and none of this matters. The admin
-- screen must still paginate, because the cost is per-row and the screen has
-- no reason to fetch everyone at once.
--
-- When the nightly campaign job's full scan stops being instant (expect this
-- somewhere in the low thousands of accounts), the answer is a materialized
-- view refreshed on the same schedule as the job, which is the escape hatch
-- the schema already names. Not a stored stage column on profiles: that has to
-- be updated by every write path that could affect it, and the day one is
-- forgotten the number is wrong forever with no way to detect it.

-- ── open questions for review ──────────────────────────────────────────────
-- 1. 'dormant' currently swallows anyone who completed a lesson but has no
--    login_days row at all. That should be impossible (Layout pings on every
--    load) but "should be impossible" is how silent bugs start. Decide whether
--    a null last_login with lessons > 0 deserves its own value.
-- 2. The 7 and 28 day thresholds are guesses. They are in one place so they
--    are cheap to change once two weeks of real data exist.
-- 3. has_paid_ever calls is_pro(p.id) twice. Postgres will likely not inline
--    it twice given `stable`, but if this ever shows up in a plan, hoist it
--    into a lateral.
