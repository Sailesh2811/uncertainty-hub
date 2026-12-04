-- ═══════════════════════════════════════════════════════════════════════════
-- A minimal stand-in for the parts of Supabase that the migrations depend on.
--
-- This is NOT part of the deployed schema and must never be run against the
-- real project -- it creates `auth` and `storage` objects that Supabase already
-- owns. It exists so `supabase/tests/run.sh` can apply the reset and the whole
-- migration series to a throwaway local Postgres and prove they work, instead
-- of finding out in the SQL editor against live data.
--
-- Only what the migrations actually touch is stubbed, and each stub matches the
-- real thing in the way the migrations use it:
--   auth.users              id, email, raw_user_meta_data (+ the triggers we add)
--   auth.uid()              reads the request's JWT sub claim
--   storage.buckets/objects the columns 0005 inserts and filters on
--   storage.foldername()    splits an object path into segments
--   storage.protect_delete() refuses direct SQL deletes on storage tables
--   anon / authenticated / service_role   the roles the grants name
-- ═══════════════════════════════════════════════════════════════════════════

create schema if not exists auth;
create schema if not exists storage;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

grant usage on schema auth, storage to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- The real auth.uid() reads the verified JWT that PostgREST puts into the
-- session's GUCs. Tests impersonate a user with:
--   set local role authenticated;
--   set local request.jwt.claim.sub = '<uuid>';
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant execute on function auth.uid() to anon, authenticated, service_role;

create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id),
  name text not null,
  owner uuid,
  -- Supabase fills this from the upload ({size, mimetype, ...}); 0023 reads it.
  metadata jsonb
);

alter table storage.objects enable row level security;

create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select string_to_array(name, '/');
$$;

-- Supabase forbids deleting storage rows from SQL, and the harness has to
-- reproduce that or it will pass a reset script that fails against the real
-- project. It did exactly that once: the first version of 000_hard_reset.sql
-- opened with `delete from storage.objects`, the stub had no objection, and the
-- live run stopped on
--
--   ERROR: 42501: Direct deletion from storage tables is not allowed.
--          Use the Storage API instead.
--
-- A stub that is more permissive than the real thing is worse than no stub: it
-- reports PASS for something that cannot work.
--
-- FOR EACH STATEMENT, NOT FOR EACH ROW. This is the detail that matters and it
-- was got wrong first time. The live project that produced the error above has
-- no `notebook-assets` bucket at all, so the delete matched nothing -- and it
-- still failed. A row-level trigger cannot do that: with no rows it never
-- fires, which is exactly why the row-level version of this stub passed a
-- statement that could not run. The guard refuses the *statement*, whatever it
-- would have matched.
create or replace function storage.protect_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception
    using errcode = '42501',
          message = 'Direct deletion from storage tables is not allowed. Use the Storage API instead.',
          hint    = 'This prevents accidental data loss from orphaned objects.';
end;
$$;

drop trigger if exists protect_delete_objects on storage.objects;
create trigger protect_delete_objects
  before delete on storage.objects
  for each statement execute function storage.protect_delete();

drop trigger if exists protect_delete_buckets on storage.buckets;
create trigger protect_delete_buckets
  before delete on storage.buckets
  for each statement execute function storage.protect_delete();


-- ── seed ───────────────────────────────────────────────────────────────────
-- A bucket with a file in it, so the reset runs against storage that is not
-- empty. The statement-level trigger above does not need this to fire -- that
-- is the whole point of it being statement-level -- but a reset tested only
-- against empty storage is not tested against the case it exists for.
insert into storage.buckets (id, name, public)
values ('notebook-assets', 'notebook-assets', true)
on conflict (id) do nothing;

insert into storage.objects (bucket_id, name)
values ('notebook-assets', '11111111-1111-1111-1111-111111111111/diagram.png');

-- An account that predates the schema, which is the situation on any project
-- whose users are being kept through a rebuild. It exists before 0002 runs, so
-- the signup trigger will never fire for it -- only the backfill at the bottom
-- of 0002 can give it a profile. Without this seed that backfill is untested,
-- and "26 users with no profile row" is a silent failure: nothing errors, the
-- dashboard is simply empty for everyone who already had an account.
insert into auth.users (id, email, raw_user_meta_data)
values (
  '99999999-9999-9999-9999-999999999999',
  'existing@example.com',
  '{"name": "Existing Learner"}'::jsonb
);
