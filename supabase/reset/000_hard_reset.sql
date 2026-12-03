-- ═══════════════════════════════════════════════════════════════════════════
-- HARD RESET — destroys every row and every object this application owns.
--
-- Run this ONCE, before the 0001-0006 baseline, when you want the project back
-- to the state a brand-new Supabase project would be in. After it, run the
-- files in ../migrations/ in numeric order.
--
-- WHAT IT DESTROYS
--   * every table, view, function and trigger in `public` that this app made,
--     and therefore every row of application data
--   * the storage policies for the notebook-assets bucket
--
-- WHAT IT CANNOT DESTROY, SO YOU MUST DO FIRST
--   * the files in the notebook-assets bucket. Supabase forbids deleting them
--     from SQL; run `node supabase/reset/empty-storage.mjs` before this file.
--     See section 1.
--
-- WHAT IT LEAVES ALONE
--   * ACCOUNTS. auth.users is untouched -- everyone stays signed up and can log
--     back in, they simply start from zero progress. Deleting accounts is
--     opt-in, in 001_delete_all_accounts.sql.
--   * Supabase's own schemas (auth, storage, realtime, extensions).
--   * project settings: providers, redirect URLs, SMTP, API keys. Those live
--     in the dashboard, not in SQL, and are not reset here.
--
-- There is no undo. If any of this data still matters, export it first.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── 1. storage ─────────────────────────────────────────────────────────────
-- FILES ARE NOT DELETED HERE. Run this first, from the repo root:
--
--     node supabase/reset/empty-storage.mjs
--
-- Supabase guards its storage tables with a `storage.protect_delete()` trigger,
-- so `delete from storage.objects` does not work and is not meant to:
--
--     ERROR: 42501: Direct deletion from storage tables is not allowed.
--            Use the Storage API instead.
--
-- The guard is right. A row in storage.objects is the database's *record* of a
-- file that also exists in object storage; deleting the row alone orphans the
-- file permanently, with nothing left pointing at it to clean up later. The
-- Storage API removes both halves, which is what the script above uses.
--
-- If you would rather do it by hand: Dashboard -> Storage -> notebook-assets ->
-- delete the bucket. The UI empties it for you.
--
-- Everything below this line is safe to run whether or not the bucket is gone.

-- The storage policies are attached to storage.objects, which we must not
-- drop, so they are removed by name. Names must match 0005_notebook.sql and
-- legacy/008_notebook_assets.sql; a policy left behind would silently keep
-- granting after the rebuild. Dropping a policy is DDL, not a delete, so the
-- protect_delete trigger has nothing to say about it.
drop policy if exists "Notebook assets are publicly readable" on storage.objects;
drop policy if exists "Users upload notebook assets under their own prefix" on storage.objects;
drop policy if exists "Users update their own notebook assets" on storage.objects;
drop policy if exists "Users delete their own notebook assets" on storage.objects;
-- 0023_project_submissions.sql
drop policy if exists "Users read their own project files" on storage.objects;
drop policy if exists "Admins read every project file" on storage.objects;
drop policy if exists "Users upload project files under their own prefix" on storage.objects;
drop policy if exists "Users delete their own project files" on storage.objects;

-- ── 2. the public schema ───────────────────────────────────────────────────
-- Dropping and recreating the schema is the only reliable way to be sure
-- nothing survives. Naming every object individually means anything created by
-- hand in the SQL editor over the last year -- and there was a lot of that;
-- four of the original tables never had a CREATE TABLE in the repo at all --
-- would quietly persist and drift again.
--
-- CASCADE also removes the triggers this app put on auth.users, because they
-- depend on functions that live in public.
drop schema if exists public cascade;
create schema public;

-- Restore the grants a stock Supabase project ships with. Without these the
-- API roles cannot see the schema at all and every request 500s.
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;

alter default privileges in schema public
  grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to postgres, anon, authenticated, service_role;

commit;

-- ── 3. accounts ────────────────────────────────────────────────────────────
-- NOT DELETED HERE. Accounts are the one thing in this reset that a real user
-- would notice losing: dropping them signs everyone out permanently and makes
-- them register again, and unlike app data there is no way to earn it back.
--
-- So it is a separate, opt-in file: 001_delete_all_accounts.sql. Run it only if
-- you actually want a clean slate of identities too.
--
-- Whichever you choose, 0002_identity.sql handles it: it creates a profile for
-- every account that survives, so keeping accounts does not leave 26 users with
-- no profile row.

-- ── verify ─────────────────────────────────────────────────────────────────
-- All three should return 0. (auth.users is deliberately NOT zero here.)
--
--   select count(*) from storage.buckets where id = 'notebook-assets';
--   select count(*) from pg_tables where schemaname = 'public';
--   select count(*) from pg_policies where schemaname = 'storage'
--     and policyname like '%notebook asset%';
--
-- The bucket count is 0 only if empty-storage.mjs ran. If it is 1, the files
-- are still there; 0005 will upsert the bucket's settings back into line, but
-- the old images survive under their existing URLs.
--
-- Then run ../migrations/0001_foundation.sql onward, in order.
