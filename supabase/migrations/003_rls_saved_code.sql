-- SUPERSEDED: this policy was replaced by 004/005, which re-key saved_code from
-- user_email to auth uid. Kept as the record of what was applied; do not re-run
-- it after 005 (user_email no longer exists, so it would not compile).
-- Row Level Security for saved_code.
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
--
-- Why this file exists: saved_code was the one user-owned table left out of
-- 002_rls_profiles_progress.sql. Until now the only thing scoping a snippet to
-- its owner was the filter in app/routes/saved_code.py — and PUT /api/code/{id}
-- and DELETE /api/code/{id} had neither that filter nor an auth check, so any
-- caller who knew a snippet id could rewrite or delete it. The routes are fixed;
-- this is the boundary that would have contained the bug regardless.
--
-- Same caveat as 002: app/db.py builds its client from SUPABASE_KEY. If that is
-- the service_role key it bypasses RLS, and the route's auth check plus its
-- `.eq("user_email", ...)` filter are what protect these rows. This policy is
-- what protects them on any path reaching the database with a *user* token, and
-- is defence in depth if the backend key is ever downgraded to anon.

-- saved_code keys on user_email rather than user_id (matching lesson_progress
-- and quiz_scores), so the policy reads the email claim out of the JWT.
alter table public.saved_code enable row level security;

drop policy if exists "Users manage their own saved code" on public.saved_code;
create policy "Users manage their own saved code"
  on public.saved_code for all
  using (auth.jwt() ->> 'email' = user_email)
  with check (auth.jwt() ->> 'email' = user_email);

-- ── Verify ──────────────────────────────────────────────────────────────────
-- Must show rowsecurity = true.
--   select tablename, rowsecurity
--   from pg_tables
--   where schemaname = 'public' and tablename = 'saved_code';
