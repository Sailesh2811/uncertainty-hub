-- ═══════════════════════════════════════════════════════════════════════════
-- 0024 — proctored contests: a browser lockdown with a server-side record.
--
-- A proctored contest is a contest (0009) whose runner asks for fullscreen and
-- reports what a browser can see of a participant leaving the paper: the tab
-- hidden, the window losing focus, fullscreen left, copy, paste, the context
-- menu. It proves nothing on its own. A page cannot tell a looked-up answer from
-- a phone that rang, so nothing here changes a grade: the record is evidence
-- for the organiser, read on the admin results screen, and shown to the
-- participant as a count so it is never invisible to them.
--
--   contests.proctored        off by default; every 0009 contest keeps its
--                             behaviour.
--   contest_proctor_events    one row per event. A table rather than a jsonb
--                             array on the session, because two events posted
--                             together must both land: an append is an insert,
--                             not a read-modify-write.
--
-- Written only by the API as service_role (routes/contests.py, the existing
-- contest-sessions caller), for the reason 0009 gives for sessions: a client
-- that could write here could delete its own record. Participants may read
-- their own rows; admins read all of them.
-- 0023 is reserved for the project submissions half of this ticket.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

alter table public.contests
  add column proctored boolean not null default false;

comment on column public.contests.proctored is
  'Runner requires fullscreen and logs leave events to contest_proctor_events. Evidence for the organiser; never changes a grade.';

create table public.contest_proctor_events (
  id bigint generated always as identity primary key,

  session_id uuid not null references public.contest_sessions(id) on delete cascade,
  contest_id uuid not null references public.contests(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,

  kind text not null,
  at   timestamptz not null default now(),

  constraint contest_proctor_events_kind_known check (
    kind in ('hidden', 'blur', 'fullscreen_exit', 'copy', 'paste', 'context_menu')
  )
);

comment on table public.contest_proctor_events is
  'What a proctored contest runner saw of a participant leaving the paper. Written only by the API as service_role; see the header of 0024.';

create index contest_proctor_events_session_idx on public.contest_proctor_events (session_id, at);
create index contest_proctor_events_contest_idx on public.contest_proctor_events (contest_id, user_id);

alter table public.contest_proctor_events enable row level security;

-- Read only, like contest_sessions. No insert, update or delete policy for any
-- role: that is the design, not an omission.
create policy "Participants read their own proctor events"
  on public.contest_proctor_events for select
  using (user_id = (select auth.uid()));

create policy "Admins read every proctor event"
  on public.contest_proctor_events for select using (public.is_admin());

commit;
