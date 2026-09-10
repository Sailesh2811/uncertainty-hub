-- ═══════════════════════════════════════════════════════════════════════════
-- 0005 — the Research Notebook.
--
--   notebook_notes          the notes themselves, with tombstones
--   notebook_note_versions  snapshot history, trimmed to 20 per note
--   notebook_shares         published read-only projections, by secret slug
--   storage: notebook-assets  inline images, one prefix per user
--
-- The notebook is local-first: localStorage is the working copy and these
-- tables are what a signed-in user syncs across devices. Two consequences run
-- through the whole file.
--
--   * A note id is client-generated text, not a uuid the server hands out. It
--     has to exist before there is any network, and it has to survive signing
--     in later, so the id is the client's to mint.
--   * A delete is a tombstone (deleted_at), not a row removal. The delete has
--     to propagate to other devices and still be undoable from the toast; a
--     removed row is indistinguishable from a row that never synced.
--
-- WHAT CHANGED FROM THE OLD SCHEMA
--   * Six migrations (001, 007, 008, 009, 010, 011) are folded into one file,
--     so the shape of a note is readable in one place instead of being the sum
--     of an original table and four later ALTERs.
--   * updated_at is now maintained by the shared trigger. It was written by the
--     client on every push, which meant a note's sync watermark was whatever
--     the browser's clock said.
--   * Notes and shares carry per-user quotas; neither had a ceiling.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── notes ──────────────────────────────────────────────────────────────────
create table public.notebook_notes (
  -- Client-generated, and therefore the primary key as-is. See the header.
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  title   text  not null default 'Untitled note',
  -- The TipTap document. jsonb, so a future query can reach inside it -- the
  -- attachment index below already does exactly that.
  content jsonb not null default '[]'::jsonb,

  tags   text[] not null default '{}',
  folder text   not null default 'General',
  pinned boolean not null default false,

  template_type text,

  -- What this note is about, when it was opened from a lesson or a project:
  -- {"kind": "lesson"|"project", "id": "<content id>"}. A lesson id is the
  -- content file name, which is also the routing key, so `/lesson/{id}` is
  -- buildable straight from the column with no second lookup.
  attached_to jsonb,

  -- Tombstone. Null means live. See the header for why a delete is not a
  -- delete.
  deleted_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint notebook_notes_id_shape
    check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  constraint notebook_notes_title_len    check (length(title)  <= 300),
  constraint notebook_notes_folder_len   check (length(folder) between 1 and 120),
  constraint notebook_notes_template_len check (template_type is null or length(template_type) <= 64),
  constraint notebook_notes_tags_bounded check (public.text_array_bounded(tags, 30, 60)),
  -- 2 MB of document, matching MAX_SHARE_BYTES in lib/notebook/sharing.js so a
  -- note can never grow past what it is allowed to publish. Images live in
  -- Storage, not inline, so a note near this ceiling is not one anyone typed.
  constraint notebook_notes_content_size check (pg_column_size(content) <= 2097152),
  -- Reject a malformed attachment at the boundary rather than letting it reach
  -- the UI as a chip with no label and a link to nowhere. Null stays valid:
  -- most notes are attached to nothing, and that is the normal case.
  constraint notebook_notes_attached_to_shape check (
    attached_to is null
    or (
      jsonb_typeof(attached_to) = 'object'
      and attached_to ->> 'kind' in ('lesson', 'project')
      and public.is_content_id(attached_to ->> 'id')
    )
  )
);

comment on table public.notebook_notes is
  'Research Notebook notes. Local-first: client-generated text ids, and a delete is a deleted_at tombstone so it can propagate and be undone.';

create index notebook_notes_user_idx
  on public.notebook_notes (user_id);

-- "Notes for this lesson" -- one user's notes filtered to one attachment
-- target. Partial, because most notes are attached to nothing and there is no
-- reason to index them here.
create index notebook_notes_attached_idx
  on public.notebook_notes ((attached_to ->> 'kind'), (attached_to ->> 'id'), user_id)
  where attached_to is not null;

-- The retention pass that retires old tombstones and deletes their assets.
create index notebook_notes_tombstone_idx
  on public.notebook_notes (user_id, deleted_at)
  where deleted_at is not null;

-- NO updated_at TRIGGER ON THIS TABLE, AND THAT IS DELIBERATE.
--
-- Everywhere else in this schema updated_at is the database's to stamp. Here it
-- is the client's, because it is not an audit timestamp at all -- it is the
-- note's edit time, and the sync loop uses it as a vector clock.
--
-- reconcileNote() in lib/notebook/notebookStore.js compares the row's
-- updated_at against the watermark the client recorded when it last pushed
-- (`syncedAt`, which is the client's own updatedAt for that push). Restamping
-- the row with server now() makes remote.updatedAt later than that watermark on
-- every single row, so the very next pull reads `moved = true` for notes nobody
-- touched: a clean note is re-adopted on every sync, and a note edited since is
-- declared a conflict and breeds a "conflicted copy from another device" beside
-- itself, forever.
--
-- The two clocks are not comparable and must not be mixed. notebook_shares just
-- below does take the trigger, because its updated_at is only ever displayed
-- ("published 2 days ago") and never reconciled against anything.

-- 'id' is passed because the sync pushes notes by upsert: editing a note the
-- user already has must stay possible at the cap. See enforce_row_quota.
create trigger trg_notebook_notes_quota
  before insert on public.notebook_notes
  for each row execute function public.enforce_row_quota('2000', 'id');

alter table public.notebook_notes enable row level security;

create policy "Users manage their own notes"
  on public.notebook_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── version history ────────────────────────────────────────────────────────
-- Deliberately NOT a foreign key to notebook_notes. A version's whole purpose
-- is to outlive the note: deleting one snapshots it first, and that snapshot
-- has to survive the delete to be worth taking. The cascade to auth.users is
-- the one we do want -- a deleted account takes its history with it.
create table public.notebook_note_versions (
  id bigint generated always as identity primary key,

  note_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,

  title   text  not null default 'Untitled note',
  content jsonb not null default '[]'::jsonb,

  -- Why this version was taken. Shown in the history list, because "restore
  -- this" is a very different decision depending on whether the snapshot was a
  -- routine daily checkpoint or the state right before a delete.
  reason text not null default 'daily',

  created_at timestamptz not null default now(),

  constraint notebook_note_versions_reason_known
    check (reason in ('daily', 'manual', 'pre-restore', 'pre-delete', 'pre-conflict', 'pre-import')),
  constraint notebook_note_versions_content_size
    check (pg_column_size(content) <= 2097152)
);

comment on table public.notebook_note_versions is
  'Snapshot history, at most 20 per note (trimmed by trigger). No FK to notebook_notes on purpose: a version must outlive its note.';

-- The history drawer reads one note's versions newest-first; this is that query,
-- and it is also what the trim below scans.
create index notebook_note_versions_note_idx
  on public.notebook_note_versions (user_id, note_id, created_at desc);

alter table public.notebook_note_versions enable row level security;

create policy "Users manage their own note versions"
  on public.notebook_note_versions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Twenty versions per note, trimmed in the database rather than by the client.
-- A client-side trim is skippable -- by a stale tab, a failed request, or a
-- future caller that forgets -- and the failure mode is unbounded growth that
-- nobody notices until the table is enormous. Here it cannot be skipped, which
-- is also why this table needs no enforce_row_quota trigger: the trim is the
-- quota, and it is a better one because it keeps the newest rows.
--
-- SECURITY DEFINER so the delete is not re-filtered by RLS mid-insert; the
-- WHERE clause pins both note_id and user_id from the row being inserted, so it
-- can only ever touch the same owner's history for the same note.
create or replace function public.trim_notebook_note_versions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notebook_note_versions v
  where v.note_id = new.note_id
    and v.user_id = new.user_id
    and v.id not in (
      select v2.id
        from public.notebook_note_versions v2
       where v2.note_id = new.note_id
         and v2.user_id = new.user_id
       order by v2.created_at desc, v2.id desc
       limit 20
    );
  return null; -- AFTER trigger; the return value is ignored
end;
$$;

create trigger trim_notebook_note_versions_after_insert
  after insert on public.notebook_note_versions
  for each row execute function public.trim_notebook_note_versions();

-- ── shares ─────────────────────────────────────────────────────────────────
create table public.notebook_shares (
  -- Random, unguessable, and the public identifier. Generated client-side so
  -- the URL can be shown immediately without a round trip.
  slug text primary key,

  note_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,

  title text not null default 'Untitled note',

  -- The report projection, already flattened. The viewer renders it directly
  -- rather than re-deriving the frame, so a change to the projection rules can
  -- never retroactively rearrange something already shared.
  report jsonb not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint notebook_shares_slug_shape check (slug ~ '^[A-Za-z0-9_-]{12,64}$'),
  constraint notebook_shares_title_len  check (length(title) <= 300),
  -- Mirrors MAX_SHARE_BYTES in frontend/src/lib/notebook/sharing.js. The client
  -- refuses a larger report with a readable message; this is the backstop.
  constraint notebook_shares_report_size check (pg_column_size(report) <= 2097152)
);

comment on table public.notebook_shares is
  'Published read-only note projections. Access control is the unguessable slug: SELECT is granted to everyone, including signed-out visitors.';

-- "Is this note already shared?" runs every time a note is opened.
create index notebook_shares_note_idx
  on public.notebook_shares (user_id, note_id);

create trigger trg_notebook_shares_updated_at
  before update on public.notebook_shares
  for each row execute function public.touch_updated_at();

-- 'slug' is passed because re-publishing a note upserts its existing share.
create trigger trg_notebook_shares_quota
  before insert on public.notebook_shares
  for each row execute function public.enforce_row_quota('200', 'slug');

alter table public.notebook_shares enable row level security;

-- READ IS PUBLIC, AND THAT IS THE POINT.
-- Anyone holding the slug can read the row, including signed-out visitors --
-- that is what makes a share link work. Access control is the unguessable slug,
-- exactly as with the assets bucket below. Nothing lands here that its owner
-- did not explicitly publish, and revoking removes the row outright.
--
-- Note this policy grants select on ALL rows, not just one: postgrest applies
-- the caller's `slug` filter on top. There is nothing useful to enumerate
-- through the API -- a select without a slug is bounded by the API's row limit
-- and returns rows the caller cannot map back to anyone -- but this is
-- deliberately a "secret URL" model and not an authorization model. Anything
-- genuinely sensitive should not be published here.
create policy "Shared notes are publicly readable"
  on public.notebook_shares for select
  using (true);

create policy "Users publish their own shares"
  on public.notebook_shares for insert
  with check (auth.uid() = user_id);

create policy "Users update their own shares"
  on public.notebook_shares for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users revoke their own shares"
  on public.notebook_shares for delete
  using (auth.uid() = user_id);

commit;

-- ── storage: notebook-assets ───────────────────────────────────────────────
-- Outside the transaction above: storage.buckets is Supabase's table, and
-- rolling back a failed insert into it alongside our own DDL is not something
-- to rely on.
--
-- Public bucket, one prefix per user (`<uid>/<file>`). Same secret-URL model as
-- shares: anyone given the URL can open the image. That is right for notebook
-- illustrations and wrong for anything genuinely sensitive, and that limit is
-- stated wherever the product offers sharing.
--
-- SVG is deliberately excluded. It can carry script, and on a public bucket the
-- file is reachable by direct navigation on the storage origin -- an <img> tag
-- would not execute it, but the raw URL would.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notebook-assets',
  'notebook-assets',
  true,
  10485760, -- 10 MB; the client refuses larger before it ever uploads
  array['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Writes are confined to the caller's own uid prefix. `storage.foldername(name)`
-- splits the object path, so `[1]` is the first segment -- the user id. Without
-- this check any signed-in user could write into another user's prefix, which on
-- a public bucket means planting a file under someone else's URL space.
--
-- The uid is the key here, never the email -- the same rule as every table in
-- this schema.
drop policy if exists "Notebook assets are publicly readable" on storage.objects;
create policy "Notebook assets are publicly readable"
  on storage.objects for select
  using (bucket_id = 'notebook-assets');

drop policy if exists "Users upload notebook assets under their own prefix" on storage.objects;
create policy "Users upload notebook assets under their own prefix"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'notebook-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own notebook assets" on storage.objects;
create policy "Users update their own notebook assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'notebook-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete their own notebook assets" on storage.objects;
create policy "Users delete their own notebook assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'notebook-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- KNOWN GAP, unchanged by this rebuild. Deleting a note does not delete its
-- images at that moment: a delete is a tombstone precisely so it can be undone,
-- and an undo that comes back with every image broken is worse than a briefly
-- orphaned file. The client's retention pass deletes the assets when it retires
-- the tombstone, which is the first point at which the note is unrecoverable.
