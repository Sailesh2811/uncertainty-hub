-- ═══════════════════════════════════════════════════════════════════════════
-- 0009 — contests: an invited, timed, server-graded assessment.
--
--   contests          one row per contest, with its window and its rules
--   contest_invites   who is allowed in, named by email address
--   contest_sessions  one attempt per invited participant, graded by the server
--
-- WHY THIS IS NOT `assessment_attempts` WITH A TIMER
-- -------------------------------------------------
-- 0007 says of assessment_attempts: "`score`/`passed` are trusted from the
-- request ... because grading already happened client-side against content
-- that ships with the build, not against anything secret." That is a fine
-- trade for practice. It is the wrong trade for a contest, where the score
-- decides a ranking: a participant who can edit their own JavaScript can post
-- any score they like, and nothing in the schema would know.
--
-- So contest_sessions is written by exactly one caller, the API acting as
-- service_role, and there is deliberately NO insert or update policy on it for
-- anyone else. A participant may SELECT their own row and nothing more. This is
-- the same reasoning `user_achievements` (0006) is built on and the second
-- justified caller of `service_db()` in the codebase: a client that could write
-- here could award itself the contest.
--
-- The answer key never reaches the browser during a contest either. It lives in
-- backend/content/assessments/*.json, the API serves a stripped copy of each
-- question, and `contest_sessions.question_ids` records which questions that
-- participant was actually given so the grade can be recomputed from the same
-- set it was earned on.
--
-- WHY EMAIL IS THE INVITE KEY, WHEN NOTHING ELSE HERE USES EMAIL
-- -------------------------------------------------------------
-- 0001 is emphatic that rows are keyed by auth.uid() and never by email,
-- because an email can change and is null for phone- and OAuth-only identities.
-- That rule is about *ownership*, and it still holds: contest_sessions is keyed
-- by user_id like every other user-owned table here.
--
-- An invite is not ownership. It is an admin naming somebody who does not
-- necessarily have an account yet, and the only handle an admin has for that
-- person is the address they were given. So contest_invites carries an email,
-- and `user_id` on it is a cache filled in the first time that person actually
-- enters -- an answer to "who took this", not the key the invite is found by.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── the address of the calling user ────────────────────────────────────────
-- SECURITY DEFINER because auth.users is not readable by `authenticated`, and
-- the invite check below has to compare against the address the *auth system*
-- holds rather than profiles.email, which 0002 makes a display-only copy.
--
-- Lowercased here so every comparison against it is case-insensitive without
-- each call site remembering to fold. Returns null outside a request, which
-- makes `is_contest_participant()` false for a superuser session rather than
-- accidentally true.
create or replace function public.current_email()
returns text
language sql
stable
security definer
set search_path = ''
as $fn$
  select pg_catalog.lower(u.email)
    from auth.users u
   where u.id = (select auth.uid());
$fn$;

comment on function public.current_email() is
  'The calling user''s auth email, lowercased, or null. SECURITY DEFINER: auth.users is not readable by authenticated. For invite matching only, never as a join key.';

grant execute on function public.current_email() to authenticated;


-- ── contests ───────────────────────────────────────────────────────────────
-- `test_id` names a test in backend/content/assessments/. Shape check only, no
-- foreign key, for the same reason lesson_id has none (see 0001): the roster
-- lives in git, and a database that rejected an id the repo had not deployed
-- yet would make every content release a two-step deploy.
--
-- TWO CLOCKS, AND THEY ARE NOT THE SAME CLOCK.
--   * the contest window  [started_at, ends_at]  -- when the door is open
--   * the participant's own duration_minutes     -- how long they get once in
-- A participant who starts five minutes before the window shuts gets five
-- minutes, not the full duration: their session expiry is the earlier of the
-- two. Without that, the window would be advisory and a late starter would be
-- still answering long after the contest had closed.
create table public.contests (
  id   uuid primary key default gen_random_uuid(),
  slug text not null unique,

  title       text not null,
  description text,

  -- The test whose questions this contest draws from.
  test_id text not null,

  -- How long one participant gets, once they press Start.
  duration_minutes int not null,

  -- How many questions each participant is given. Null means every question in
  -- the test. A subset is only meaningful together with shuffle: drawing the
  -- first five of a fixed order for everybody is not a subset, it is a shorter
  -- test.
  question_count int,
  shuffle        boolean not null default true,

  -- The bar for `passed`. Defaults to the same 0.70 as quiz_scores and
  -- assessment_attempts, so "passed" means one thing across the app, but a
  -- contest is allowed to set its own.
  pass_mark numeric not null default 0.70,

  -- draft   -- being set up, invisible to participants
  -- live    -- the admin pressed Start; started_at and ends_at are set
  -- ended   -- closed, either by the clock or by the admin
  status text not null default 'draft',

  started_at timestamptz,
  ends_at    timestamptz,

  -- Results stay sealed until an admin releases them. A contest whose answers
  -- are visible the moment the first participant submits is a contest the
  -- second participant can look up.
  results_released_at timestamptz,

  -- SET NULL, not CASCADE. A contest is a record of what its participants
  -- did, and deleting the organiser's account must not delete everyone else's
  -- results with it.
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint contests_slug_shape      check (public.is_content_id(slug)),
  constraint contests_test_id_shape   check (public.is_content_id(test_id)),
  constraint contests_title_len       check (length(title) between 1 and 160),
  constraint contests_description_len check (description is null or length(description) <= 2000),
  constraint contests_duration_range  check (duration_minutes between 1 and 600),
  constraint contests_question_count  check (question_count is null or question_count between 1 and 200),
  constraint contests_pass_mark_range check (pass_mark > 0 and pass_mark <= 1),
  constraint contests_status_known    check (status in ('draft', 'live', 'ended')),
  -- A live contest has a window. A draft one must not, or "starts in 3 days"
  -- would be renderable for a contest that has never been started.
  constraint contests_live_has_window check (
    (status = 'draft' and started_at is null and ends_at is null)
    or (status in ('live', 'ended') and started_at is not null and ends_at is not null)
  ),
  constraint contests_window_ordered  check (ends_at is null or started_at is null or ends_at > started_at)
);

comment on table public.contests is
  'One timed, invite-only assessment. Grading is server-side; see contest_sessions.';
comment on column public.contests.status is
  'draft (invisible to participants) -> live (window open) -> ended. The window is [started_at, ends_at].';

create index contests_status_idx on public.contests (status, ends_at desc);

create trigger trg_contests_updated_at
  before update on public.contests
  for each row execute function public.touch_updated_at();


-- ── contest_invites ────────────────────────────────────────────────────────
-- The roster. Stored lowercased by the constraint below rather than by a
-- trigger, so a row that reached PostgREST without going through the API is
-- refused rather than silently made to match nothing.
create table public.contest_invites (
  id bigint generated always as identity primary key,

  contest_id uuid not null references public.contests(id) on delete cascade,
  email      text not null,

  -- Filled in the first time this person enters. A cache of "who turned out to
  -- be behind that address", never the key the invite is looked up by.
  user_id uuid references auth.users(id) on delete set null,

  invited_at timestamptz not null default now(),
  invited_by uuid references auth.users(id) on delete set null,

  constraint contest_invites_email_lower check (email = lower(email)),
  constraint contest_invites_email_shape check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint contest_invites_email_len   check (length(email) <= 254),
  unique (contest_id, email)
);

comment on table public.contest_invites is
  'Who may enter a contest, named by email address. `user_id` is resolved on first entry and is not the lookup key.';

-- (contest_id, email) is already indexed by the unique constraint. This one
-- serves the other direction: is_contest_participant() and the participant
-- policy look an invite up by address, across every contest.
create index contest_invites_email_idx on public.contest_invites (email);


-- ── may this caller enter this contest? ────────────────────────────────────
-- SECURITY DEFINER for the same reason current_email() is: it reads
-- contest_invites, and the SELECT policy on contest_invites is itself written
-- in terms of the caller's address. Running as the definer reads the row
-- directly and terminates instead of recursing.
create or replace function public.is_contest_participant(contest uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
      from public.contest_invites i
     where i.contest_id = contest
       and (
         i.user_id = (select auth.uid())
         or (public.current_email() is not null and i.email = public.current_email())
       )
  );
$fn$;

comment on function public.is_contest_participant(uuid) is
  'True when the calling user holds an invite to this contest, by uid or by their auth email.';

grant execute on function public.is_contest_participant(uuid) to authenticated;


-- ── contest_sessions ───────────────────────────────────────────────────────
-- One row per participant per contest. The unique constraint on
-- (contest_id, user_id) IS the attempt cap: a second Start finds the existing
-- row and resumes it, and cannot mint a fresh clock.
--
-- `question_ids` records the set and the order this participant was actually
-- given. Without it a re-grade after a shuffle would score their answers
-- against somebody else's paper.
create table public.contest_sessions (
  id uuid primary key default gen_random_uuid(),

  contest_id uuid not null references public.contests(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,

  question_ids text[] not null,

  started_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  submitted_at timestamptz,

  -- active     -- clock running
  -- submitted  -- the participant pressed Submit, or the server graded them out
  -- expired    -- the clock ran out with nothing submitted and nothing graded
  status text not null default 'active',

  -- Null until graded. Computed by the API against the server-side answer key,
  -- never accepted from the client.
  score  int,
  total  int,
  passed boolean,

  -- What the participant sent, kept for the review screen and for a dispute.
  answers jsonb,
  -- What the server made of it, per question: { [questionId]: { correct, ... } }.
  detail  jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (contest_id, user_id),

  constraint contest_sessions_status_known check (status in ('active', 'submitted', 'expired')),
  constraint contest_sessions_expiry_after_start check (expires_at > started_at),
  constraint contest_sessions_questions_bounded check (
    public.text_array_bounded(question_ids, 200, 80)
    and array_length(question_ids, 1) >= 1
  ),
  -- A graded row carries all three numbers or none of them. Half a grade would
  -- render as "0 / —" on the leaderboard and read as a zero.
  constraint contest_sessions_grade_complete check (
    (score is null and total is null and passed is null)
    or (score is not null and total is not null and passed is not null)
  ),
  constraint contest_sessions_score_in_range check (
    score is null or (score >= 0 and score <= total)
  ),
  constraint contest_sessions_submitted_has_time check (
    (status = 'submitted') = (submitted_at is not null)
  ),
  constraint contest_sessions_answers_size check (
    answers is null or pg_column_size(answers) <= 262144
  ),
  constraint contest_sessions_detail_size check (
    detail is null or pg_column_size(detail) <= 131072
  )
);

comment on table public.contest_sessions is
  'One attempt per participant per contest. Written only by the API as service_role: there is no insert or update policy, deliberately. See the header of 0009.';
comment on column public.contest_sessions.question_ids is
  'The questions this participant was given, in the order they were given. A re-grade reads this, not the test roster.';

create index contest_sessions_contest_idx on public.contest_sessions (contest_id, score desc nulls last, submitted_at);
create index contest_sessions_user_idx    on public.contest_sessions (user_id, created_at desc);

create trigger trg_contest_sessions_updated_at
  before update on public.contest_sessions
  for each row execute function public.touch_updated_at();


-- ═══════════════════════════════════════════════════════════════════════════
-- Policies.
--
-- The shape to notice: participants get SELECT and nothing else, on all three
-- tables. Every write in this feature goes through the API, which is the only
-- thing holding the answer key and the only thing that can honestly say what
-- time it is relative to a window.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.contests         enable row level security;
alter table public.contest_invites  enable row level security;
alter table public.contest_sessions enable row level security;

-- A draft contest is invisible to its own invitees: an admin setting one up
-- should not be publishing it by adding the first email address.
create policy "Participants read contests they are invited to"
  on public.contests for select
  using (status <> 'draft' and public.is_contest_participant(id));

create policy "Admins read every contest"
  on public.contests for select using (public.is_admin());

create policy "Admins manage contests"
  on public.contests for all
  using (public.is_admin())
  with check (public.is_admin());

-- A participant may see that *they* were invited, and cannot enumerate the
-- roster: the whole field list is filtered to their own row by this policy, so
-- a select of every column still returns one line.
create policy "Participants read their own invite"
  on public.contest_invites for select
  using (
    user_id = (select auth.uid())
    or (public.current_email() is not null and email = public.current_email())
  );

create policy "Admins manage contest invites"
  on public.contest_invites for all
  using (public.is_admin())
  with check (public.is_admin());

-- Read only. There is no matching insert or update policy and that is the
-- design, not an omission.
create policy "Participants read their own contest session"
  on public.contest_sessions for select
  using (user_id = (select auth.uid()));

create policy "Admins read every contest session"
  on public.contest_sessions for select using (public.is_admin());

-- ═══════════════════════════════════════════════════════════════════════════
-- The leaderboard.
--
-- THIS IS THE ONE VIEW IN THE SCHEMA THAT IS NOT security_invoker, and the
-- exception needs its reason written down.
--
-- Every other view here (user_stats, the four admin_* reports) runs as whoever
-- selects from it, so the policies decide what it sees. That works because each
-- of those answers a question about the caller's own rows or about a platform
-- an admin may already read.
--
-- A leaderboard is neither. It is a question about *other people's* rows that
-- every invited participant is entitled to an answer to -- but only the rank
-- and the score, never the answers, never who. There is no RLS policy that says
-- "these seven columns, yes; those two, no", because a policy filters rows and
-- not columns. A view does exactly that: it names the columns, and running as
-- its owner is what lets it see rows the caller's own policy would hide.
--
-- The gating therefore lives in the WHERE clause, and it is doing the work a
-- policy would otherwise do -- read it as one:
--   * the caller must hold an invite to that contest, and
--   * the contest's results must have been released by an admin.
-- A contest still being taken returns nothing at all, to nobody.
--
-- user_id is here because the runner has to mark which row is yours. It is an
-- opaque uuid: profiles is not joined, so a participant learns their own
-- position and everyone else's score, and no names.
-- ═══════════════════════════════════════════════════════════════════════════
create or replace view public.contest_leaderboard as
  select s.contest_id,
         s.user_id,
         s.score,
         s.total,
         s.passed,
         s.status,
         s.started_at,
         s.submitted_at
    from public.contest_sessions s
    join public.contests c on c.id = s.contest_id
   where c.results_released_at is not null
     and (public.is_admin() or public.is_contest_participant(s.contest_id));

comment on view public.contest_leaderboard is
  'Rank-and-score rows for a released contest, visible to its invitees. Runs as its owner on purpose: see the header above it in 0009.';

-- Default privileges (000_hard_reset) grant ALL on every new relation to anon
-- and authenticated, views included. A join view is not auto-updatable, so the
-- writes would fail anyway, but a view that runs as its owner is the one place
-- in this schema where "it would fail anyway" is not a good enough answer.
-- Read-only, and only for signed-in callers.
revoke all on public.contest_leaderboard from anon, authenticated;
grant select on public.contest_leaderboard to authenticated;

commit;
