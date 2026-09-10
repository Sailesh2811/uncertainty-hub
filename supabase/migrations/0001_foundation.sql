-- ═══════════════════════════════════════════════════════════════════════════
-- 0001 — foundation: the helpers every later file builds on.
--
-- Nothing here is application data. It is the small set of functions that the
-- rest of the schema shares so that the same rule is not written eleven
-- slightly different ways across eleven tables. The old schema had exactly
-- that problem: `touch_saved_circuits_updated_at` existed in a migration,
-- `trg_saved_code_updated_at` was referenced by the backend but defined
-- nowhere in the repo, and two other tables maintained updated_at from the
-- client and drifted whenever a write path forgot.
--
-- CONVENTIONS THE WHOLE SCHEMA FOLLOWS
--   * Ownership is `user_id uuid not null references auth.users(id)
--     on delete cascade`. Never an email: Supabase lets a user change theirs,
--     and it is null for OAuth- and phone-only identities, so an email key
--     silently forks one account into two.
--   * Every table has RLS enabled and an owner-only policy. Since 0002 the
--     backend calls Postgres as the *caller* (their JWT), not as service_role,
--     so these policies are the real authorization boundary and not decoration.
--   * Timestamps are timestamptz and named `*_at`. Whole days are `date`, in
--     UTC, and only where a day is genuinely what is being stored.
--   * Content ids (lesson_id, project_slug, achievement_key) are text and match
--     the file names in the repo. There is deliberately no content table to
--     point a foreign key at: the curriculum lives in git, is deployed with the
--     frontend, and a database copy of it would be a second source of truth
--     that can disagree with the one users actually read.
--   * Indexes are named `<table>_<columns>_idx`, constraints
--     `<table>_<subject>_<rule>`.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── updated_at ─────────────────────────────────────────────────────────────
-- One function, attached to every mutable table. Keeping the clock in the
-- database means a write path that forgets to set it cannot produce a row that
-- claims to be older than it is -- and "newest first" is how almost every list
-- in this app is ordered, so a stale updated_at is a visibly wrong UI.
--
-- search_path is pinned empty and every name qualified so the function cannot
-- be redirected by a caller's search_path.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.touch_updated_at() is
  'BEFORE UPDATE trigger: stamps updated_at = now(). Attach to every table with an updated_at column.';

-- ── content identifiers ────────────────────────────────────────────────────
-- A lesson id is its content file name (backend/content/<level>/<id>.json), a
-- project id is its route slug. Both are lowercase, and both reach the database
-- straight from a URL segment. This bounds what can be stored under one:
-- without it, `lesson_id` is an unbounded text column that a client can fill
-- with anything, and the progress table becomes free storage.
--
-- The check is on shape only, never on membership. Membership is the roster's
-- job (`npm run check:roster`), and a database that rejected an id the repo has
-- not deployed yet would make every content release a two-step deploy.
create or replace function public.is_content_id(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value ~ '^[a-z0-9][a-z0-9_-]{0,79}$';
$$;

comment on function public.is_content_id(text) is
  'Shape check for lesson ids and project slugs: lowercase, 1-80 chars, [a-z0-9_-]. Shape only, never membership.';

-- ── bounded text arrays ────────────────────────────────────────────────────
-- Generalises what migration 006 wrote inline for profiles.interests. Postgres
-- rejects a subquery inside a CHECK constraint outright (0A000), but a call to
-- an IMMUTABLE function is a legal constraint expression and its body may
-- contain whatever it likes -- which is what lets this walk the array.
create or replace function public.text_array_bounded(
  vals text[], max_items int, max_len int
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select vals is null
      or (coalesce(pg_catalog.array_length(vals, 1), 0) <= max_items
          and not exists (
            select 1
              from pg_catalog.unnest(vals) v
             where pg_catalog.length(v) < 1 or pg_catalog.length(v) > max_len
          ));
$$;

comment on function public.text_array_bounded(text[], int, int) is
  'True when every element is 1..max_len chars and there are at most max_items of them. Null passes.';

-- ── per-user row quotas ────────────────────────────────────────────────────
-- A public launch means anyone can create an account, and every user-owned
-- table here accepts unbounded inserts. A quota is the difference between one
-- abusive account costing a few megabytes and it costing the database.
--
-- Enforced here rather than in the API because the API is not the only writer:
-- the notebook and the sharing flow write to postgrest directly from the
-- browser, so a limit that lives in a FastAPI route does not apply to them.
--
-- Usage: as a BEFORE INSERT row trigger, with the cap as the first argument.
--   create trigger trg_x_quota before insert on public.x
--     for each row execute function public.enforce_row_quota('200');
--
-- THE SECOND ARGUMENT IS NOT OPTIONAL ON A TABLE THAT IS UPSERTED INTO.
-- `insert ... on conflict do update` fires BEFORE INSERT triggers before it
-- discovers the conflict, so on an upsert table a bare quota rejects the
-- *overwrite* of a row that already exists once the user is at the cap -- they
-- would be unable to re-save work they had already saved. Passing the name of
-- the column the upsert conflicts on lets this recognise a replacement and let
-- it through:
--   for each row execute function public.enforce_row_quota('300', 'name');
--
-- Cost is one indexed count per insert. Every table this is attached to has an
-- index leading with user_id, so at these caps it is an index-only scan of at
-- most a few hundred rows. It is not free, and it does not belong on a table
-- that takes high-frequency writes.
create or replace function public.enforce_row_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap       int  := (tg_argv[0])::int;
  key_col   text := case when tg_nargs > 1 then tg_argv[1] else null end;
  replacing bool := false;
  used      int;
begin
  if key_col is not null then
    execute format(
      'select exists (select 1 from %I.%I where user_id = $1 and %I::text = $2)',
      tg_table_schema, tg_table_name, key_col
    )
    into replacing
    using new.user_id, (pg_catalog.to_jsonb(new) ->> key_col);

    -- Replacing a row the user already owns does not grow the table, so the
    -- cap has nothing to say about it.
    if replacing then
      return new;
    end if;
  end if;

  execute format(
    'select count(*) from %I.%I where user_id = $1',
    tg_table_schema, tg_table_name
  ) into used using new.user_id;

  if used >= cap then
    -- 54000 is program_limit_exceeded. postgrest maps it to a 500, so the
    -- callers that can hit this translate the message; the important part is
    -- that the row is refused rather than silently accepted.
    raise exception
      using errcode = '54000',
            message = format('Limit reached: at most %s rows per user in %I.', cap, tg_table_name),
            hint    = 'Delete something you no longer need, then try again.';
  end if;

  return new;
end;
$$;

comment on function public.enforce_row_quota() is
  'BEFORE INSERT trigger: refuses the insert once the owner already has tg_argv[0] rows. Pass the upsert conflict column as tg_argv[1] on any table that is upserted into.';

commit;
