-- ═══════════════════════════════════════════════════════════════════════════
-- 0015 — billing: money in through Razorpay, and tools metered against it.
--
--   credit_orders     one row per credit pack checkout. Created by the API when
--                     it asks Razorpay for an order, marked paid only by
--                     fulfil_credit_order() once a signature has been checked.
--   subscriptions     one row per Razorpay subscription (Pro). Written only by
--                     the API from Razorpay's own copy of the subscription,
--                     fetched after a checkout or a webhook, never from what
--                     the browser says.
--   tool_meters       what a metered tool gives free each UTC day and what one
--                     more use costs in credits. The one price list for tools.
--   tool_usage        uses per (user, tool, UTC day).
--   is_pro()          whether the caller has a paid period running now.
--   use_tool()        the only way a metered use is counted or charged. Pro is
--                     free, the daily allowance is free, after that it debits
--                     the ledger, all in one transaction under the same per user
--                     advisory lock as unlock_perk(), so two tabs cannot both
--                     take the last free run or spend the same credit.
--
-- Same rule as 0012: no insert, update or delete policy on any of these tables
-- for any role. A client that could write credit_orders could mark its own
-- order paid; one that could write subscriptions could give itself Pro.
--
-- Credits bought with money are the same credits contests pay: they have no
-- cash value, cannot be transferred and are not refunded once spent. The page
-- that sells them says so.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── the ledger learns two more reasons ─────────────────────────────────────
alter table public.credit_ledger drop constraint credit_ledger_reason_known;
alter table public.credit_ledger add constraint credit_ledger_reason_known
  check (reason in ('contest_payout', 'unlock', 'purchase', 'tool_use'));

alter table public.credit_ledger drop constraint credit_ledger_unlock_is_debit;
alter table public.credit_ledger add constraint credit_ledger_unlock_is_debit check (
  (reason in ('unlock', 'tool_use') and amount < 0)
  or (reason not in ('unlock', 'tool_use') and amount > 0)
);

-- ── credit pack orders ─────────────────────────────────────────────────────
create table public.credit_orders (
  id                  bigint generated always as identity primary key,
  user_id             uuid not null references auth.users(id) on delete cascade,
  razorpay_order_id   text not null unique,
  razorpay_payment_id text unique,
  pack                text not null,
  credits             int  not null,
  amount_paise        int  not null,
  currency            text not null default 'INR',
  status              text not null default 'created',
  created_at          timestamptz not null default now(),
  paid_at             timestamptz,

  constraint credit_orders_pack_shape    check (public.is_content_id(pack)),
  constraint credit_orders_credits_pos   check (credits > 0),
  constraint credit_orders_amount_pos    check (amount_paise > 0),
  constraint credit_orders_status_known  check (status in ('created', 'paid')),
  constraint credit_orders_paid_has_time check ((status = 'paid') = (paid_at is not null))
);

comment on table public.credit_orders is
  'Credit pack checkouts. Written only by the API (service_role); paid only through fulfil_credit_order().';

create index credit_orders_user_idx on public.credit_orders (user_id, created_at desc);

-- ── Pro subscriptions ──────────────────────────────────────────────────────
create table public.subscriptions (
  razorpay_subscription_id text primary key,
  user_id             uuid not null references auth.users(id) on delete cascade,
  plan                text not null,
  status              text not null,
  current_start       timestamptz,
  current_end         timestamptz,
  cancel_at_cycle_end boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint subscriptions_plan_known check (plan in ('pro-monthly', 'pro-yearly')),
  -- Razorpay's own status names, so a webhook can be stored without a mapping.
  constraint subscriptions_status_known check (status in (
    'created', 'authenticated', 'active', 'pending', 'halted',
    'cancelled', 'completed', 'expired', 'paused'
  ))
);

comment on table public.subscriptions is
  'Pro subscriptions, mirrored from Razorpay by the API. Pro is is_pro(), not a column.';

create index subscriptions_user_idx on public.subscriptions (user_id, current_end desc);

create trigger subscriptions_touch_updated_at
  before update on public.subscriptions
  for each row execute function public.touch_updated_at();

-- ── tool meters and usage ──────────────────────────────────────────────────
create table public.tool_meters (
  tool         text primary key,
  free_per_day int  not null,
  cost         int  not null,
  constraint tool_meters_tool_shape check (public.is_content_id(tool)),
  constraint tool_meters_free_nonneg check (free_per_day >= 0),
  constraint tool_meters_cost_pos check (cost > 0)
);

comment on table public.tool_meters is
  'Free uses per UTC day and the credit price of one more, per metered tool. Read by the API for display and by use_tool() for the charge.';

insert into public.tool_meters (tool, free_per_day, cost) values
  ('code-run', 20, 1),
  ('tutor',    10, 2);

create table public.tool_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  tool    text not null references public.tool_meters(tool),
  day     date not null,
  used    int  not null default 0,
  primary key (user_id, tool, day),
  constraint tool_usage_used_nonneg check (used >= 0)
);

comment on table public.tool_usage is
  'Metered uses per user, tool and UTC day. Written only by use_tool().';

alter table public.credit_orders enable row level security;
alter table public.subscriptions enable row level security;
alter table public.tool_meters   enable row level security;
alter table public.tool_usage    enable row level security;

create policy "Users read their own credit orders"
  on public.credit_orders for select using (auth.uid() = user_id);

create policy "Users read their own subscriptions"
  on public.subscriptions for select using (auth.uid() = user_id);

create policy "Anyone reads the tool meters"
  on public.tool_meters for select using (true);

create policy "Users read their own tool usage"
  on public.tool_usage for select using (auth.uid() = user_id);

-- No write policy on any of the four, on purpose. See the header.

-- ── is_pro() ───────────────────────────────────────────────────────────────
-- A paid period is running. Razorpay leaves a cancelled or completed
-- subscription's current_end where it was, so a reader who cancels keeps Pro
-- to the end of what they paid for; halted (payments failing) and expired do
-- not count, and neither does a subscription that has never been charged,
-- which has no current_end.
create or replace function public.is_pro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
     where s.user_id = (select auth.uid())
       and s.status in ('active', 'authenticated', 'pending', 'cancelled', 'completed')
       and s.current_end > now()
  );
$$;

comment on function public.is_pro() is
  'Whether the caller has a Pro period running now. Takes no argument, so nobody can ask about someone else.';

revoke all on function public.is_pro() from public, anon;
grant execute on function public.is_pro() to authenticated;

-- ── use_tool() ─────────────────────────────────────────────────────────────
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

  -- The same lock unlock_perk() takes, so a tool charge and a perk purchase
  -- cannot both read the balance before either writes.
  perform pg_advisory_xact_lock(hashtext(uid::text));

  insert into public.tool_usage (user_id, tool, day, used)
  values (uid, tool_key, today, 0)
  on conflict do nothing;

  select u.used into n from public.tool_usage u
   where u.user_id = uid and u.tool = tool_key and u.day = today;

  if public.is_pro() then
    update public.tool_usage set used = used + 1
     where user_id = uid and tool = tool_key and day = today;
    return jsonb_build_object('source', 'pro', 'used', n + 1);
  end if;

  if n < meter.free_per_day then
    update public.tool_usage set used = used + 1
     where user_id = uid and tool = tool_key and day = today;
    return jsonb_build_object('source', 'free', 'used', n + 1, 'free_left', meter.free_per_day - n - 1);
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < meter.cost then
    raise exception using errcode = 'P0001', message = format(
      'Your %s free uses today are used up. One more costs %s credits and you have %s.',
      meter.free_per_day, meter.cost, bal);
  end if;

  -- The ref names the use (tool, day, ordinal), so it is unique per user
  -- without a sequence and reads sensibly in the history.
  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (uid, -meter.cost, 'tool_use', format('%s-%s-%s', tool_key, to_char(today, 'YYYYMMDD'), n + 1));

  update public.tool_usage set used = used + 1
   where user_id = uid and tool = tool_key and day = today;

  return jsonb_build_object('source', 'credits', 'used', n + 1, 'balance', bal - meter.cost);
end;
$fn$;

comment on function public.use_tool(text) is
  'Count one use of a metered tool: free for Pro, free within the daily allowance, otherwise a credit debit. Atomic, serialised per user.';

revoke all on function public.use_tool(text) from public, anon;
grant execute on function public.use_tool(text) to authenticated;

-- ── fulfil_credit_order() ──────────────────────────────────────────────────
-- Called by the API as service_role after it has checked Razorpay's signature
-- (from the checkout handler or a webhook, whichever arrives first). Marks the
-- order paid and credits the ledger in one transaction. The second caller
-- finds the order already paid and changes nothing, and the ledger's unique
-- key would refuse a second credit even if it did not.
create or replace function public.fulfil_credit_order(order_id text, payment_id text, paid_paise int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  o public.credit_orders%rowtype;
begin
  select * into o from public.credit_orders where razorpay_order_id = order_id for update;
  if o.id is null then
    raise exception using errcode = '22023', message = 'Unknown order.';
  end if;
  if o.status = 'paid' then
    return false;
  end if;
  if paid_paise is distinct from o.amount_paise then
    raise exception using errcode = '22023', message = 'Paid amount does not match the order.';
  end if;

  update public.credit_orders
     set status = 'paid', razorpay_payment_id = payment_id, paid_at = now()
   where id = o.id;

  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (o.user_id, o.credits, 'purchase', 'order-' || o.id)
  on conflict do nothing;

  return true;
end;
$fn$;

comment on function public.fulfil_credit_order(text, text, int) is
  'Mark a credit order paid and credit the ledger, once. service_role only: the API calls it after checking a Razorpay signature.';

revoke all on function public.fulfil_credit_order(text, text, int) from public, anon, authenticated;
grant execute on function public.fulfil_credit_order(text, text, int) to service_role;

commit;
