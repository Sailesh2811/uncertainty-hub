-- ═══════════════════════════════════════════════════════════════════════════
-- 0018 — rows that decide a certificate are the server's; suspension holds.
--
-- Two holes, one migration.
--
-- 1. Server-owned progress. lesson_progress, quiz_scores, project_progress,
--    review_items and login_days were created with a "for all" policy, so a
--    signed-in user could write them straight through PostgREST with their
--    own token and skip the API: insert a completion for every lesson (which
--    finishes every course certificate and opens the programme one), insert
--    passing quiz scores, mark a locked project done, set every review streak
--    to 2 (the certificate's mastery requirement), or invent a year of login
--    days for the streak badges. The browser never writes any of them (the
--    notebook and profile are its only direct writes), so each loses its
--    insert, update and delete for users and keeps its select. The API writes
--    them as service_role, with the uid from the verified token in every row:
--    routes/progress.py (lesson_progress, quiz_scores), routes/projects.py
--    (project_progress), routes/review.py (review_items), routes/activity.py
--    (login_days). Admin read policies from 0008 are untouched.
--
--    challenge_attempts and assessment_attempts keep their write policy: they
--    are graded in the browser by design (0007), so the API route takes the
--    same client verdict a direct write would, and locking the table would
--    only move the trust, not remove it.
--
-- 2. Suspension. 0008 blocked a suspended account at sign-in, in the admin
--    guard and in is_admin(), but its token kept working against PostgREST
--    until it expired, and the notebook writes there directly. is_active()
--    says whether the caller's own account is not suspended, and a
--    RESTRICTIVE policy per write command on every table a user can still
--    write ANDs it with the existing permissive policies, so no table's own
--    policy had to be rewritten. The API checks the same column on each
--    request (app/auth.py), so service_role writes are covered too.
--    is_active() is SECURITY DEFINER for the same reason as is_admin(): it is
--    called from a policy on profiles and would otherwise recurse. An account
--    with no profile row counts as active; suspension is a row's state.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── 1. server-owned progress ──────────────────────────────────────────────

drop policy "Users manage their own lesson progress" on public.lesson_progress;
create policy "Users read their own lesson progress"
  on public.lesson_progress for select
  using (auth.uid() = user_id);

drop policy "Users manage their own quiz scores" on public.quiz_scores;
create policy "Users read their own quiz scores"
  on public.quiz_scores for select
  using (auth.uid() = user_id);

drop policy "Users manage their own project progress" on public.project_progress;
create policy "Users read their own project progress"
  on public.project_progress for select
  using (auth.uid() = user_id);

drop policy "Users manage their own review items" on public.review_items;
create policy "Users read their own review items"
  on public.review_items for select
  using (auth.uid() = user_id);

drop policy "Users manage their own login days" on public.login_days;
create policy "Users read their own login days"
  on public.login_days for select
  using (auth.uid() = user_id);

comment on table public.review_items is
  'Spaced-retrieval schedule, one row per completed-lesson quiz question. Read by the certificate; written only by /api/review as service_role (0018).';

-- ── 2. suspension reaches every write ─────────────────────────────────────

create or replace function public.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select not exists (
    select 1
      from public.profiles p
     where p.id = (select auth.uid())
       and p.suspended_at is not null
  );
$fn$;

comment on function public.is_active() is
  'False when the calling account is suspended. Used by the restrictive write policies of 0018.';

revoke all on function public.is_active() from public, anon;
grant execute on function public.is_active() to authenticated;

do $do$
declare
  t text;
  tables text[] := array[
    'public.profiles',
    'public.saved_code',
    'public.saved_circuits',
    'public.notebook_notes',
    'public.notebook_note_versions',
    'public.notebook_shares',
    'public.bookmarks',
    'public.assessment_attempts',
    'public.challenge_attempts',
    'storage.objects'
  ];
begin
  foreach t in array tables loop
    execute format(
      'create policy "Suspended accounts cannot insert" on %s as restrictive for insert to authenticated with check (public.is_active())', t);
    execute format(
      'create policy "Suspended accounts cannot update" on %s as restrictive for update to authenticated using (public.is_active()) with check (public.is_active())', t);
    execute format(
      'create policy "Suspended accounts cannot delete" on %s as restrictive for delete to authenticated using (public.is_active())', t);
  end loop;
end
$do$;

commit;
