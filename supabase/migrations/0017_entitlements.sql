-- ═══════════════════════════════════════════════════════════════════════════
-- 0017 — entitlements: what Pro opens, what credits unlock one at a time, and
-- what the Daily Five pays.
--
-- The paid tier (2026-10). Signed in, a free account gets the first two
-- lessons, the first two projects of each stage (one research studio), five
-- notebook notes and a small daily allowance of Compiler runs. Pro opens
-- everything. Without Pro, each piece can be bought with credits:
--
--   content_prices    what one unlock costs, per kind (course, project, lab,
--                     note-slot). The one price list, like credit_perks.
--   content_unlocks   one row per thing a user has bought. Written only by
--                     unlock_content(), in the same transaction as its debit.
--   unlock_content()  the only way credits buy content. Same advisory lock as
--                     unlock_perk() and use_tool(), so two tabs cannot both
--                     spend the last credits.
--   note_allowance()  how many live notebook notes the caller may hold:
--                     5, or 10 with Pro, plus one per note-slot bought.
--   review_days       one row per (user, UTC day) of Daily Five answers,
--                     counted by the API as each answer is graded. The reward
--                     is paid from this row, never from review_items, which
--                     the user can write through RLS (0010).
--
-- Which lesson belongs to which course, and which project to which stage, is
-- the API's (services/entitlements.py): the database has no roster, by the
-- same rule as is_content_id(). unlock_content() checks the shape of an item
-- and its price, and the API checks membership before calling it. A client
-- that calls the function directly with an invented item spends its own
-- credits on a row nothing reads.
--
-- The ledger gets two reasons. 'content_unlock' is a debit, separate from
-- 'unlock' so that a perk bought with a ref (0014's hardware runs, keyed by a
-- caller-chosen ref) can never occupy a content unlock's ledger key.
-- 'review_reward' is a credit, ref review-YYYYMMDD, so a day pays once.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── ledger reasons ─────────────────────────────────────────────────────────
alter table public.credit_ledger drop constraint credit_ledger_reason_known;
alter table public.credit_ledger add constraint credit_ledger_reason_known
  check (reason in ('contest_payout', 'unlock', 'purchase', 'tool_use', 'content_unlock', 'review_reward'));

alter table public.credit_ledger drop constraint credit_ledger_unlock_is_debit;
alter table public.credit_ledger add constraint credit_ledger_unlock_is_debit check (
  (reason in ('unlock', 'tool_use', 'content_unlock') and amount < 0)
  or (reason not in ('unlock', 'tool_use', 'content_unlock') and amount > 0)
);

-- ── prices ─────────────────────────────────────────────────────────────────
create table public.content_prices (
  kind text primary key,
  cost int  not null,
  constraint content_prices_kind_known check (kind in ('course', 'project', 'lab', 'note-slot')),
  constraint content_prices_cost_pos   check (cost > 0)
);

comment on table public.content_prices is
  'Credit price of unlocking one course, project, 3D lab or extra notebook note. Read by the API for display and by unlock_content() for the charge.';

insert into public.content_prices (kind, cost) values
  ('course',    3000),
  ('project',   1000),
  ('lab',       1500),
  ('note-slot',  150);

-- ── unlocks ────────────────────────────────────────────────────────────────
create table public.content_unlocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind    text not null references public.content_prices(kind),
  item    text not null,
  credits_spent int not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, item),
  constraint content_unlocks_item_shape check (public.is_content_id(item)),
  constraint content_unlocks_spent_pos  check (credits_spent > 0)
);

comment on table public.content_unlocks is
  'What each user has bought with credits. Written only by unlock_content().';

-- ── review days ────────────────────────────────────────────────────────────
create table public.review_days (
  user_id  uuid not null references auth.users(id) on delete cascade,
  day      date not null,
  answered int  not null default 0,
  correct  int  not null default 0,
  rewarded int,
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  constraint review_days_counts_sane check (answered >= 0 and correct >= 0 and correct <= answered),
  constraint review_days_rewarded_pos check (rewarded is null or rewarded > 0)
);

comment on table public.review_days is
  'Daily Five answers per user and UTC day, counted by the API as service_role. The day''s reward is paid from here.';

create trigger trg_review_days_updated_at
  before update on public.review_days
  for each row execute function public.touch_updated_at();

alter table public.content_prices  enable row level security;
alter table public.content_unlocks enable row level security;
alter table public.review_days     enable row level security;

create policy "Anyone reads the content prices"
  on public.content_prices for select using (true);

create policy "Users read their own unlocks"
  on public.content_unlocks for select using (auth.uid() = user_id);

create policy "Users read their own review days"
  on public.review_days for select using (auth.uid() = user_id);

-- No write policy on any of the three, for any role. A client that could
-- write content_unlocks could open every course; one that could write
-- review_days could pay itself the daily reward.

-- ── pro_active(uid) ────────────────────────────────────────────────────────
-- is_pro() with the user named, for the note trigger, which has the row's
-- owner in hand. Not granted to anyone: callers ask is_pro() about themselves.
create or replace function public.pro_active(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
     where s.user_id = uid
       and s.status in ('active', 'authenticated', 'pending', 'cancelled', 'completed')
       and s.current_end > now()
  );
$$;

revoke all on function public.pro_active(uuid) from public, anon, authenticated;

-- ── unlock_content() ───────────────────────────────────────────────────────
create or replace function public.unlock_content(unlock_kind text, unlock_item text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  uid   uuid := (select auth.uid());
  price int;
  bal   int;
  item_key text := unlock_item;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Sign in to spend credits.';
  end if;

  select p.cost into price from public.content_prices p where p.kind = unlock_kind;
  if price is null then
    raise exception using errcode = '22023', message = 'Unknown kind of unlock.';
  end if;

  perform pg_advisory_xact_lock(hashtext(uid::text));

  -- A note slot is a consumable: the item is the next ordinal, chosen here so
  -- a client cannot buy "slot-7" twice by naming it.
  if unlock_kind = 'note-slot' then
    select 'slot-' || (count(*) + 1) into item_key
      from public.content_unlocks u where u.user_id = uid and u.kind = 'note-slot';
  end if;

  if item_key is null or not public.is_content_id(item_key) then
    raise exception using errcode = '22023', message = 'Unknown item.';
  end if;

  if exists (select 1 from public.content_unlocks u
              where u.user_id = uid and u.kind = unlock_kind and u.item = item_key) then
    raise exception using errcode = '23505', message = 'Already unlocked.';
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < price then
    raise exception using errcode = 'P0001',
      message = format('Not enough credits: you have %s and this costs %s.', bal, price);
  end if;

  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (uid, -price, 'content_unlock', unlock_kind || '-' || item_key);

  insert into public.content_unlocks (user_id, kind, item, credits_spent)
  values (uid, unlock_kind, item_key, price);

  return jsonb_build_object('kind', unlock_kind, 'item', item_key, 'balance', bal - price);
end;
$fn$;

comment on function public.unlock_content(text, text) is
  'Spend credits on one course, project, lab or note slot: price from content_prices, debit and unlock row in one transaction. The API checks the item is on the roster first.';

revoke all on function public.unlock_content(text, text) from public, anon;
grant execute on function public.unlock_content(text, text) to authenticated;

-- ── notebook note allowance ────────────────────────────────────────────────
create or replace function public.note_allowance_for(uid uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select (case when public.pro_active(uid) then 10 else 5 end)
       + (select count(*)::int from public.content_unlocks u
           where u.user_id = uid and u.kind = 'note-slot');
$$;

revoke all on function public.note_allowance_for(uuid) from public, anon, authenticated;

create or replace function public.note_allowance()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select public.note_allowance_for((select auth.uid()));
$$;

comment on function public.note_allowance() is
  'How many live (not deleted) notebook notes the caller may hold: 5, 10 with Pro, plus one per note slot bought.';

revoke all on function public.note_allowance() from public, anon;
grant execute on function public.note_allowance() to authenticated;

-- The allowance is counted over live notes. A row that grows the live count
-- is a new note (an insert that is not an upsert onto an existing id) or an
-- undelete (deleted_at cleared). Notes a user already had above the new
-- allowance are kept; they only stop new ones being added.
create or replace function public.enforce_note_allowance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  live int;
  cap  int;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if exists (select 1 from public.notebook_notes n where n.user_id = new.user_id and n.id = new.id) then
      return new;
    end if;
  elsif old.deleted_at is null then
    return new;
  end if;

  select count(*) into live from public.notebook_notes n
   where n.user_id = new.user_id and n.deleted_at is null and n.id <> new.id;
  cap := public.note_allowance_for(new.user_id);

  if live >= cap then
    raise exception
      using errcode = '54000',
            message = format('Note limit reached: your plan holds %s notes.', cap),
            hint    = 'Delete a note, go Pro, or unlock another note with credits.';
  end if;

  return new;
end;
$fn$;

create trigger trg_notebook_notes_allowance
  before insert or update of deleted_at on public.notebook_notes
  for each row execute function public.enforce_note_allowance();

-- ── tool meters: a Pro allowance ───────────────────────────────────────────
-- free_per_day_pro is the free allowance with Pro; null means Pro is not
-- metered for that tool at all (0015's rule, kept for the tutor and
-- coursework). The Compiler is 10 a day free and 25 with Pro, then credits.
alter table public.tool_meters add column free_per_day_pro int;
alter table public.tool_meters add constraint tool_meters_free_pro_nonneg
  check (free_per_day_pro is null or free_per_day_pro >= 0);

update public.tool_meters set free_per_day = 10, free_per_day_pro = 25 where tool = 'code-run';

create or replace function public.use_tool(tool_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  uid   uuid := (select auth.uid());
  today date := (now() at time zone 'utc')::date;
  meter public.tool_meters%rowtype;
  pro   boolean;
  free  int;
  n     int;
  bal   int;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Sign in to use this tool.';
  end if;

  select * into meter from public.tool_meters m where m.tool = tool_key;
  if meter.tool is null then
    raise exception using errcode = '22023', message = 'Unknown tool.';
  end if;

  perform pg_advisory_xact_lock(hashtext(uid::text));

  insert into public.tool_usage (user_id, tool, day, used)
  values (uid, tool_key, today, 0)
  on conflict do nothing;

  select u.used into n from public.tool_usage u
   where u.user_id = uid and u.tool = tool_key and u.day = today;

  pro := public.is_pro();

  if pro and meter.free_per_day_pro is null then
    update public.tool_usage set used = used + 1
     where user_id = uid and tool = tool_key and day = today;
    return jsonb_build_object('source', 'pro', 'used', n + 1);
  end if;

  free := case when pro then meter.free_per_day_pro else meter.free_per_day end;

  if n < free then
    update public.tool_usage set used = used + 1
     where user_id = uid and tool = tool_key and day = today;
    return jsonb_build_object('source', case when pro then 'pro' else 'free' end,
                              'used', n + 1, 'free_left', free - n - 1);
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < meter.cost then
    raise exception using errcode = 'P0001', message = format(
      'Your %s free uses today are used up. One more costs %s credits and you have %s.',
      free, meter.cost, bal);
  end if;

  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (uid, -meter.cost, 'tool_use', format('%s-%s-%s', tool_key, to_char(today, 'YYYYMMDD'), n + 1));

  update public.tool_usage set used = used + 1
   where user_id = uid and tool = tool_key and day = today;

  return jsonb_build_object('source', 'credits', 'used', n + 1, 'balance', bal - meter.cost);
end;
$fn$;

comment on function public.use_tool(text) is
  'Count one use of a metered tool: within the daily allowance (free_per_day, or free_per_day_pro with Pro; null there means Pro is unmetered) it is free, otherwise a credit debit. Atomic, serialised per user.';

revoke all on function public.use_tool(text) from public, anon;
grant execute on function public.use_tool(text) to authenticated;

commit;
