-- Saved sandbox circuits, synced to the account rather than the browser.
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
--
-- Why this file exists: the Circuit Studio has always stored projects in
-- localStorage only, so a circuit built on one machine did not exist on
-- another, and clearing site data threw the lot away. The browser store stays
-- as the signed-out path; this is the signed-in one.
--
-- Keyed on user_id uuid, never on email — see the note in 004/005. Supabase
-- lets a user change their email, and auth.users.email is null for phone- and
-- OAuth-only identities, so an email join key silently forks one account.

create table if not exists public.saved_circuits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  -- The portable circuit form from lib/quantum/persistence.js: id-free, so it
  -- stays valid as gate ids are regenerated on load. Stored as jsonb rather
  -- than text so a future migration can query inside it.
  circuit jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Saving under a name that already exists is an overwrite, not a duplicate.
  -- The route relies on this constraint for its upsert.
  constraint saved_circuits_name_not_blank check (length(btrim(name)) > 0),
  constraint saved_circuits_user_name_unique unique (user_id, name)
);

create index if not exists saved_circuits_user_updated_idx
  on public.saved_circuits (user_id, updated_at desc);

-- ── updated_at ──────────────────────────────────────────────────────────────
-- Maintained in the database so it cannot drift when a write path forgets it.

create or replace function public.touch_saved_circuits_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_saved_circuits_updated_at on public.saved_circuits;
create trigger trg_saved_circuits_updated_at
  before update on public.saved_circuits
  for each row execute function public.touch_saved_circuits_updated_at();

-- ── Row Level Security ──────────────────────────────────────────────────────
-- Same caveat as 002/003: app/db.py builds its client from the service_role
-- key, which bypasses RLS, so the route's auth check plus its
-- `.eq("user_id", user.id)` filter are what protect these rows in practice.
-- This policy is what protects them on any path that reaches the database with
-- a *user* token, and is defence in depth if that key is ever downgraded.

alter table public.saved_circuits enable row level security;

drop policy if exists "Users manage their own saved circuits" on public.saved_circuits;
create policy "Users manage their own saved circuits"
  on public.saved_circuits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── Verify ──────────────────────────────────────────────────────────────────
-- Must show rowsecurity = true.
--   select tablename, rowsecurity
--   from pg_tables
--   where schemaname = 'public' and tablename = 'saved_circuits';
--
-- Must return no rows (every circuit belongs to a live account).
--   select count(*) from public.saved_circuits sc
--   left join auth.users u on u.id = sc.user_id
--   where u.id is null;
