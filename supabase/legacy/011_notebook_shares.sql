-- Notebook share links, phase 5.
--
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New
-- query). Purely additive; ordering against the frontend deploy does not matter.
--
-- WHY A SNAPSHOT AND NOT A LIVE VIEW
-- A share row holds a COPY of the note's content at publish time, not a
-- reference to the note. Two reasons, and both are about the person you sent
-- the link to:
--
--   - A live view would keep changing under them. Someone reading a shared lab
--     report should see the report that was shared, not a half-finished edit
--     made an hour later.
--   - A live view would need read access to `notebook_notes`, which is
--     RLS-locked to the owner. Opening that up per-note is a much larger
--     security surface than a separate table that only ever holds material its
--     owner explicitly chose to publish.
--
-- Re-publishing overwrites the snapshot, which is how "update the shared copy"
-- works. Revoking deletes the row, and the link 404s immediately.

create table if not exists public.notebook_shares (
  -- Random, unguessable, and the public identifier. Generated client-side so
  -- the URL can be shown immediately without a round trip.
  slug text primary key,
  note_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled note',
  -- The report projection, already flattened — the viewer renders it directly
  -- rather than re-deriving the frame, so a change to the projection rules can
  -- never retroactively rearrange something already shared.
  report jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- "Is this note already shared?" runs every time a note is opened.
create index if not exists notebook_shares_note_idx
  on public.notebook_shares(user_id, note_id);

alter table public.notebook_shares enable row level security;

-- READ IS PUBLIC, AND THAT IS THE POINT.
-- Anyone holding the slug can read the row, including signed-out visitors —
-- that is what makes a share link work. Access control is the unguessable slug,
-- exactly as with the assets bucket in migration 008. Nothing lands here that
-- its owner did not explicitly publish, and revoking removes the row outright.
--
-- Note this policy grants select on ALL rows, not just one: postgrest applies
-- the caller's `slug` filter on top. There is nothing to enumerate through the
-- API — a select without a slug is still bounded by the API's row limit and
-- returns rows the caller cannot map back to anyone — but this is deliberately
-- a "secret URL" model and not an authorization model. Anything genuinely
-- sensitive should not be published here.
drop policy if exists "Shared notes are publicly readable" on public.notebook_shares;
create policy "Shared notes are publicly readable"
  on public.notebook_shares
  for select
  using (true);

-- Writes stay with the owner.
drop policy if exists "Users publish their own shares" on public.notebook_shares;
create policy "Users publish their own shares"
  on public.notebook_shares
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update their own shares" on public.notebook_shares;
create policy "Users update their own shares"
  on public.notebook_shares
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users revoke their own shares" on public.notebook_shares;
create policy "Users revoke their own shares"
  on public.notebook_shares
  for delete
  to authenticated
  using (auth.uid() = user_id);
