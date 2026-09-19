-- ═══════════════════════════════════════════════════════════════════════════
-- 0011 — public contests: the weekly open contest, with points.
--
-- Two additions to 0009, neither a new table:
--
--   contests.visibility        'invite' (0009's behaviour) or 'public'. A public
--                              contest is one every signed-in account may enter.
--                              The grant lives in is_contest_participant(), so
--                              every policy and the leaderboard view that already
--                              call it open up with no other change.
--   contest_sessions.points    the server's points for a graded attempt, written
--                              by close_out with the score. 100 per correct
--                              answer plus a speed bonus; the formula is
--                              services/contests.py::points_for and is stored
--                              rather than recomputed because the leaderboard
--                              is read far more often than an attempt is graded,
--                              and because a later change to the formula must
--                              not re-rank a contest that has already closed.
--
-- AUTO-RELEASE. A weekly contest has no admin watching it close. The leaderboard
-- view therefore also opens once a *public* contest's window has ended; an
-- invite contest still waits for Release. Grading the attempts nobody submitted
-- still happens in the API (the first leaderboard read does it, through the
-- same close_out a live submit uses), so a session can still only be written by
-- service_role.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

alter table public.contests
  add column visibility text not null default 'invite',
  add constraint contests_visibility_known check (visibility in ('invite', 'public'));

alter table public.contest_sessions
  add column points int,
  add constraint contest_sessions_points_nonneg check (points is null or points >= 0);

create or replace function public.is_contest_participant(contest uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
      select 1 from public.contests c
       where c.id = contest and c.visibility = 'public'
         and (select auth.uid()) is not null
    )
    or exists (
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
  'True for any signed-in caller on a public contest, or when the caller holds an invite (by uid or auth email).';

-- Dropped and recreated rather than replaced: CREATE OR REPLACE cannot add a
-- column in the middle of a view's column list.
drop view public.contest_leaderboard;
create view public.contest_leaderboard as
  select s.contest_id,
         s.user_id,
         s.score,
         s.total,
         s.points,
         s.passed,
         s.status,
         s.started_at,
         s.submitted_at
    from public.contest_sessions s
    join public.contests c on c.id = s.contest_id
   where (c.results_released_at is not null
          or (c.visibility = 'public' and c.ends_at is not null and c.ends_at <= now()))
     and (public.is_admin() or public.is_contest_participant(s.contest_id));

comment on view public.contest_leaderboard is
  'Rank-and-score rows once results are out: released by an admin, or a public contest past its window. Runs as its owner on purpose: see 0009.';

revoke all on public.contest_leaderboard from anon, authenticated;
grant select on public.contest_leaderboard to authenticated;

commit;
