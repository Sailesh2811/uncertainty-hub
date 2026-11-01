-- ═══════════════════════════════════════════════════════════════════════════
-- 0020 — the account's plan is stored on its profile.
--
--   profiles.plan        'free' or 'pro'. What the dashboard, the admin
--                        portal and any report read to say which plan an
--                        account is on, without joining subscriptions.
--   profiles.plan_until  when a 'pro' plan lapses (the end of the paid
--                        period). Null for a free account, and for a Pro
--                        period with no end.
--
-- It is a mirror, not a second source of truth. subscriptions (0015) stays
-- the record Razorpay writes through the API, and sync_profile_plan() copies
-- the outcome on to the profile on every insert, update or delete of a
-- subscription row, so the two cannot be edited apart: nobody writes
-- profiles.plan by hand. is_pro() still reads subscriptions, so no access
-- rule moved in this migration; the column is for display and reporting.
--
-- Why a stored column at all, given 0001's "derived numbers are derived"
-- rule: there is exactly one write path (this trigger over one table), so
-- the thing that rule guards against, a counter that every writer must
-- remember to bump, does not arise. And the profile is the row every
-- screen already reads, so the plan rides along for nothing.
--
-- plan_until is kept rather than clearing plan to 'free' on a timer, because
-- there is no timer: a period that lapses without a webhook would otherwise
-- read 'pro' for good. A reader therefore applies
--     plan = 'pro' and (plan_until is null or plan_until > now())
-- which is what effective_plan() and the admin view do, and what the
-- frontend's lib/plan.js mirrors.
--
-- The guard from 0008 now covers these two columns too: a learner could
-- otherwise set plan = 'pro' on their own row through the profile update
-- policy, which would be a lie on their dashboard rather than an access hole,
-- since is_pro() does not read it, but a lie worth refusing. An administrator
-- is refused as well, because a plan set by hand would be overwritten by the
-- next subscription event and would disagree with is_pro() until then; a
-- comped account is a subscriptions row, not a profile edit. The sync trigger
-- alone is let through, by a transaction-local flag it sets and clears around
-- its own write.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

alter table public.profiles add column plan text not null default 'free';
alter table public.profiles add column plan_until timestamptz;

alter table public.profiles add constraint profiles_plan_known
  check (plan in ('free', 'pro'));
alter table public.profiles add constraint profiles_plan_until_for_pro
  check (plan_until is null or plan = 'pro');

comment on column public.profiles.plan is
  'free or pro. Mirrored from subscriptions by sync_profile_plan(); never written by hand. Read with plan_until: a pro plan whose plan_until has passed is free.';
comment on column public.profiles.plan_until is
  'When a pro plan lapses (the end of the paid period). Null for free, or for Pro with no end.';

-- ── effective_plan() ───────────────────────────────────────────────────────
-- The one place the lapse rule is written in SQL.
create or replace function public.effective_plan(p_plan text, p_until timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_plan = 'pro' and (p_until is null or p_until > now()) then 'pro'
    else 'free'
  end;
$$;

comment on function public.effective_plan(text, timestamptz) is
  'pro while a stored pro plan has not lapsed, else free. The reader-side rule for profiles.plan and plan_until.';

-- ── the guard learns two more columns ──────────────────────────────────────
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  touched_privileges bool :=
       new.role             is distinct from old.role
    or new.suspended_at     is distinct from old.suspended_at
    or new.suspended_reason is distinct from old.suspended_reason;
  touched_plan bool :=
       new.plan       is distinct from old.plan
    or new.plan_until is distinct from old.plan_until;
begin
  -- The plan is written by sync_profile_plan(), which raises this flag for
  -- the duration of its own update. Nobody else, administrators included.
  if touched_plan
     and current_setting('qcb.plan_sync', true) is distinct from 'on' then
    raise exception
      using errcode = '42501',
            message = 'The plan follows the subscription and cannot be set by hand.',
            hint    = 'Pro is bought on the pricing page; the profile mirrors the subscription.';
  end if;

  if not touched_privileges then
    return new;
  end if;

  if not public.is_admin() then
    -- 42501 is insufficient_privilege; postgrest answers it with a 403, which
    -- is the right answer to a learner trying to promote themselves.
    raise exception
      using errcode = '42501',
            message = 'Only an administrator may change a role or a suspension.',
            hint    = 'These columns are set from the admin portal, not from the settings page.';
  end if;

  if new.id = (select auth.uid()) then
    raise exception
      using errcode = '42501',
            message = 'An administrator cannot change their own role or suspension.',
            hint    = 'Ask another administrator to make this change.';
  end if;

  return new;
end;
$fn$;

comment on function public.guard_profile_privileges() is
  'BEFORE UPDATE on profiles: refuses a change to role/suspended_at/suspended_reason unless the caller is an admin acting on someone else, and any change to plan/plan_until not made by sync_profile_plan().';

-- ── sync_profile_plan() ────────────────────────────────────────────────────
-- Recompute one account's plan from its subscriptions, with the same rule
-- is_pro() applies: a paid period running now, under a status Razorpay
-- leaves current_end on. plan_until is the latest such end.
create or replace function public.sync_profile_plan(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  until_ts timestamptz;
begin
  select max(s.current_end) into until_ts
    from public.subscriptions s
   where s.user_id = target
     and s.status in ('active', 'authenticated', 'pending', 'cancelled', 'completed')
     and s.current_end > now();

  -- Transaction-local, and cleared straight after, so the flag never
  -- outlives this write.
  perform set_config('qcb.plan_sync', 'on', true);
  update public.profiles
     set plan       = case when until_ts is null then 'free' else 'pro' end,
         plan_until = until_ts
   where id = target
     and (plan is distinct from case when until_ts is null then 'free' else 'pro' end
          or plan_until is distinct from until_ts);
  perform set_config('qcb.plan_sync', '', true);
end;
$fn$;

comment on function public.sync_profile_plan(uuid) is
  'Copy the outcome of one account''s subscriptions on to profiles.plan and plan_until. Called by the trigger on subscriptions; not callable by users.';

revoke all on function public.sync_profile_plan(uuid) from public, anon, authenticated;

create or replace function public.subscriptions_sync_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    perform public.sync_profile_plan(new.user_id);
  end if;
  -- A row moved between accounts (it does not happen, but the trigger
  -- should not assume so) or deleted: the old owner is recomputed too.
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.user_id is distinct from new.user_id) then
    perform public.sync_profile_plan(old.user_id);
  end if;
  return null;
end;
$fn$;

create trigger trg_subscriptions_sync_plan
  after insert or update or delete on public.subscriptions
  for each row execute function public.subscriptions_sync_plan();

-- ── backfill ───────────────────────────────────────────────────────────────
-- Every account with a subscription row is recomputed once; the rest keep
-- the default 'free'. Through the same function, so the backfill and the
-- trigger cannot disagree.
do $$
declare uid uuid;
begin
  for uid in select distinct user_id from public.subscriptions loop
    perform public.sync_profile_plan(uid);
  end loop;
end $$;

-- ── the admin views carry the plan ─────────────────────────────────────────
-- create or replace may only append columns, so both go at the end.
create or replace view public.admin_user_overview
with (security_invoker = on) as
select
  p.id                as user_id,
  p.email,
  p.full_name,
  p.avatar_url,
  p.role,
  p.suspended_at,
  p.suspended_reason,
  p.created_at,
  s.lessons_completed,
  s.lessons_passed,
  s.lessons_explored,
  s.last_completed_at,
  s.projects_completed,
  s.projects_in_progress,
  s.quiz_attempts,
  s.quiz_passes,
  s.notes_count,
  s.achievements_earned,
  s.active_days,
  s.current_streak,
  s.longest_streak,
  s.xp,
  public.effective_plan(p.plan, p.plan_until) as plan,
  p.plan_until
from public.profiles p
left join public.user_stats s on s.user_id = p.id;

comment on view public.admin_user_overview is
  'One row per account for the admin users list: identity, role, suspension, plan and the derived stats. security_invoker.';

create or replace view public.admin_platform_stats
with (security_invoker = on) as
select
  (select count(*)::int from public.profiles)                            as total_users,
  (select count(*)::int from public.profiles where role = 'admin')       as admin_users,
  (select count(*)::int from public.profiles where suspended_at is not null)
                                                                         as suspended_users,
  (select count(*)::int from public.profiles
    where created_at >= now() - interval '7 days')                       as new_users_7d,
  (select count(*)::int from public.profiles
    where created_at >= now() - interval '30 days')                      as new_users_30d,
  (select count(distinct user_id)::int from public.login_days
    where day >= (now() at time zone 'utc')::date - 6)                   as active_users_7d,
  (select count(distinct user_id)::int from public.login_days
    where day >= (now() at time zone 'utc')::date - 29)                  as active_users_30d,
  (select count(*)::int from public.lesson_progress)                     as lesson_completions,
  (select count(*)::int from public.lesson_progress
    where completed_at >= now() - interval '7 days')                     as lesson_completions_7d,
  (select count(distinct lesson_id)::int from public.lesson_progress)    as lessons_touched,
  (select count(*)::int from public.project_progress)                    as project_entries,
  (select count(*)::int from public.project_progress
    where status = 'completed')                                          as projects_completed,
  (select count(*)::int from public.quiz_scores)                         as quiz_attempts,
  (select count(*)::int from public.quiz_scores where passed)            as quiz_passes,
  (select count(*)::int from public.assessment_attempts)                 as assessment_attempts,
  (select count(*)::int from public.notebook_shares)                     as published_shares,
  (select count(*)::int from public.profiles
    where public.effective_plan(plan, plan_until) = 'pro')               as pro_users;

comment on view public.admin_platform_stats is
  'A single row of platform totals for the admin dashboard, with the Pro count since 0020. security_invoker, so it is only the whole platform for an admin.';

commit;
