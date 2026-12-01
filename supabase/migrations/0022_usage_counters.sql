-- ═══════════════════════════════════════════════════════════════════════════
-- 0022 — daily usage counters the API shares across processes (2026-11-09).
--
-- The tutor's daily ceilings (TUTOR_DAILY_USER_CAP, TUTOR_DAILY_SITE_CAP in
-- routes/tutor.py) bound what the site spends on the model. They were a dict
-- in the API process, which made them per replica (production scales to two)
-- and, worse, reset every time the container scaled to zero and started
-- again. A ceiling on spend has to survive both, so the count lives here.
--
-- The per-minute token buckets (rate_limit.py, guard.py) stay in the process
-- on purpose: they protect that process's own CPU and executor pool, which is
-- per replica by nature, and a database round trip on every request would
-- cost more than it saves.
--
--   usage_counters        one row per (bucket, UTC day); bucket is a key the
--                         API chooses, such as 'tutor:user:<uid>' or
--                         'tutor:site'
--   bump_usage_counter()  adds one and returns the new count, atomically
--
-- Written only by the API as service_role. Nobody else reads it: the policy
-- below names service_role only so the table satisfies the rule that every
-- public table has a policy, and grants a learner nothing.
-- ═══════════════════════════════════════════════════════════════════════════

create table public.usage_counters (
  bucket text not null,
  day    date not null,
  count  integer not null default 0,
  primary key (bucket, day),
  constraint usage_counters_bucket_shape check (char_length(bucket) between 1 and 200),
  constraint usage_counters_count_pos    check (count >= 0)
);

comment on table public.usage_counters is
  'Daily usage counts shared by every API process (0022). Server only.';

alter table public.usage_counters enable row level security;

create policy "Only the server reads usage counters"
  on public.usage_counters for select to service_role using (true);

revoke all on public.usage_counters from anon, authenticated;

create or replace function public.bump_usage_counter(p_bucket text, p_day date)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  insert into public.usage_counters (bucket, day, count)
  values (p_bucket, p_day, 1)
  on conflict (bucket, day) do update set count = public.usage_counters.count + 1
  returning count into n;

  -- Old days are never read again; trim this bucket's as it is touched.
  delete from public.usage_counters
   where bucket = p_bucket and day < p_day - 7;

  return n;
end;
$$;

revoke execute on function public.bump_usage_counter(text, date) from public, anon, authenticated;
grant execute on function public.bump_usage_counter(text, date) to service_role;
