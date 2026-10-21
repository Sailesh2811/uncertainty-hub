-- ═══════════════════════════════════════════════════════════════════════════
-- 0019 — a course bought with credits opens for 90 days; projects and labs
-- cost less and stay for good.
--
-- Prices (2026-10-21):
--   course     3000 for good   ->  999 for 90 days
--   project    1000 for good   ->  599 for good
--   lab        1500 for good   ->  899 for good
--   note-slot   150 for good       unchanged
--
-- content_prices.access_days says how long one purchase lasts; null is for
-- good. content_unlocks.expires_at is when a row stops opening anything; null
-- is for good. Rows bought before this migration keep expires_at null, so a
-- course someone already paid 3000 for stays theirs: the price changed, the
-- promise they paid for did not.
--
-- Buying a timed item again extends it: 90 days on top of what is left, or
-- from now if it has lapsed. A for-good row still refuses a second purchase,
-- as in 0017. Each purchase is its own ledger debit, so the ledger key gains
-- an ordinal after the first (`course-foundations`, then
-- `course-foundations-2`, ...), counted on the row itself (`purchases`), not by
-- pattern-matching ledger refs, whose items may contain LIKE wildcards.
--
-- Readers must now filter on expiry: services/entitlements.py::load reads
-- `expires_at` and drops lapsed rows. A row is never deleted on lapse, so the
-- history of what was bought stays, and a renewal updates it in place.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

alter table public.content_prices add column access_days int;
alter table public.content_prices add constraint content_prices_access_days_pos
  check (access_days is null or access_days > 0);

comment on column public.content_prices.access_days is
  'How long one purchase opens the item, in days. Null means for good.';

update public.content_prices set cost = 999, access_days = 90 where kind = 'course';
update public.content_prices set cost = 599 where kind = 'project';
update public.content_prices set cost = 899 where kind = 'lab';

alter table public.content_unlocks add column expires_at timestamptz;
alter table public.content_unlocks add column purchases int not null default 1;
alter table public.content_unlocks add constraint content_unlocks_purchases_pos check (purchases > 0);

comment on column public.content_unlocks.expires_at is
  'When this unlock stops opening the item. Null means for good (every unlock bought before 0019, and every kind without access_days).';

-- ── unlock_content() ───────────────────────────────────────────────────────
-- 0017's function with timed access. Same lock, same checks, same one
-- transaction for the debit and the row.
create or replace function public.unlock_content(unlock_kind text, unlock_item text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  uid   uuid := (select auth.uid());
  price int;
  days  int;
  bal   int;
  item_key text := unlock_item;
  prior public.content_unlocks%rowtype;
  expiry timestamptz;
  n     int;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Sign in to spend credits.';
  end if;

  select p.cost, p.access_days into price, days from public.content_prices p where p.kind = unlock_kind;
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

  select * into prior from public.content_unlocks u
   where u.user_id = uid and u.kind = unlock_kind and u.item = item_key;

  -- For good is for good: nothing to extend.
  if prior.user_id is not null and prior.expires_at is null then
    raise exception using errcode = '23505', message = 'Already unlocked.';
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < price then
    raise exception using errcode = 'P0001',
      message = format('Not enough credits: you have %s and this costs %s.', bal, price);
  end if;

  if days is not null then
    expiry := greatest(coalesce(prior.expires_at, now()), now()) + make_interval(days => days);
  end if;

  if prior.user_id is null then
    n := 1;
    insert into public.credit_ledger (user_id, amount, reason, ref_id)
    values (uid, -price, 'content_unlock', unlock_kind || '-' || item_key);

    insert into public.content_unlocks (user_id, kind, item, credits_spent, expires_at)
    values (uid, unlock_kind, item_key, price, expiry);
  else
    n := prior.purchases + 1;
    insert into public.credit_ledger (user_id, amount, reason, ref_id)
    values (uid, -price, 'content_unlock', unlock_kind || '-' || item_key || '-' || n);

    update public.content_unlocks
       set credits_spent = credits_spent + price, expires_at = expiry, purchases = n
     where user_id = uid and kind = unlock_kind and item = item_key;
  end if;

  return jsonb_build_object('kind', unlock_kind, 'item', item_key, 'balance', bal - price,
                            'expires_at', expiry);
end;
$fn$;

comment on function public.unlock_content(text, text) is
  'Spend credits on one course, project, lab or note slot: price and access period from content_prices, debit and unlock row in one transaction. A timed unlock bought again is extended. The API checks the item is on the roster first.';

revoke all on function public.unlock_content(text, text) from public, anon;
grant execute on function public.unlock_content(text, text) to authenticated;

commit;
