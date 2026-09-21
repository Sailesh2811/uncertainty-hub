-- ═══════════════════════════════════════════════════════════════════════════
-- 0014 — hardware_jobs: circuits sent to a real IBM quantum computer.
--
-- One row per job. The API is the only writer, as service_role, because a
-- row here spends a budget the whole site shares (IBM's free minutes for one
-- account) and carries IBM's job id, which nothing in the browser should be
-- able to forge or move between rows. A participant may SELECT their own.
--
-- `predicted` is what our simulator said the chosen device would return,
-- frozen at submit time, so the comparison the reader sees later is against
-- the prediction they actually made, not a recomputation with newer
-- calibration. `counts` is what the chip returned. Both are label -> number
-- maps in the little-endian label convention the frontend and Qiskit share.
--
-- QUOTA. One free run per user per UTC day; more cost credits, spent through
-- unlock_perk() with the job id as the ledger ref, so the unique key stops a
-- job being charged twice and the ledger stays the one record of the spend.
-- The monthly cap across all users is the API's (HARDWARE_MONTHLY_CAP) and is
-- counted from this table.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

create table public.hardware_jobs (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  device   text not null,
  qasm     text not null,
  shots    int  not null,
  predicted jsonb,

  ibm_job_id text,
  status     text not null default 'queued',
  counts     jsonb,
  error      text,
  credits_spent int not null default 0,

  created_at  timestamptz not null default now(),
  finished_at timestamptz,

  constraint hardware_jobs_device_shape check (public.is_content_id(device)),
  constraint hardware_jobs_qasm_size    check (length(qasm) <= 20000),
  constraint hardware_jobs_shots_range  check (shots between 1 and 4096),
  constraint hardware_jobs_status_known check (status in ('queued', 'running', 'done', 'failed')),
  constraint hardware_jobs_counts_size  check (counts is null or pg_column_size(counts) <= 65536),
  constraint hardware_jobs_predicted_size check (predicted is null or pg_column_size(predicted) <= 65536),
  constraint hardware_jobs_done_has_counts check (status <> 'done' or counts is not null)
);

comment on table public.hardware_jobs is
  'Circuits submitted to real IBM hardware, with the simulator prediction frozen at submit. Written only by the API.';

create index hardware_jobs_user_created_idx on public.hardware_jobs (user_id, created_at desc);
create index hardware_jobs_created_idx on public.hardware_jobs (created_at desc);

alter table public.hardware_jobs enable row level security;

create policy "Users read their own hardware jobs"
  on public.hardware_jobs for select
  using (auth.uid() = user_id);

-- No write policy for any role. See the header.

-- Extra runs are bought with credits. A run is a consumable, so the perk can
-- be bought again and again: the ledger ref is the job id rather than the
-- perk key, and the repeat check is skipped when a ref is given.
insert into public.credit_perks (key, cost) values ('hardware-run', 40);

drop function public.unlock_perk(text);

create or replace function public.unlock_perk(perk text, ref text default null)
returns int
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  uid   uuid := (select auth.uid());
  price int;
  bal   int;
  ledger_ref text := coalesce(ref, perk);
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Sign in to spend credits.';
  end if;

  select p.cost into price from public.credit_perks p where p.key = perk;
  if price is null then
    raise exception using errcode = '22023', message = 'Unknown perk.';
  end if;

  perform pg_advisory_xact_lock(hashtext(uid::text));

  if exists (select 1 from public.credit_ledger l
              where l.user_id = uid and l.reason = 'unlock' and l.ref_id = ledger_ref) then
    raise exception using errcode = '23505', message = 'Already unlocked.';
  end if;

  select coalesce(sum(amount), 0) into bal from public.credit_ledger where user_id = uid;
  if bal < price then
    raise exception using errcode = 'P0001',
      message = format('Not enough credits: you have %s and this costs %s.', bal, price);
  end if;

  insert into public.credit_ledger (user_id, amount, reason, ref_id)
  values (uid, -price, 'unlock', ledger_ref);

  if perk = 'badge-contender' then
    insert into public.user_achievements (user_id, achievement_key, context)
    values (uid, 'credits-contender', jsonb_build_object('unlocked', true))
    on conflict do nothing;
  end if;

  return bal - price;
end;
$fn$;

comment on function public.unlock_perk(text, text) is
  'Spend credits on one perk, atomically. With a ref (a consumable such as a hardware run) the ledger row is keyed by that ref, so the same perk can be bought again for a different ref and never twice for the same one.';

revoke all on function public.unlock_perk(text, text) from public, anon;
grant execute on function public.unlock_perk(text, text) to authenticated;

commit;
