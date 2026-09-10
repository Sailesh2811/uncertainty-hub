-- ═══════════════════════════════════════════════════════════════════════════
-- 0006 — engagement: activity, achievements, bookmarks, and the stats view.
--
--   login_days         one row per user per UTC day the app was opened
--   user_achievements  which badges a user has earned          (new)
--   bookmarks          saved lessons/projects/tools            (new)
--   user_stats         a VIEW deriving counts, streaks and XP  (new)
--
-- THE RULE THIS FILE IS BUILT ON: one source per fact.
--
-- login_days stores only the days the app was opened. Lessons completed are
-- read from lesson_progress.completed_at and are deliberately NOT copied here
-- -- duplicating them would let the calendar and the progress list disagree
-- about the same event, and there is no way to tell which one is lying.
--
-- The same reasoning is why XP and streaks are a VIEW and not columns. A
-- `profiles.xp` integer has to be incremented by every write path that could
-- affect it, and the day one path forgets, the number is wrong forever with no
-- way to detect it. Derived from the source tables, XP cannot drift: it is
-- recomputed from what actually happened. If a leaderboard later makes this too
-- slow to compute live, the answer is a materialized view refreshed on a
-- schedule -- still derived, still one source -- not a hand-maintained counter.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── login_days ─────────────────────────────────────────────────────────────
-- `day` is a date, not a timestamptz: the calendar renders whole days, and
-- storing an instant would invite two rows for one day across a timezone
-- boundary. UTC is the reference on both sides -- rendering these in local time
-- would shift an evening session onto the wrong square. A user in UTC+13 rolls
-- over early, which is a known and accepted simplification for a streak.
--
-- The primary key makes the daily upsert idempotent, so the client can ping on
-- every app load without knowing whether it already pinged today. That is the
-- point: it has no reliable way to know when the UTC day rolled over.
create table public.login_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null default (now() at time zone 'utc')::date,

  primary key (user_id, day)
);

comment on table public.login_days is
  'One row per user per UTC day the app was opened. Idempotent by primary key. Lesson completions are NOT copied here -- see lesson_progress.';

-- The calendar always reads one user's window of days, newest first.
create index login_days_user_day_idx
  on public.login_days (user_id, day desc);

alter table public.login_days enable row level security;

create policy "Users manage their own login days"
  on public.login_days for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── user_achievements ──────────────────────────────────────────────────────
-- What a user has earned, and nothing about what there is to earn. The badge
-- catalogue -- titles, descriptions, icons, the rules for each one -- lives in
-- the frontend with the rest of the content, for the same reason the curriculum
-- does: it ships with the code that renders it, so the two cannot disagree, and
-- adding a badge is a deploy rather than a deploy plus a data migration.
--
-- The consequence to accept: a key here can outlive the badge it names. An
-- unknown key must therefore render as nothing rather than as an empty card.
create table public.user_achievements (
  user_id         uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,

  earned_at timestamptz not null default now(),

  -- Whatever the badge wants to remember about how it was earned: the lesson
  -- that finished a track, the streak length at the time. Read only by the
  -- badge's own renderer, so its shape is that badge's business.
  context jsonb,

  primary key (user_id, achievement_key),

  constraint user_achievements_key_shape check (public.is_content_id(achievement_key)),
  constraint user_achievements_context_size
    check (context is null or pg_column_size(context) <= 4096)
);

comment on table public.user_achievements is
  'Badges a user has earned. The catalogue lives in the frontend; an unknown key here renders as nothing.';

create index user_achievements_user_earned_idx
  on public.user_achievements (user_id, earned_at desc);

alter table public.user_achievements enable row level security;

-- Read-only to the user. Earning is the API's decision, exactly as completing a
-- lesson is: a client that could insert here could award itself every badge.
-- The route writes with the service-role client for this one table.
create policy "Users read their own achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

-- ── bookmarks ──────────────────────────────────────────────────────────────
-- "Come back to this." Deliberately one flat table across all three kinds
-- rather than three tables, because every read is "everything I saved" and
-- three tables would mean a three-way union on the one query that matters.
create table public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind    text not null,
  ref_id  text not null,

  created_at timestamptz not null default now(),

  primary key (user_id, kind, ref_id),

  constraint bookmarks_kind_known  check (kind in ('lesson', 'project', 'tool')),
  constraint bookmarks_ref_shape   check (public.is_content_id(ref_id))
);

comment on table public.bookmarks is
  'Saved lessons, projects and tools. One flat table because the only read is "everything I saved".';

create index bookmarks_user_created_idx
  on public.bookmarks (user_id, created_at desc);

create trigger trg_bookmarks_quota
  before insert on public.bookmarks
  for each row execute function public.enforce_row_quota('500');

alter table public.bookmarks enable row level security;

create policy "Users manage their own bookmarks"
  on public.bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;

-- ═══════════════════════════════════════════════════════════════════════════
-- user_stats — everything the dashboard shows about a user, derived.
--
-- security_invoker = on (Postgres 15+, which every current Supabase project is)
-- makes the view run with the *caller's* permissions, so the RLS policies on
-- the tables underneath still apply and a user reads only their own row. The
-- default -- security definer -- would run as the view's owner and hand every
-- user the whole table, which is the classic way a "harmless reporting view"
-- becomes a data leak.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace view public.user_stats
with (security_invoker = on) as
with
  -- Gaps and islands: subtracting the row number from the date gives every day
  -- in a consecutive run the same key, so grouping by it yields one row per
  -- unbroken streak.
  runs as (
    select
      user_id,
      day,
      day - (row_number() over (partition by user_id order by day))::int as run_key
    from public.login_days
  ),
  run_sizes as (
    select user_id, run_key, count(*)::int as len, max(day) as last_day
      from runs
     group by user_id, run_key
  ),
  streaks as (
    select
      user_id,
      coalesce(max(len), 0) as longest_streak,
      -- A streak is current if it reaches today or yesterday. Yesterday counts
      -- because a user who has not opened the app yet today has not broken
      -- anything -- ending the streak at midnight UTC would punish them for the
      -- hours before they sit down. Only the most recent run can satisfy this,
      -- so the max is over at most one row.
      coalesce(
        max(len) filter (where last_day >= (now() at time zone 'utc')::date - 1),
        0
      ) as current_streak
    from run_sizes
   group by user_id
  ),
  lessons as (
    select user_id,
           count(*)::int as lessons_completed,
           (count(*) filter (where source = 'quiz'))::int     as lessons_passed,
           (count(*) filter (where source = 'explored'))::int as lessons_explored,
           max(completed_at) as last_completed_at
      from public.lesson_progress
     group by user_id
  ),
  projects as (
    select user_id,
           (count(*) filter (where status = 'completed'))::int   as projects_completed,
           (count(*) filter (where status = 'in_progress'))::int as projects_in_progress
      from public.project_progress
     group by user_id
  ),
  quizzes as (
    select user_id,
           count(*)::int as quiz_attempts,
           (count(*) filter (where passed))::int as quiz_passes
      from public.quiz_scores
     group by user_id
  ),
  notes as (
    select user_id, count(*)::int as notes_count
      from public.notebook_notes
     where deleted_at is null
     group by user_id
  ),
  badges as (
    select user_id, count(*)::int as achievements_earned
      from public.user_achievements
     group by user_id
  ),
  active as (
    select user_id, count(*)::int as active_days
      from public.login_days
     group by user_id
  )
select
  p.id as user_id,

  coalesce(l.lessons_completed, 0)   as lessons_completed,
  coalesce(l.lessons_passed, 0)      as lessons_passed,
  coalesce(l.lessons_explored, 0)    as lessons_explored,
  l.last_completed_at,

  coalesce(pr.projects_completed, 0)   as projects_completed,
  coalesce(pr.projects_in_progress, 0) as projects_in_progress,

  coalesce(q.quiz_attempts, 0) as quiz_attempts,
  coalesce(q.quiz_passes, 0)   as quiz_passes,

  coalesce(n.notes_count, 0) as notes_count,

  coalesce(b.achievements_earned, 0) as achievements_earned,

  coalesce(a.active_days, 0)     as active_days,
  coalesce(s.current_streak, 0)  as current_streak,
  coalesce(s.longest_streak, 0)  as longest_streak,

  -- THE XP FORMULA LIVES HERE AND ONLY HERE.
  -- Weights reflect effort, not enthusiasm: a project is a multi-sitting build
  -- and is worth more than a lesson; a badge is a marker for work already
  -- counted elsewhere, so it is a small bonus rather than a second payment.
  -- Quiz attempts are deliberately worth nothing -- paying per attempt pays for
  -- retrying, and the pass is already counted as a lesson completion.
  (
    coalesce(l.lessons_completed, 0)  * 100
  + coalesce(pr.projects_completed, 0) * 250
  + coalesce(b.achievements_earned, 0) * 50
  )::int as xp

from public.profiles p
left join lessons  l  on l.user_id  = p.id
left join projects pr on pr.user_id = p.id
left join quizzes  q  on q.user_id  = p.id
left join notes    n  on n.user_id  = p.id
left join badges   b  on b.user_id  = p.id
left join active   a  on a.user_id  = p.id
left join streaks  s  on s.user_id  = p.id;

comment on view public.user_stats is
  'Derived dashboard stats for the calling user. security_invoker, so RLS on the source tables is what limits it to one row. XP is defined here and nowhere else.';

grant select on public.user_stats to authenticated;
