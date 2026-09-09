-- Re-key lesson_progress, quiz_scores and saved_code from email to auth uid.
-- Phase 1 of 2. Run this one in the Supabase SQL editor BEFORE deploying the
-- matching backend; run 005 only AFTER that deploy is live.
--
-- Why: an email address is mutable. Supabase lets a user change theirs, and
-- `auth.users.email` is also nullable for phone/OAuth-only identities. The
-- moment an email changes, every row keyed to the old one is orphaned — the
-- user silently loses their lesson progress, their quiz history and their saved
-- snippets, with no error anywhere and no way to find the rows again. auth.uid()
-- is immutable for the life of the account, which is the property a join key
-- needs. It also gives us a real foreign key, so deleting an account actually
-- removes its data instead of leaving it behind under a dead address.
--
-- Why two phases: the running backend writes user_email. Dropping that column
-- in the same step as adding user_id would break every write between the SQL
-- running and the new backend deploying. So this phase only *adds* — the old
-- column keeps working, old and new backends can both write, and nothing is
-- destroyed. 005 does the removal once the new backend owns the traffic.

-- ── lesson_progress ─────────────────────────────────────────────────────────
alter table public.lesson_progress
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

update public.lesson_progress t
   set user_id = u.id
  from auth.users u
 where t.user_id is null
   and u.email is not null
   -- Postgres stores the address as given; Supabase treats it case-insensitively
   -- at sign-in, so a row written as User@x.com must still match user@x.com.
   and lower(u.email) = lower(t.user_email);

-- The upsert in routes/progress.py needs a unique constraint to name in its
-- ON CONFLICT clause. Partial (user_id is not null) so it can be created now,
-- while un-backfilled rows may still exist; 005 replaces it with a plain one
-- once the column is NOT NULL.
create unique index if not exists lesson_progress_user_id_lesson_id_key
  on public.lesson_progress (user_id, lesson_id)
  where user_id is not null;

-- ── quiz_scores ─────────────────────────────────────────────────────────────
alter table public.quiz_scores
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

update public.quiz_scores t
   set user_id = u.id
  from auth.users u
 where t.user_id is null
   and u.email is not null
   and lower(u.email) = lower(t.user_email);

create index if not exists quiz_scores_user_id_idx on public.quiz_scores (user_id);

-- ── saved_code ──────────────────────────────────────────────────────────────
alter table public.saved_code
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

update public.saved_code t
   set user_id = u.id
  from auth.users u
 where t.user_id is null
   and u.email is not null
   and lower(u.email) = lower(t.user_email);

create index if not exists saved_code_user_id_idx on public.saved_code (user_id);

-- ── Transitional RLS ────────────────────────────────────────────────────────
-- Both keys are accepted for the duration of the rollout, so a row written by
-- the old backend (user_email only) and one written by the new backend
-- (user_id only) are each visible to their owner. 005 narrows these to user_id
-- alone — leaving them here would keep the email path as a live authorization
-- route long after the column stops being maintained.
drop policy if exists "Users manage their own lesson progress" on public.lesson_progress;
create policy "Users manage their own lesson progress"
  on public.lesson_progress for all
  using (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email)
  with check (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email);

drop policy if exists "Users manage their own quiz scores" on public.quiz_scores;
create policy "Users manage their own quiz scores"
  on public.quiz_scores for all
  using (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email)
  with check (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email);

drop policy if exists "Users manage their own saved code" on public.saved_code;
create policy "Users manage their own saved code"
  on public.saved_code for all
  using (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email)
  with check (auth.uid() = user_id or auth.jwt() ->> 'email' = user_email);

-- ── Verify before deploying ─────────────────────────────────────────────────
-- Every count below must be 0. A non-zero count is a row whose user_email has
-- no matching account — a deleted user, or an address changed before this
-- migration existed. 005 refuses to run while any remain, so decide what they
-- are and either fix or delete them; do not let 005 discover them for you.
--
--   select 'lesson_progress' as tbl, count(*) from public.lesson_progress where user_id is null
--   union all
--   select 'quiz_scores', count(*) from public.quiz_scores where user_id is null
--   union all
--   select 'saved_code', count(*) from public.saved_code where user_id is null;
--
-- To see who they belong to:
--   select distinct user_email from public.saved_code where user_id is null;
