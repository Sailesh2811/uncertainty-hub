-- ═══════════════════════════════════════════════════════════════════════════
-- PENDING MIGRATIONS — run once, top to bottom, in the Supabase SQL editor.
--
-- The live project (ijvdvtdcyanoroeysaxt) is at migration 004. This file is
-- 005 → 006 → 001 concatenated in the order they must be applied, with the
-- explanatory prose stripped; read the numbered files for the reasoning.
--
-- Verified before writing this:
--   * 004 ran and backfilled completely — 0 rows with a null user_id in
--     lesson_progress (76), quiz_scores (20) or saved_code (0). 005's guard
--     will pass.
--   * A snapshot of all four user tables is in
--     supabase/backups/pre_005_006_snapshot.json.
--
-- DESTRUCTIVE: section 2 deletes 67 of the 76 lesson_progress rows — every
-- completion not backed by a quiz score of >= 70%, i.e. everything left over
-- from the old "opened once == complete" behaviour. 9 rows survive.
--
-- Each section is its own transaction. If one fails, the ones before it stay
-- applied and you can resume from the failure.
-- ═══════════════════════════════════════════════════════════════════════════


-- ───────────────────────────────────────────────────────────────────────────
-- SECTION 1 — 005_user_id_cutover.sql: drop user_email, key on auth uid only.
-- ───────────────────────────────────────────────────────────────────────────
begin;

do $$
declare orphans int;
begin
  select (select count(*) from public.lesson_progress where user_id is null)
       + (select count(*) from public.quiz_scores     where user_id is null)
       + (select count(*) from public.saved_code      where user_id is null)
    into orphans;
  if orphans > 0 then
    raise exception
      'Aborting: % row(s) still have a null user_id. See 004_user_id_backfill.sql.', orphans;
  end if;
end $$;

-- 004's policies read user_email, so they must be dropped before the column
-- can be. The uid-only replacements are created at the foot of this section.
drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
drop policy if exists "Users manage their own saved code" on public.saved_code;

alter table public.lesson_progress alter column user_id set not null;

drop index if exists public.lesson_progress_user_id_lesson_id_key;
alter table public.lesson_progress
  drop constraint if exists lesson_progress_user_id_lesson_id_key;
alter table public.lesson_progress
  add constraint lesson_progress_user_id_lesson_id_key unique (user_id, lesson_id);

alter table public.lesson_progress drop column if exists user_email;

alter table public.quiz_scores alter column user_id set not null;
alter table public.quiz_scores drop column if exists user_email;

alter table public.saved_code alter column user_id set not null;
alter table public.saved_code drop column if exists user_email;

drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
create policy "Users manage their own lesson progress"
  on public.lesson_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
create policy "Users manage their own quiz scores"
  on public.quiz_scores for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own saved code" on public.saved_code;
create policy "Users manage their own saved code"
  on public.saved_code for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

commit;


-- ───────────────────────────────────────────────────────────────────────────
-- SECTION 2 — 006_completion_rules_and_activity.sql
-- profiles.interests, lesson_progress.source, login_days.  DESTRUCTIVE.
-- ───────────────────────────────────────────────────────────────────────────
begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'lesson_progress'
       and column_name = 'user_id'
  ) then
    raise exception 'Aborting: lesson_progress.user_id missing. Run 004 first.';
  end if;
end $$;

alter table public.profiles
  add column if not exists interests text[] not null default '{}';

-- Postgres rejects a subquery inside a CHECK constraint, so the array walk
-- lives in an IMMUTABLE function the constraint calls. See migration 006.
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

alter table public.profiles drop constraint if exists profiles_interests_bounded;
alter table public.profiles
  add constraint profiles_interests_bounded
  check (public.interests_are_bounded(interests));

alter table public.lesson_progress add column if not exists source text;

alter table public.lesson_progress drop constraint if exists lesson_progress_source_check;
alter table public.lesson_progress
  add constraint lesson_progress_source_check check (source in ('quiz', 'explored'));

-- Drops every completion the new rule cannot justify (67 of 76 rows here).
delete from public.lesson_progress lp
 where not exists (
   select 1 from public.quiz_scores qs
    where qs.user_id = lp.user_id
      and qs.lesson_id = lp.lesson_id
      and qs.total > 0
      and qs.score::numeric / qs.total >= 0.7
 );

update public.lesson_progress lp
   set source = 'quiz',
       completed_at = coalesce(earned.first_pass, lp.completed_at)
  from (
    select qs.user_id, qs.lesson_id, min(qs.submitted_at) as first_pass
      from public.quiz_scores qs
     where qs.total > 0 and qs.score::numeric / qs.total >= 0.7
     group by qs.user_id, qs.lesson_id
  ) earned
 where earned.user_id = lp.user_id and earned.lesson_id = lp.lesson_id;

update public.lesson_progress set source = 'quiz' where source is null;

alter table public.lesson_progress alter column source set not null;

create table if not exists public.login_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null default (now() at time zone 'utc')::date,
  primary key (user_id, day)
);

create index if not exists login_days_user_day_idx
  on public.login_days (user_id, day desc);

alter table public.login_days enable row level security;

drop policy if exists "Users manage their own login days" on public.login_days;
create policy "Users manage their own login days"
  on public.login_days for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

commit;


-- ───────────────────────────────────────────────────────────────────────────
-- SECTION 3 — 001_notebook_notes.sql: research notebook cloud sync.
-- Never applied; the table does not exist, so notebook sync has always been
-- local-only with a console warning.
-- ───────────────────────────────────────────────────────────────────────────
begin;

create table if not exists public.notebook_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled note',
  content jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  folder text not null default 'General',
  pinned boolean not null default false,
  template_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notebook_notes_user_id_idx on public.notebook_notes(user_id);

alter table public.notebook_notes enable row level security;

drop policy if exists "Users manage their own notes" on public.notebook_notes;
create policy "Users manage their own notes"
  on public.notebook_notes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

commit;


-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFY — the first query should return zero rows, the second should list
-- all six tables with rowsecurity = true.
--
--   select table_name, column_name
--     from information_schema.columns
--    where table_schema = 'public' and column_name = 'user_email';
--
--   select tablename, rowsecurity from pg_tables
--    where schemaname = 'public'
--      and tablename in ('profiles','lesson_progress','quiz_scores',
--                        'saved_code','login_days','notebook_notes');
--
--   select source, count(*) from public.lesson_progress group by source;
-- ═══════════════════════════════════════════════════════════════════════════
