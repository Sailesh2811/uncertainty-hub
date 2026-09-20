-- ═══════════════════════════════════════════════════════════════════════════
-- 0010 — review_items: the spaced-retrieval queue behind "Daily Five".
--
-- One row per (user, quiz question) for every lesson the user has completed.
-- The API seeds rows when the dashboard asks for today's queue and reschedules
-- one row per answer; nothing else writes here.
--
-- A question is named by its lesson id and its index in that lesson's `quiz`
-- array. There is no question id in the content, and inventing one for every
-- lesson is a bigger change than this table. The cost is that reordering a
-- lesson's quiz moves a user's schedule onto a different question; that is a
-- content edit we can see coming, and the row simply gets asked again.
--
-- Grading and scheduling are the API's. The row holds only the outcome
-- (streak, interval, due_at), and the client can write it through RLS like a
-- bookmark: a user who edits their own review schedule harms only their own
-- revision, and nothing downstream (completion, XP, badges) reads this table.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

create table public.review_items (
  user_id   uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  q_index   int  not null,

  due_at        timestamptz not null default now(),
  interval_days int         not null default 1,
  streak        int         not null default 0,
  seen          int         not null default 0,
  correct       int         not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (user_id, lesson_id, q_index),

  constraint review_items_lesson_shape check (public.is_content_id(lesson_id)),
  constraint review_items_index_nonneg check (q_index >= 0),
  constraint review_items_counts_sane  check (correct <= seen and streak <= correct)
);

comment on table public.review_items is
  'Spaced-retrieval schedule, one row per completed-lesson quiz question. Written by /api/review.';

create index review_items_user_due_idx
  on public.review_items (user_id, due_at);

create trigger trg_review_items_updated_at
  before update on public.review_items
  for each row execute function public.touch_updated_at();

-- The course has a few hundred questions. The quota is a backstop against a
-- client inventing lesson ids, not a real limit.
create trigger trg_review_items_quota
  before insert on public.review_items
  for each row execute function public.enforce_row_quota('2000', 'lesson_id');

alter table public.review_items enable row level security;

create policy "Users manage their own review items"
  on public.review_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;
