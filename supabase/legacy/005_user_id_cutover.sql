-- Re-key to auth uid, phase 2 of 2: drop user_email.
--
-- Run this ONLY after 004 has run AND the backend that writes user_id is live.
-- Between the two, both columns are maintained and either backend works; after
-- this, a backend still writing user_email fails on every insert.
--
-- This is the destructive half. It is written as a single transaction so a
-- failed guard leaves the schema exactly as 004 left it, rather than half
-- converted.

begin;

-- ── Guard: no orphans ───────────────────────────────────────────────────────
-- A null user_id here is a row whose email matched no account. Adding NOT NULL
-- would fail on it anyway, with a message that names the constraint rather than
-- the problem. Fail deliberately instead, and say how many and where — silently
-- deleting someone's saved snippets because their address changed is exactly
-- the failure this whole migration exists to prevent.
do $$
declare
  orphans int;
begin
  select (select count(*) from public.lesson_progress where user_id is null)
       + (select count(*) from public.quiz_scores     where user_id is null)
       + (select count(*) from public.saved_code      where user_id is null)
    into orphans;

  if orphans > 0 then
    raise exception
      'Aborting: % row(s) still have a null user_id. Their user_email matches no '
      'account in auth.users. Inspect them with the queries at the bottom of '
      '004_user_id_backfill.sql, then either point them at the right account or '
      'delete them, and re-run this migration.', orphans;
  end if;
end $$;

-- ── Drop the transitional policies first ────────────────────────────────────
-- 004's policies read user_email, so Postgres refuses to drop that column
-- while they exist ("cannot drop column ... because other objects depend on
-- it"). They have to go before the columns, not after — the uid-only
-- replacements are created at the foot of this file.
drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
drop policy if exists "Users manage their own saved code" on public.saved_code;

-- ── lesson_progress ─────────────────────────────────────────────────────────
alter table public.lesson_progress alter column user_id set not null;

-- Replace the partial index from 004 with a real constraint. ON CONFLICT can
-- use a partial index, but only when the statement repeats the same WHERE
-- clause — a detail the ORM call in routes/progress.py has no way to express.
drop index if exists public.lesson_progress_user_id_lesson_id_key;
alter table public.lesson_progress
  add constraint lesson_progress_user_id_lesson_id_key unique (user_id, lesson_id);

-- Dropping the column takes the old (user_email, lesson_id) unique constraint
-- with it, which is why the new one is created first.
alter table public.lesson_progress drop column user_email;

-- ── quiz_scores ─────────────────────────────────────────────────────────────
alter table public.quiz_scores alter column user_id set not null;
alter table public.quiz_scores drop column user_email;

-- ── saved_code ──────────────────────────────────────────────────────────────
alter table public.saved_code alter column user_id set not null;
alter table public.saved_code drop column user_email;

-- ── RLS: uid only ───────────────────────────────────────────────────────────
-- auth.uid() reads the `sub` claim, which is present on every session token.
-- The email branch from 004 is dropped here rather than left as a harmless
-- extra: user_email no longer exists, so the policy would not even compile.
drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
create policy "Users manage their own lesson progress"
  on public.lesson_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
create policy "Users manage their own quiz scores"
  on public.quiz_scores for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own saved code" on public.saved_code;
create policy "Users manage their own saved code"
  on public.saved_code for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;

-- ── Verify ──────────────────────────────────────────────────────────────────
-- No user_email column should remain, and every table should still have RLS on.
--   select table_name, column_name
--   from information_schema.columns
--   where table_schema = 'public' and column_name in ('user_email', 'user_id')
--   order by table_name;
--
--   select tablename, rowsecurity from pg_tables
--   where schemaname = 'public'
--     and tablename in ('lesson_progress', 'quiz_scores', 'saved_code');
