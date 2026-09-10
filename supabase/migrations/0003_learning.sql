-- ═══════════════════════════════════════════════════════════════════════════
-- 0003 — learning: what the user has done with the curriculum.
--
--   lesson_progress   one row per completed lesson
--   quiz_scores       one row per knowledge-check attempt, passing or not
--   project_progress  one row per project the user has opened  (new)
--
-- WHAT CHANGED FROM THE OLD SCHEMA
--   * lesson_progress and quiz_scores had no CREATE TABLE in the repo either.
--     Their real shape had to be reconstructed from the SELECT lists in
--     backend/app/routes/progress.py. It is declared here.
--   * lesson_progress carried a surrogate `id` and a separate unique index on
--     (user_id, lesson_id). The pair *is* the identity -- one completion per
--     lesson per user -- so it is the primary key now and the upsert targets it
--     directly instead of a named constraint the route had to know about.
--   * quiz_scores accepted score > total. The clamp existed only in Python, so
--     a caller reaching postgrest another way could store 99/10. Now a check
--     constraint refuses it, and `passed` is computed by the database.
--   * project_progress is new. Twenty-four projects shipped with no persistence
--     at all: closing the tab lost the work, and the dashboard could not count
--     a project towards anything.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── lesson_progress ────────────────────────────────────────────────────────
-- A completion, and nothing else. Opening a lesson does not write here; that
-- used to be the rule, and it meant the dashboard counted lessons glanced at.
--
-- `source` records which of the two completion rules applied, because they are
-- genuinely different achievements and the UI says so:
--   quiz     — tracks 1-3, scored >= the pass mark on the knowledge check.
--   explored — research track, which has no quiz, read to the end.
create table public.lesson_progress (
  user_id   uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,

  source       text        not null,
  completed_at timestamptz not null default now(),

  primary key (user_id, lesson_id),

  constraint lesson_progress_lesson_id_shape check (public.is_content_id(lesson_id)),
  constraint lesson_progress_source_known    check (source in ('quiz', 'explored'))
);

comment on table public.lesson_progress is
  'One row per lesson a user has completed. Written only by the API, which decides completion; never by the client directly.';

-- The dashboard reads one user's completions newest first; that is this index,
-- and the primary key already covers the (user_id, lesson_id) point lookup.
create index lesson_progress_user_completed_idx
  on public.lesson_progress (user_id, completed_at desc);

alter table public.lesson_progress enable row level security;

create policy "Users manage their own lesson progress"
  on public.lesson_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── quiz_scores ────────────────────────────────────────────────────────────
-- Every attempt, passing or not. The dashboard shows the best of them, and a
-- history of near-misses is the useful signal for the learner -- so this is
-- append-only in practice and deliberately not keyed by (user_id, lesson_id).
create table public.quiz_scores (
  id bigint generated always as identity primary key,

  user_id   uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,

  score int not null,
  total int not null,

  -- Computed here, not in the caller. The pass mark is duplicated in
  -- backend/app/routes/progress.py (PASS_MARK) because the API has to answer
  -- "did I pass?" in the same response that records the attempt, and it cannot
  -- read a generated column it has not inserted yet. If you change one, change
  -- both: this copy is what every historical row and the user_stats view in
  -- 0006 are measured against.
  passed boolean generated always as ((score::numeric / total) >= 0.70) stored,

  submitted_at timestamptz not null default now(),

  constraint quiz_scores_lesson_id_shape check (public.is_content_id(lesson_id)),
  constraint quiz_scores_total_positive  check (total > 0 and total <= 1000),
  -- score <= total is the constraint that matters. Without it a single request
  -- with score 100 total 1 passes any lesson, whatever the client-side clamp
  -- happens to do that week.
  constraint quiz_scores_score_in_range  check (score >= 0 and score <= total)
);

comment on table public.quiz_scores is
  'One row per knowledge-check attempt. Append-only; `passed` is computed by the database against the 0.70 pass mark.';

-- "This user's attempts at this lesson, newest first" is the only shape the
-- app asks for, and it is also the query the dashboard's per-lesson best
-- reduces over.
create index quiz_scores_user_lesson_idx
  on public.quiz_scores (user_id, lesson_id, submitted_at desc);

alter table public.quiz_scores enable row level security;

create policy "Users manage their own quiz scores"
  on public.quiz_scores for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── project_progress ───────────────────────────────────────────────────────
-- A project is not a lesson: it has no quiz, it is worked in an editor over
-- more than one sitting, and its brief is a sequence of validated steps. So
-- this table is a working state, not just a completion stamp -- which is also
-- why it is the one table here that is updated rather than appended to.
--
-- `code` is the editor buffer, so the user can close the tab and come back to
-- what they had. It is bounded hard: this is a resume point, not a file store,
-- and the Research Notebook is where anything longer belongs.
create table public.project_progress (
  user_id      uuid not null references auth.users(id) on delete cascade,
  project_slug text not null,

  status text not null default 'in_progress',

  -- Which brief steps have been validated. A text[] rather than a child table
  -- for the same reason as profiles.interests: it is short, unordered, read
  -- only as a whole, and its vocabulary lives in the brief module in the repo.
  completed_steps text[] not null default '{}',

  code text,

  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  updated_at   timestamptz not null default now(),

  primary key (user_id, project_slug),

  constraint project_progress_slug_shape  check (public.is_content_id(project_slug)),
  constraint project_progress_status_known
    check (status in ('in_progress', 'completed')),
  -- The status and the timestamp are one fact stored twice, so the table
  -- refuses to hold them in disagreement. Without this, a "completed" row with
  -- a null completed_at sorts as if it never happened.
  constraint project_progress_completed_at_matches_status
    check ((status = 'completed') = (completed_at is not null)),
  constraint project_progress_steps_bounded
    check (public.text_array_bounded(completed_steps, 100, 80)),
  constraint project_progress_code_len
    check (code is null or length(code) <= 200000)
);

comment on table public.project_progress is
  'One row per project a user has opened: validated steps, the editor buffer to resume from, and whether it is finished.';

create index project_progress_user_updated_idx
  on public.project_progress (user_id, updated_at desc);

create trigger trg_project_progress_updated_at
  before update on public.project_progress
  for each row execute function public.touch_updated_at();

alter table public.project_progress enable row level security;

create policy "Users manage their own project progress"
  on public.project_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;
