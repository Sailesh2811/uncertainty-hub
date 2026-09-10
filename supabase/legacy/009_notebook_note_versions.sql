-- Notebook version history, phase 3.
--
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New
-- query). Purely additive: an older client never writes to this table and is
-- unaffected by it, so ordering against the frontend deploy does not matter.
--
-- WHY NOW, AND NOT EARLIER
-- Each row holds a full copy of a note's content. Before phase 2 that content
-- could contain megabytes of base64 image data, so twenty versions of a note
-- with three screenshots would have been tens of megabytes for one note. Images
-- are URLs now, so a version is a few kilobytes of text and keeping twenty is
-- cheap. Phase 2 is what makes this affordable.
--
-- WHY THIS IS SERVER-SIDE ONLY
-- Versions are not mirrored into localStorage. The whole problem phase 2 solved
-- was that the notebook shares one ~5 MB browser budget across every note;
-- spending it on twenty historical copies of each would recreate that problem in
-- a worse form. Signed-out users therefore get no history — their safety net
-- remains the explicit JSON export. That is the same line sync already draws.

create table if not exists public.notebook_note_versions (
  id bigint generated always as identity primary key,
  -- Deliberately NOT a foreign key to notebook_notes. A version's whole purpose
  -- is to outlive the note: deleting one snapshots it first, and that snapshot
  -- has to survive the delete to be worth taking. The `on delete cascade` to
  -- auth.users below is the one we do want — a deleted account takes its
  -- history with it.
  note_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled note',
  content jsonb not null default '[]'::jsonb,
  -- Why this version was taken. Shown in the history list, because "restore
  -- this" is a very different decision depending on whether the snapshot was a
  -- routine daily checkpoint or the state right before a delete.
  reason text not null default 'daily'
    check (reason in ('daily', 'manual', 'pre-restore', 'pre-delete', 'pre-conflict', 'pre-import')),
  created_at timestamptz not null default now()
);

-- The history drawer reads one note's versions newest-first; this is that query.
create index if not exists notebook_note_versions_note_idx
  on public.notebook_note_versions(user_id, note_id, created_at desc);

alter table public.notebook_note_versions enable row level security;

drop policy if exists "Users manage their own note versions" on public.notebook_note_versions;
create policy "Users manage their own note versions"
  on public.notebook_note_versions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── retention ───────────────────────────────────────────────────────────────
-- Twenty versions per note, trimmed in the database rather than by the client.
-- A client-side trim is skippable — by a stale tab, a failed request, or a
-- future caller that forgets — and the failure mode is unbounded growth that
-- nobody notices until the table is enormous. Here it cannot be skipped.
--
-- SECURITY DEFINER so the delete is not re-filtered by RLS mid-insert; the
-- WHERE clause pins both note_id and user_id from the row being inserted, so it
-- can only ever touch the same owner's history for the same note.
create or replace function public.trim_notebook_note_versions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.notebook_note_versions v
  where v.note_id = new.note_id
    and v.user_id = new.user_id
    and v.id not in (
      select id
      from public.notebook_note_versions
      where note_id = new.note_id
        and user_id = new.user_id
      order by created_at desc, id desc
      limit 20
    );
  return null; -- AFTER trigger; the return value is ignored
end;
$$;

drop trigger if exists trim_notebook_note_versions_after_insert on public.notebook_note_versions;
create trigger trim_notebook_note_versions_after_insert
  after insert on public.notebook_note_versions
  for each row execute function public.trim_notebook_note_versions();

-- ── tombstone purge support ─────────────────────────────────────────────────
-- Closes the gap left open by migration 008. Deleted notes are tombstones (007)
-- so the delete can propagate and be undone; their images were therefore left
-- in Storage, because an undo that comes back with every image broken is worse
-- than an orphaned file. The client now retires tombstones past a retention
-- window and deletes their assets at the same time — the first moment a note is
-- genuinely unrecoverable. This index is the lookup that pass performs.
create index if not exists notebook_notes_tombstone_idx
  on public.notebook_notes(user_id, deleted_at)
  where deleted_at is not null;
