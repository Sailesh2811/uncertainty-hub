-- ═══════════════════════════════════════════════════════════════════════════
-- 0013 — contest_sessions.precheck: code answers graded while the clock runs.
--
-- A code answer is graded by running it (0009), and the executor pool is two
-- processes. Grading every code answer at Submit meant a contest's whole
-- field paying that cost in the same final minute. The API now runs a code
-- answer in the background when an autosave brings new code, and keeps the
-- result here keyed by a hash of that code; Submit reuses the cached run when
-- the submitted code hashes the same, and runs it only when it does not.
--
-- This is a cache, not a grade. `detail` (0009) stays the grade, written once
-- by close_out. The participant never sees `precheck`; a hash mismatch or a
-- missing entry simply costs one run at Submit, the way it always did.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

alter table public.contest_sessions
  add column precheck jsonb,
  add constraint contest_sessions_precheck_size check (
    precheck is null or pg_column_size(precheck) <= 131072
  );

comment on column public.contest_sessions.precheck is
  'Per-question cache of background code runs, keyed by code hash. Reused at Submit; never shown to the participant.';

commit;
