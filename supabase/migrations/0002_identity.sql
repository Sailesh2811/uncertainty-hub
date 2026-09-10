-- ═══════════════════════════════════════════════════════════════════════════
-- 0002 — identity: public.profiles, and the trigger that keeps it populated.
--
-- WHAT CHANGED FROM THE OLD SCHEMA
--   * profiles had no CREATE TABLE anywhere in the repo. It was made by hand in
--     the dashboard, so a fresh project could not be built from this codebase
--     and nobody could review its column list. It is written down now.
--   * There was no recorded trigger creating a profile on signup, so whether a
--     row existed depended on which path the user arrived through. Every
--     account gets one now, at signup, in the same transaction.
--   * profiles.email was a hand-maintained copy of auth.users.email that
--     nothing refreshed. It is now maintained by the same trigger, on both
--     insert and update of the source column, so it cannot drift.
--   * Accounts that predate this file get a profile too, via the backfill at
--     the bottom. A signup trigger alone leaves every existing user without
--     one, which is silently broken rather than loudly broken.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

create table public.profiles (
  -- Not a separate id: the profile *is* the user, one row each, and sharing
  -- the key means every join and every policy is `id = auth.uid()` with no
  -- lookup table in between.
  id uuid primary key references auth.users(id) on delete cascade,

  -- A denormalized copy of auth.users.email, for display only. It is here
  -- because auth.users is not readable through the API by the user themselves,
  -- so the settings page would otherwise need a backend round-trip to show the
  -- address someone is signed in with.
  --
  -- It is NEVER a join key -- see the ownership rule in 0001. Kept in step by
  -- sync_profile_email() below; if the two ever disagree, auth.users wins.
  -- Nullable because phone-only identities have no email.
  email text,

  full_name  text,
  bio        text,
  avatar_url text,

  -- A short, unordered, user-authored list, only ever read all at once for one
  -- profile by its owner. A join table would buy referential integrity over a
  -- vocabulary that does not exist and cost a join on every dashboard load.
  interests text[] not null default '{}',

  -- Present from the start rather than added under pressure. The moment there
  -- is a public share feature there is a moderation surface, and a role column
  -- added later needs a backfill plus a rewrite of every policy that consults
  -- it. One column now costs nothing.
  --
  -- Note nothing in the app reads this yet, and no policy grants on it. It is a
  -- place to put the answer, not the answer.
  role text not null default 'learner',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_role_known    check (role in ('learner', 'admin')),
  constraint profiles_email_len     check (email      is null or length(email)      <= 320),
  constraint profiles_full_name_len check (full_name  is null or length(full_name)  <= 120),
  constraint profiles_bio_len       check (bio        is null or length(bio)        <= 2000),
  constraint profiles_avatar_len    check (avatar_url is null or length(avatar_url) <= 2048),
  -- The UI caps at 8; the column allows 12 so a cap change does not need a
  -- migration. Bounded at all so the column cannot be used as free storage.
  constraint profiles_interests_bounded
    check (public.text_array_bounded(interests, 12, 40))
);

comment on table public.profiles is
  'One row per account, created by handle_new_user() at signup. Owner-readable and owner-writable only.';

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ── row level security ─────────────────────────────────────────────────────
-- Read and write are split rather than one `for all` policy: a profile is the
-- only table here where a future feature (public profiles, a shared notebook
-- byline) plausibly widens *read* without widening write, and separate
-- policies mean that change touches one statement.
alter table public.profiles enable row level security;

create policy "Profiles are readable by their owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Insert is granted even though handle_new_user() does the creating. Without
-- it, an account that predates the trigger -- or one whose trigger failed --
-- can never get a profile at all, and the settings page is permanently broken
-- for that user with no way back short of a support ticket.
create policy "Users insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Deliberately no delete policy. A profile is deleted by deleting the account,
-- which cascades. A user deleting their profile row while their account
-- survives is the half-state this file exists to prevent.

-- ── signup ─────────────────────────────────────────────────────────────────
-- SECURITY DEFINER because it runs during signup, before there is a session to
-- satisfy the RLS policies above.
--
-- NOTE ON QUALIFYING: search_path is pinned empty, so every *function* below is
-- schema-qualified. `coalesce` and `nullif` are deliberately not: they are SQL
-- constructs rather than functions, they are not resolved through search_path,
-- and `pg_catalog.nullif(...)` is a hard parse error ("function
-- pg_catalog.nullif(text, unknown) does not exist").
--
-- full_name is read from three places because the three signup paths spell it
-- differently: the email form sends `full_name` (see signUp in
-- frontend/src/lib/auth.js), Google sends `name`, and some providers send
-- neither, in which case the local part of the email is a better default than
-- a blank field.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'name'), ''),
      pg_catalog.split_part(coalesce(new.email, ''), '@', 1),
      'Learner'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  -- A retried signup, or an account that somehow already has a profile, is not
  -- an error worth failing the signup over.
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── email sync ─────────────────────────────────────────────────────────────
-- Fires only when the address actually changes. auth.users is updated on every
-- sign-in (last_sign_in_at), and running a write against profiles on each of
-- those would be pure churn.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (new.email is distinct from old.email)
  execute function public.sync_profile_email();

-- ── accounts that already existed ──────────────────────────────────────────
-- The trigger above fires on INSERT, so it does nothing for accounts created
-- before this file ran. Without this backfill, every existing user has no
-- profile row: their settings page has nothing to read, `getProfile()` returns
-- null, and `user_stats` (which left-joins from profiles) has no row for them
-- either -- so the dashboard reads as if they do not exist.
--
-- That is the normal case whenever the schema is rebuilt on a project whose
-- accounts are being kept, which is exactly what this rebuild did. It is
-- idempotent, so it is harmless on a project with no accounts and harmless if
-- this file is ever re-run.
--
-- The name is derived the same three ways as handle_new_user(), because the
-- alternative is existing users getting a blank name while new ones do not.
insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  u.email,
  coalesce(
    nullif(pg_catalog.btrim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(pg_catalog.btrim(u.raw_user_meta_data ->> 'name'), ''),
    pg_catalog.split_part(coalesce(u.email, ''), '@', 1),
    'Learner'
  ),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;

commit;
