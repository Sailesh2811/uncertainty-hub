-- ═══════════════════════════════════════════════════════════════════════════
-- 0012 — credits: what a contest placing earns, and what it buys.
--
--   credit_perks    the catalogue: key and cost. Read by the API for display
--                   and by unlock_perk() for the price, so there is one price.
--   credit_ledger   every credit movement, one row each, signed. There is no
--                   balance column anywhere: the balance is the sum, in the
--                   credit_balance view, for the same reason XP is derived (0006).
--   unlock_perk()   the only way credits are spent. SECURITY DEFINER, serialised
--                   per user with an advisory lock, checks the price and the
--                   balance and writes the debit and the perk's effect in one
--                   transaction, so two tabs cannot spend the same credits.
--
-- NOBODY BUT THE SERVER WRITES THE LEDGER. There is no insert, update or delete
-- policy on credit_ledger for any role. Credits are earned by placing in a
-- contest the server graded, written by the API as service_role with the
-- contest slug as ref_id; the unique key (user_id, reason, ref_id) makes a
-- payout idempotent, so a leaderboard read that runs twice pays once. Debits
-- are written only by unlock_perk(), and the same unique key means a perk
-- cannot be bought twice. This is the third justified service_db() caller
-- after achievements and contest sessions, for the same reason: a client that
-- could write here could pay itself.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

create table public.credit_perks (
  key  text primary key,
  cost int  not null,
  constraint credit_perks_key_shape check (public.is_content_id(key)),
  constraint credit_perks_cost_positive check (cost > 0)
);

comment on table public.credit_perks is
  'What credits buy and at what price. Presentation (title, copy) lives in the frontend, like badges.';

insert into public.credit_perks (key, cost) values
  ('daily-ten', 150),
  ('badge-contender', 100);

create table public.credit_ledger (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount  int  not null,
  reason  text not null,
  ref_id  text not null,
  created_at timestamptz not null default now(),

  unique (user_id, reason, ref_id),

  constraint credit_ledger_amount_nonzero check (amount <> 0),
  constraint credit_ledger_reason_known  check (reason in ('contest_payout', 'unlock')),
  constraint credit_ledger_ref_shape     check (public.is_content_id(ref_id)),
  constraint credit_ledger_unlock_is_debit check (
    (reason = 'unlock' and amount < 0) or (reason <> 'unlock' and amount > 0)
  )
);

comment on table public.credit_ledger is
  'Signed credit movements. Balance is the sum (credit_balance). Written only by the API (payouts) and unlock_perk() (debits).';

create index credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);

alter table public.credit_perks  enable row level security;
alter table public.credit_ledger enable row level security;

create policy "Anyone signed in reads the perk catalogue"
  on public.credit_perks for select
  using ((select auth.uid()) is not null);

create policy "Users read their own credit ledger"
  on public.credit_ledger for select
  using (auth.uid() = user_id);

-- No write policy on either table, on purpose. See the header.

create view public.credit_balance
  with (security_invoker = on) as
  select user_id, coalesce(sum(amount), 0)::int as balance
    from public.credit_ledger
   group by user_id;

comment on view public.credit_balance is
  'Sum of the ledger per user. security_invoker, so RLS limits it to the caller''s own row.';

create or replace function public.unlock_perk(perk text)
returns int
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  uid   uuid := (select auth.uid());
  price int;
  bal   int;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Sign in to spend credits.';
  end if;

  select p.cost into price from public.credit_perks p where p.key = perk;
  if price is null then
    raise exception using errcode = '22023', message = 'Unknown perk.';
  end if;

  -- One spend at a time per user. Two requests racing here would each read
  -- the same balance and both pass the check below; the lock makes the second
  -- wait and see the first one's debit.
  perform pg_advisory_xact_lock(hashtext(uid::text));

  if exists (select 1 from public.credit_ledger l
              where l.user_id = uid and l.reason = 'unlock' and l.ref_id = perk) then
    raise exception using errcode = '23505', message = 'Already unlocked.';
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < price then
    raise exception using errcode = 'P0001',
      message = format('Not enough credits: you have %s and this costs %s.', bal, price);
  end if;

  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (uid, -price, 'unlock', perk);

  -- The perk's effect, in the same transaction as its debit.
  if perk = 'badge-contender' then
    insert into public.user_achievements (user_id, achievement_key, context)
    values (uid, 'credits-contender', jsonb_build_object('unlocked', true))
    on conflict do nothing;
  end if;
  -- 'daily-ten' has no row to write: the review route reads the ledger.

  return bal - price;
end;
$fn$;

comment on function public.unlock_perk(text) is
  'Spend credits on one perk, atomically: price from credit_perks, balance from the ledger, debit plus effect in one transaction. The only writer of debits.';

revoke all on function public.unlock_perk(text) from public, anon;
grant execute on function public.unlock_perk(text) to authenticated;

commit;
