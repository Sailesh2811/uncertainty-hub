-- Completion rules, profile interests, and daily activity.
--
-- Run AFTER 004 (and after 005, if you have already cut over). The guard below
-- stops the script rather than letting it half-apply against the old schema.
--
-- Three changes, in one migration because they land together in the UI:
--
--   1. profiles.interests — a short list of topics the user cares about,
--      shown on their dashboard next to the bio column that already exists.
--
--   2. lesson_progress.source — WHY a lesson counts as complete. Until now a
--      row was written the moment the lesson JSON finished loading, so
--      "completed" meant "opened once". It now means one of two things:
--        'quiz'     — scored >= 70% on the knowledge check (tracks 1-3)
--        'explored' — read to the end of the lesson (research track, which
--                     deliberately has no quiz; see CLAUDE.md)
--
--   3. login_days — one row per user per day they opened the app, which is
--      what the dashboard calendar is drawn from. Completions are NOT stored
--      here; they are read from lesson_progress.completed_at, so the two can
--      never disagree.
--
-- Destructive: step 2 deletes completions that the new rule does not support.
-- That is deliberate and was chosen over grandfathering, so that a green
-- lesson always means the same thing. Read the "before you run this" query at
-- the bottom first if you want to see the damage before doing it.

begin;

-- ── Guard: 004 must have run ────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public'
       and table_name = 'lesson_progress'
       and column_name = 'user_id'
  ) then
    raise exception
      'Aborting: lesson_progress.user_id does not exist. Run 004_user_id_backfill.sql first.';
  end if;
end $$;

-- ── 1. profiles.interests ───────────────────────────────────────────────────
-- A text[] rather than a join table: this is a short, unordered, user-authored
-- list that is only ever read all at once, for one profile, by its owner.
-- A separate table would buy referential integrity over a vocabulary that does
-- not exist and cost a join on every dashboard load.
alter table public.profiles
  add column if not exists interests text[] not null default '{}';

-- Bounded so the column cannot be used as free storage. The UI caps at 8.
--
-- The predicate lives in a function rather than inline in the CHECK because
-- "at most 12 elements, each 1-40 characters" needs to walk the array, and
-- Postgres rejects a subquery inside a check constraint outright
-- (0A000: cannot use subquery in check constraint). A function call is a legal
-- constraint expression as long as it is IMMUTABLE, and the body may contain
-- whatever it likes. search_path is pinned empty and every name qualified, so
-- the constraint cannot be redirected by a caller's search_path.
create or replace function public.interests_are_bounded(vals text[])
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select vals is null
      or (coalesce(array_length(vals, 1), 0) <= 12
          and not exists (
            select 1
              from pg_catalog.unnest(vals) v
             where pg_catalog.length(v) < 1 or pg_catalog.length(v) > 40
          ));
$fn$;

alter table public.profiles
  drop constraint if exists profiles_interests_bounded;
alter table public.profiles
  add constraint profiles_interests_bounded
  check (public.interests_are_bounded(interests));

-- ── 2. lesson_progress.source ───────────────────────────────────────────────
alter table public.lesson_progress
  add column if not exists source text;

alter table public.lesson_progress
  drop constraint if exists lesson_progress_source_check;
alter table public.lesson_progress
  add constraint lesson_progress_source_check
  check (source in ('quiz', 'explored'));

-- Drop every completion the new rule cannot justify.
--
-- Anything left over from the old "opened once" behaviour goes, including all
-- research-track rows (no quiz exists to justify them; the user re-earns them
-- by reading to the end). Rows backed by a passing score survive and are
-- stamped 'quiz'.
--
-- 0.7 is the pass mark. It is repeated in app/routes/progress.py — see the
-- comment there; this copy exists so a hand-run migration cannot drift into
-- keeping rows the backend would refuse to write.
delete from public.lesson_progress lp
 where not exists (
   select 1
     from public.quiz_scores qs
    where qs.user_id = lp.user_id
      and qs.lesson_id = lp.lesson_id
      and qs.total > 0
      and qs.score::numeric / qs.total >= 0.7
 );

update public.lesson_progress lp
   set source = 'quiz',
       -- Backdate to the attempt that earned it, so the calendar shows the day
       -- the user actually passed rather than the day this migration ran.
       completed_at = coalesce(earned.first_pass, lp.completed_at)
  from (
    select qs.user_id, qs.lesson_id, min(qs.submitted_at) as first_pass
      from public.quiz_scores qs
     where qs.total > 0
       and qs.score::numeric / qs.total >= 0.7
     group by qs.user_id, qs.lesson_id
  ) earned
 where earned.user_id = lp.user_id
   and earned.lesson_id = lp.lesson_id;

-- Any row the join missed (there should be none after the delete above).
update public.lesson_progress set source = 'quiz' where source is null;

alter table public.lesson_progress alter column source set not null;

-- ── 3. login_days ───────────────────────────────────────────────────────────
-- One row per user per UTC day. The primary key makes the daily upsert
-- idempotent, so the client can ping on every app load without growing the
-- table or needing to know whether it already pinged today.
--
-- `day` is a date, not a timestamptz: the calendar renders whole days, and
-- storing an instant would invite two rows for one day across a timezone
-- boundary. UTC is the reference; a user in UTC+13 rolls over early, which is
-- a known and accepted simplification for a streak display.
create table if not exists public.login_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null default (now() at time zone 'utc')::date,
  primary key (user_id, day)
);

-- The calendar always reads one user's window of days, newest first.
create index if not exists login_days_user_day_idx
  on public.login_days (user_id, day desc);

alter table public.login_days enable row level security;

drop policy if exists "Users manage their own login days" on public.login_days;
create policy "Users manage their own login days"
  on public.login_days for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;

-- ── Before you run this ─────────────────────────────────────────────────────
-- How many completions the delete above will remove, and from whom:
--
--   select lp.user_id, count(*) as losing
--     from public.lesson_progress lp
--    where not exists (
--      select 1 from public.quiz_scores qs
--       where qs.user_id = lp.user_id
--         and qs.lesson_id = lp.lesson_id
--         and qs.total > 0
--         and qs.score::numeric / qs.total >= 0.7)
--    group by lp.user_id
--    order by losing desc;
--
-- ── After ───────────────────────────────────────────────────────────────────
-- Every surviving row should be backed by a passing score and carry a source:
--
--   select source, count(*) from public.lesson_progress group by source;
