-- SUPERSEDED IN PART: the lesson_progress and quiz_scores policies below were
-- replaced by 004/005, which re-key those tables from user_email to auth uid.
-- Kept as the record of what was applied; do not re-run it after 005.
-- Row Level Security for profiles, lesson_progress, and quiz_scores.
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
--
-- Why this file exists: `updateProfile()` in src/lib/auth.js filters with
-- `.eq('id', user.id)`, and progress.py filters with `.eq("user_email", ...)`.
-- A filter is not a security boundary — it shapes the query the caller asked
-- for, it does not stop a different caller asking for something else. RLS is
-- the boundary, and it was previously unrecorded in the repo, so it could not
-- be reviewed or reproduced on a fresh project. Now it can.
--
-- Note on the backend: app/db.py builds its client from SUPABASE_KEY. If that
-- is the service_role key, it bypasses RLS entirely and app/auth.py's bearer
-- check is the only thing protecting those rows — which is why /api/execute
-- and every /api/progress route now require it. These policies matter for any
-- path that reaches the database with a *user* token (the browser client), and
-- as defence in depth if the backend key is ever downgraded to anon.

-- ── profiles ────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;

drop policy if exists "Profiles are readable by their owner" on public.profiles;
create policy "Profiles are readable by their owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users insert their own profile" on public.profiles;
create policy "Users insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Deliberately no DELETE policy: profile rows are removed by the
-- `on delete cascade` from auth.users, not by the client.

-- ── lesson_progress ─────────────────────────────────────────────────────────
-- These tables key on user_email rather than user_id, so the policy has to
-- read the email claim out of the JWT to match.
alter table public.lesson_progress enable row level security;

drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
create policy "Users manage their own lesson progress"
  on public.lesson_progress for all
  using (auth.jwt() ->> 'email' = user_email)
  with check (auth.jwt() ->> 'email' = user_email);

-- ── quiz_scores ─────────────────────────────────────────────────────────────
alter table public.quiz_scores enable row level security;

drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
create policy "Users manage their own quiz scores"
  on public.quiz_scores for all
  using (auth.jwt() ->> 'email' = user_email)
  with check (auth.jwt() ->> 'email' = user_email);

-- ── Verify ──────────────────────────────────────────────────────────────────
-- Every row below must show rowsecurity = true.
--   select tablename, rowsecurity
--   from pg_tables
--   where schemaname = 'public'
--     and tablename in ('profiles', 'lesson_progress', 'quiz_scores', 'notebook_notes');
