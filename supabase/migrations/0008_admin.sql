-- ═══════════════════════════════════════════════════════════════════════════
-- 0008 — admin: the role, what it may read, and what it may change.
--
-- profiles.role has existed since 0002 with the values ('learner', 'admin')
-- already spelled out, and 0002 says of it: "nothing in the app reads this
-- yet, and no policy grants on it. It is a place to put the answer, not the
-- answer." This file is the answer.
--
-- THE RULE THIS FILE IS BUILT ON: the admin portal is not a privileged client.
--
-- It would have been shorter to give the API a service_role client, check
-- `role = 'admin'` in a FastAPI dependency, and query whatever it liked. That
-- is exactly the pattern db.py was rewritten to get rid of: it makes every
-- filter in every admin route load-bearing authorization, and it puts the
-- boundary in Python where no test of the schema can see it. So instead the
-- admin talks to PostgREST as themselves, with their own token, and the
-- policies below are what widen what they can see. An admin route that forgets
-- a filter returns too much *of what an admin is allowed to see* -- a bug --
-- and never someone else's private work.
--
-- WHAT AN ADMIN CAN READ, AND WHAT THEY DELIBERATELY CANNOT
--
-- Read is widened on the tables the portal reports on: profiles, lesson and
-- quiz progress, project progress, login days, achievements and assessment
-- attempts. Those are records of *what a user did on the platform*, which is
-- what an operator has a reason to look at.
--
-- Read is NOT widened on saved_code, saved_circuits, notebook_notes,
-- notebook_note_versions or bookmarks. Those hold the user's own work -- code
-- they wrote, notes they took, circuits they built -- and no screen in the
-- admin portal has a reason to open one. Leaving them alone means the answer
-- to "can an admin read my notebook?" is no, enforced by the database, rather
-- than a promise about which queries the API happens to make today. The one
-- exception is notebook_shares, whose SELECT was already public (0005): a
-- share is something the user deliberately published, and moderating published
-- things is the whole point of the content screen.
--
-- WHAT AN ADMIN CAN CHANGE
--
-- Two things: another account's role, and whether it is suspended. Both live
-- on profiles, and both are also reachable through the *existing* "Users
-- update their own profile" policy from 0002, whose WITH CHECK is only
-- `auth.uid() = id`. That policy has always let any signed-in user set their
-- own `role` to 'admin' -- the column was unread, so nothing came of it, and
-- this file is the moment it stops being harmless. A WITH CHECK cannot see the
-- old row, so the guard is a BEFORE UPDATE trigger instead.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── who bootstraps ─────────────────────────────────────────────────────────
-- The first admin cannot be granted by an admin, so one address is named here
-- and gets the role on signup, and on this migration if the account already
-- exists. THIS FUNCTION IS THE ONLY PLACE THAT ADDRESS APPEARS.
--
-- It is matched case-insensitively against auth.users.email and never against
-- profiles.email, which is a display-only copy (see 0002). An address is not
-- an identity here either: it selects one account *once*, at signup, and from
-- then on the role lives in a column keyed by uid like everything else. An
-- admin who later changes their email keeps the role; someone who acquires
-- that address afterwards gets nothing.
create or replace function public.bootstrap_admin_email()
returns text
language sql
immutable
set search_path = ''
as $fn$
  select 'qualium.ai@gmail.com';
$fn$;

comment on function public.bootstrap_admin_email() is
  'The single address that is granted the admin role on signup. Change it here and nowhere else.';

-- ── suspension ─────────────────────────────────────────────────────────────
-- A timestamp rather than a boolean, because "when" is the question that gets
-- asked about a suspension and a boolean cannot answer it. Null means active,
-- which is what every existing row already is.
alter table public.profiles
  add column suspended_at     timestamptz,
  add column suspended_reason text;

alter table public.profiles
  add constraint profiles_suspended_reason_len
    check (suspended_reason is null or length(suspended_reason) <= 500),
  -- A reason with no suspension is a leftover from an un-suspend that only
  -- half happened, and it reads in the UI as if the account were still
  -- suspended. The pair moves together or not at all.
  add constraint profiles_suspended_reason_needs_suspension
    check (suspended_reason is null or suspended_at is not null);

comment on column public.profiles.suspended_at is
  'When this account was suspended, or null. Enforcement is session-level: the app signs a suspended user out and the admin API refuses them.';

-- ── is_admin() ─────────────────────────────────────────────────────────────
-- SECURITY DEFINER is not optional here. This is called from inside a policy
-- ON public.profiles, and a policy that reads the table it protects through
-- the caller's own permissions recurses until Postgres gives up. Running as
-- the definer (the table's owner, for whom RLS is not applied) reads the row
-- directly and terminates.
--
-- STABLE, so the planner calls it once per statement rather than once per row
-- -- every policy below is a per-row test, and this is the whole cost of them.
--
-- A suspended admin is not an admin. Putting that here rather than in each
-- policy means there is one definition of "may act as an admin", and the
-- suspension applies to the database boundary as well as to the session.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
      from public.profiles p
     where p.id = (select auth.uid())
       and p.role = 'admin'
       and p.suspended_at is null
  );
$fn$;

comment on function public.is_admin() is
  'True when the calling user holds the admin role and is not suspended. SECURITY DEFINER to avoid recursion when used in a policy on profiles.';

grant execute on function public.is_admin() to authenticated;

-- ── the privilege guard ────────────────────────────────────────────────────
-- Closes the hole described at the top of this file. `role`, `suspended_at`
-- and `suspended_reason` are administrative columns: a user may update their
-- own profile, but not these three.
--
-- Self-demotion and self-suspension are refused even for an admin. Not because
-- an admin cannot be trusted, but because the accident it prevents -- the only
-- admin locking themselves out of the portal that grants the role -- has no
-- recovery path short of running SQL by hand.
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
begin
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
  'BEFORE UPDATE on profiles: refuses a change to role/suspended_at/suspended_reason unless the caller is an admin acting on someone else.';

create trigger trg_profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ── what an admin may read ─────────────────────────────────────────────────
-- One policy per table, all the same shape. They are additional to the
-- owner-only policies already in place: Postgres ORs permissive policies
-- together, so a user still reads their own rows exactly as before and an
-- admin reads everyone's.
create policy "Admins read every profile"
  on public.profiles for select using (public.is_admin());

create policy "Admins read all lesson progress"
  on public.lesson_progress for select using (public.is_admin());

create policy "Admins read all quiz scores"
  on public.quiz_scores for select using (public.is_admin());

create policy "Admins read all project progress"
  on public.project_progress for select using (public.is_admin());

create policy "Admins read all login days"
  on public.login_days for select using (public.is_admin());

create policy "Admins read all achievements"
  on public.user_achievements for select using (public.is_admin());

create policy "Admins read all assessment attempts"
  on public.assessment_attempts for select using (public.is_admin());

create policy "Admins read all challenge attempts"
  on public.challenge_attempts for select using (public.is_admin());

-- Deliberately absent, and this comment is the record of that: saved_code,
-- saved_circuits, notebook_notes, notebook_note_versions and bookmarks get no
-- admin policy. See the header.

-- ── what an admin may change ───────────────────────────────────────────────
-- The trigger above already refuses a self-edit, so this policy does not need
-- to restate it. Note there is no admin INSERT or DELETE on profiles: an
-- account is created by signing up and removed by deleting the account, and
-- an admin deleting a profile row out from under a live auth.users row is
-- exactly the half-state 0002 refused a delete policy to prevent.
create policy "Admins update any profile"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Revoking a published share is the one moderation action the content screen
-- takes. Read was already public (0005) and stays that way.
create policy "Admins revoke any share"
  on public.notebook_shares for delete
  using (public.is_admin());

-- ═══════════════════════════════════════════════════════════════════════════
-- The reporting views.
--
-- All four are security_invoker, exactly like user_stats and for the same
-- reason: the view runs as whoever selects from it, so the policies above are
-- what decides how much of the platform it can see. A learner who queries
-- admin_lesson_stats gets an aggregate over their own rows -- true, useless,
-- and not a leak. An admin gets the platform.
--
-- They exist because PostgREST cannot GROUP BY. Without them the admin routes
-- would have to pull every progress row into Python and count there, which is
-- a query whose cost grows with the whole user base for a screen that wants
-- twenty numbers.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── per-lesson ─────────────────────────────────────────────────────────────
-- Keyed by lesson_id only. There is no lessons table to join against -- the
-- curriculum lives in git (see 0001) -- so the API pairs these counts with the
-- roster it reads off disk, and a lesson nobody has finished is simply absent
-- here rather than a row of zeroes.
create or replace view public.admin_lesson_stats
with (security_invoker = on) as
with completions as (
  select lesson_id,
         count(*)::int                                     as completions,
         (count(*) filter (where source = 'quiz'))::int     as passed_count,
         (count(*) filter (where source = 'explored'))::int as explored_count,
         max(completed_at)                                  as last_completed_at
    from public.lesson_progress
   group by lesson_id
),
attempts as (
  select lesson_id,
         count(*)::int                         as quiz_attempts,
         (count(*) filter (where passed))::int as quiz_passes,
         count(distinct user_id)::int          as quiz_learners,
         avg(score)                            as avg_score
    from public.quiz_scores
   group by lesson_id
)
select
  coalesce(c.lesson_id, a.lesson_id) as lesson_id,
  coalesce(c.completions, 0)         as completions,
  coalesce(c.passed_count, 0)        as passed_count,
  coalesce(c.explored_count, 0)      as explored_count,
  c.last_completed_at,
  coalesce(a.quiz_attempts, 0)       as quiz_attempts,
  coalesce(a.quiz_passes, 0)         as quiz_passes,
  coalesce(a.quiz_learners, 0)       as quiz_learners,
  round(a.avg_score::numeric, 4)     as avg_score
from completions c
full outer join attempts a on a.lesson_id = c.lesson_id;

comment on view public.admin_lesson_stats is
  'Completion and quiz counts per lesson id. security_invoker: an admin sees the platform, anyone else sees their own rows.';

grant select on public.admin_lesson_stats to authenticated;

-- ── per-project ────────────────────────────────────────────────────────────
-- `stalled` is the number of learners who started, validated at least one
-- step, and have not touched the project in a fortnight. That is the closest
-- thing this schema can say to "blocked": there is no failure record to count,
-- because a validator that refuses a step writes nothing.
create or replace view public.admin_project_stats
with (security_invoker = on) as
select
  project_slug,
  count(*)::int                                        as learners,
  (count(*) filter (where status = 'completed'))::int   as completed,
  (count(*) filter (where status = 'in_progress'))::int as in_progress,
  (count(*) filter (
     where status = 'in_progress'
       and coalesce(array_length(completed_steps, 1), 0) > 0
       and updated_at < now() - interval '14 days'
  ))::int                                              as stalled,
  (count(*) filter (
     where status = 'in_progress'
       and coalesce(array_length(completed_steps, 1), 0) = 0
  ))::int                                              as no_steps_validated,
  round(avg(coalesce(array_length(completed_steps, 1), 0))::numeric, 2)
                                                       as avg_steps_done,
  max(updated_at)                                      as last_activity_at
from public.project_progress
group by project_slug;

comment on view public.admin_project_stats is
  'Progress counts per project slug, including a stalled count as the nearest available proxy for a blocked learner.';

grant select on public.admin_project_stats to authenticated;

-- ── one row per user, for the users list ───────────────────────────────────
-- profiles joined to user_stats, so the list screen is one request rather than
-- one per row. Deliberately does not select bio or interests: the users screen
-- is an operational list, not a profile viewer.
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
  s.xp
from public.profiles p
left join public.user_stats s on s.user_id = p.id;

comment on view public.admin_user_overview is
  'One row per account for the admin users list: identity, role, suspension and the derived stats. security_invoker.';

grant select on public.admin_user_overview to authenticated;

-- ── the platform totals ────────────────────────────────────────────────────
-- One row. Every number is a count over a table the policies above have
-- already decided how much of to show, so this is a view over the same
-- boundary rather than a second one.
--
-- "Active" is defined by login_days, the same source the dashboard calendar
-- reads, so the admin total and a user's own streak can never disagree about
-- whether someone showed up.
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
  (select count(*)::int from public.notebook_shares)                     as published_shares;

comment on view public.admin_platform_stats is
  'A single row of platform totals for the admin dashboard. security_invoker, so it is only the whole platform for an admin.';

grant select on public.admin_platform_stats to authenticated;

-- ── signup: grant the bootstrap admin ──────────────────────────────────────
-- Replaces the 0002 body with one extra clause. Everything else about it --
-- the three-way full_name fallback, the on-conflict-do-nothing, why the
-- functions are schema-qualified and coalesce/nullif are not -- is unchanged
-- and explained in 0002.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'name'), ''),
      pg_catalog.split_part(coalesce(new.email, ''), '@', 1),
      'Learner'
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when pg_catalog.lower(coalesce(new.email, '')) = public.bootstrap_admin_email()
        then 'admin'
      else 'learner'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$fn$;

-- ── the account that already exists ────────────────────────────────────────
-- The trigger above only fires on INSERT, so it does nothing for the bootstrap
-- account if it signed up before this migration ran -- which is the normal
-- case. Idempotent, and a no-op on a project where that address never signed
-- up.
--
-- The privilege guard installed earlier in this file would refuse this: it
-- runs for every UPDATE, and here auth.uid() is null, so is_admin() is false
-- and there is no admin yet to satisfy it. Disable it for this one statement.
alter table public.profiles disable trigger trg_profiles_guard_privileges;

update public.profiles p
   set role = 'admin'
  from auth.users u
 where u.id = p.id
   and pg_catalog.lower(coalesce(u.email, '')) = public.bootstrap_admin_email()
   and p.role <> 'admin';

alter table public.profiles enable trigger trg_profiles_guard_privileges;

commit;
