-- ═══════════════════════════════════════════════════════════════════════════
-- 0007 — assessment: attempts at a curated test or a single-question challenge.
--
--   assessment_attempts   one row per test attempt, passing or not
--   challenge_attempts    one row per challenge attempt, scored 0..1
--
-- Both mirror quiz_scores (0003_learning.sql) rather than saved_circuits: a
-- test or challenge is not a document to overwrite, it is an event to log, and
-- the useful signal for the learner is the history of attempts, not just the
-- latest one. So both tables are append-only in practice, keyed by a
-- surrogate id rather than (user_id, content_id).
--
-- Content lives in frontend/src/lib/assessment/ (tests.js, hardwareChallenges.js),
-- the same as every other content roster in this schema — see the note above
-- is_content_id() in 0001_foundation.sql. No FK, shape check only.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── assessment_attempts ────────────────────────────────────────────────────
-- One row per attempt at a multi-question test. `answers` is kept for review
-- ("what did I actually pick") but is not what `score`/`passed` are computed
-- from — those are trusted from the request the same way quiz_scores trusts
-- score/total, because grading already happened client-side against content
-- that ships with the build, not against anything secret.
create table public.assessment_attempts (
  id bigint generated always as identity primary key,

  user_id uuid not null references auth.users(id) on delete cascade,
  test_id text not null,

  score int not null,
  total int not null,

  -- Mirrors quiz_scores' pass mark. Assessment tests use the same 0.70 bar as
  -- a knowledge check so "passed" means one thing across the app.
  passed boolean generated always as ((score::numeric / total) >= 0.70) stored,

  -- Per-question answers, for a review screen later. Bounded well past any
  -- real test's question count so a malformed body cannot use the row as a
  -- blob store.
  answers jsonb,

  submitted_at timestamptz not null default now(),

  constraint assessment_attempts_test_id_shape check (public.is_content_id(test_id)),
  constraint assessment_attempts_total_positive check (total > 0 and total <= 200),
  constraint assessment_attempts_score_in_range check (score >= 0 and score <= total),
  constraint assessment_attempts_answers_size check (
    answers is null or pg_column_size(answers) <= 65536
  )
);

comment on table public.assessment_attempts is
  'One row per test attempt. Append-only; `passed` is computed by the database against the 0.70 pass mark, same as quiz_scores.';

create index assessment_attempts_user_test_idx
  on public.assessment_attempts (user_id, test_id, submitted_at desc);

alter table public.assessment_attempts enable row level security;

create policy "Users manage their own assessment attempts"
  on public.assessment_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── challenge_attempts ─────────────────────────────────────────────────────
-- A challenge is single-question and scored continuously (fidelity for a
-- circuit, a pass/fail for code, a quality fraction for a hardware stack), not
-- as score/total like a test — so this table carries one `score` in [0, 1]
-- rather than a pair of integers.
create table public.challenge_attempts (
  id bigint generated always as identity primary key,

  user_id      uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null,
  challenge_type text not null,

  -- 0..1: fidelity for a circuit challenge, 1/0 for a code challenge's tests
  -- passing, quality fraction for a hardware stack.
  score  numeric not null,
  passed boolean not null,

  submitted_at timestamptz not null default now(),

  constraint challenge_attempts_id_shape check (public.is_content_id(challenge_id)),
  constraint challenge_attempts_type_known check (challenge_type in ('circuit', 'code', 'hardware')),
  constraint challenge_attempts_score_range check (score >= 0 and score <= 1)
);

comment on table public.challenge_attempts is
  'One row per challenge attempt (circuit, code or hardware-stack). Append-only; score is a 0..1 fraction, not score/total.';

create index challenge_attempts_user_challenge_idx
  on public.challenge_attempts (user_id, challenge_id, submitted_at desc);

alter table public.challenge_attempts enable row level security;

create policy "Users manage their own challenge attempts"
  on public.challenge_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;
