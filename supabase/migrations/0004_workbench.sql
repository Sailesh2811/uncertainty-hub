-- ═══════════════════════════════════════════════════════════════════════════
-- 0004 — workbench: what the user saves out of the Compiler and the Sandbox.
--
--   saved_code      Python/Qiskit snippets from the Compiler
--   saved_circuits  portable circuits from the Circuit Sandbox
--
-- WHAT CHANGED FROM THE OLD SCHEMA
--   * saved_code had no CREATE TABLE in the repo, and the trigger the update
--     route relies on (trg_saved_code_updated_at) was defined nowhere at all --
--     so on a fresh project, editing a snippet would have left updated_at at
--     the creation time and quietly scrambled the "newest first" list.
--   * Both tables now share public.touch_updated_at() instead of one having a
--     bespoke touch_saved_circuits_updated_at().
--   * Every text column is bounded, and both tables carry a per-user row quota.
--     Neither had any ceiling before; a script could fill either one.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── saved_code ─────────────────────────────────────────────────────────────
-- Titles are deliberately not unique per user. Two snippets called "scratch"
-- is a normal thing for someone to want, and the Compiler's save flow creates
-- rather than overwrites -- which is the opposite of the Sandbox below, and the
-- difference is intentional in each case.
create table public.saved_code (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  title text not null,
  code  text not null,

  -- The Compiler is Python today. `language` is here so that saving a QASM or
  -- OpenQASM buffer later is a value, not a migration plus a backfill of every
  -- existing row to a column that has no sensible default after the fact.
  language text not null default 'python',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint saved_code_title_not_blank check (length(btrim(title)) > 0),
  constraint saved_code_title_len       check (length(title) <= 200),
  -- 200k characters is far past anything the editor is used for and still small
  -- enough that a hostile client cannot use the row as a blob store.
  constraint saved_code_len             check (length(code) <= 200000),
  constraint saved_code_language_known  check (language in ('python', 'qasm'))
);

comment on table public.saved_code is
  'Compiler snippets. Titles are not unique: saving creates a new snippet, it does not overwrite by name.';

create index saved_code_user_updated_idx
  on public.saved_code (user_id, updated_at desc);

create trigger trg_saved_code_updated_at
  before update on public.saved_code
  for each row execute function public.touch_updated_at();

create trigger trg_saved_code_quota
  before insert on public.saved_code
  for each row execute function public.enforce_row_quota('300');

alter table public.saved_code enable row level security;

create policy "Users manage their own saved code"
  on public.saved_code for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── saved_circuits ─────────────────────────────────────────────────────────
-- Here a name *is* unique per user, because the Sandbox's save menu means
-- overwrite when you reuse a name -- which is what the UI already implies. The
-- route upserts on this constraint rather than making the client check then
-- write and race itself.
create table public.saved_circuits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  name text not null,

  -- The portable circuit form from lib/quantum/persistence.js: id-free, so it
  -- stays valid as gate ids are regenerated on load. jsonb rather than text so
  -- a later migration can query inside it -- "how many saved circuits use a
  -- conditional gate?" is answerable without parsing every row in the client.
  circuit jsonb not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint saved_circuits_name_not_blank check (length(btrim(name)) > 0),
  constraint saved_circuits_name_len       check (length(name) <= 120),
  constraint saved_circuits_user_name_unique unique (user_id, name),
  -- Mirrors MAX_CIRCUIT_BYTES in backend/app/routes/saved_circuits.py. The API
  -- check gives the friendlier 413; this one is what holds when something
  -- writes to postgrest without going through the API.
  constraint saved_circuits_size check (pg_column_size(circuit) <= 262144),
  -- An object, not an array or a bare scalar. Cheap, and it stops a malformed
  -- body becoming a row the composer crashes on when it loads it back.
  constraint saved_circuits_shape check (jsonb_typeof(circuit) = 'object')
);

comment on table public.saved_circuits is
  'Sandbox circuits, one per (user, name). Saving under an existing name overwrites, via the unique constraint.';

create index saved_circuits_user_updated_idx
  on public.saved_circuits (user_id, updated_at desc);

create trigger trg_saved_circuits_updated_at
  before update on public.saved_circuits
  for each row execute function public.touch_updated_at();

-- 'name' is passed because this table is upserted into: overwriting a circuit
-- the user already has must stay possible at the cap. See enforce_row_quota.
create trigger trg_saved_circuits_quota
  before insert on public.saved_circuits
  for each row execute function public.enforce_row_quota('300', 'name');

alter table public.saved_circuits enable row level security;

create policy "Users manage their own saved circuits"
  on public.saved_circuits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

commit;
