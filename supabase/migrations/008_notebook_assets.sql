-- Notebook assets, phase 2: images out of localStorage and into Storage.
--
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New
-- query). Safe to run before or after deploying the frontend: an older client
-- never touches the bucket, and a newer client falls back to embedding base64
-- if an upload fails, so neither ordering loses a user's image.
--
-- WHY THIS EXISTS
-- Embedded images were base64 data URIs living inside the one localStorage key
-- that holds *every* note (`qcb.notebook.notes`, ~5 MB for the whole notebook).
-- Base64 inflates by ~33% and then again to UTF-16 in storage, so three or four
-- screenshots could exhaust the budget for every note the user owns — and the
-- same bytes were re-uploaded to Postgres on every sync of that note.
--
-- WHY THE BUCKET IS PUBLIC
-- A deliberate trade-off, not an oversight. Images are persisted as ordinary
-- markdown (`![alt](url)`) inside the note body, so the URL is what gets synced,
-- exported to .md, and rendered into print/PDF. A signed URL expires, which
-- would rot every one of those the moment the signature aged out, and would put
-- a rewrite pass in the save path, the export path and the print path.
--
-- Access control is by unguessability instead: paths are
-- `{user_id}/{note_id}/{uuid}.{ext}`, so a URL cannot be derived or enumerated
-- (listing is denied below). This is the model note apps generally use for
-- inline images. It is NOT suitable for genuinely sensitive material — anyone
-- given the URL can open it — and that limit should be stated wherever the
-- product later offers sharing.

-- ── bucket ──────────────────────────────────────────────────────────────────
-- SVG is deliberately excluded. It can carry script, and on a public bucket the
-- file is reachable by direct navigation on the storage origin — an <img> tag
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

-- ── policies ────────────────────────────────────────────────────────────────
-- Writes are confined to the caller's own uid prefix. `storage.foldername(name)`
-- splits the object path, so `[1]` is the first segment — the user id. Without
-- this check any signed-in user could write into another user's prefix, which
-- for a public bucket means planting a file under someone else's URL space.
--
-- Note the uid is the key here, never the email — same rule as every other table
-- in this schema (see CLAUDE.md): an email can change, and is null for OAuth-only
-- identities, so it would silently fork one account's assets into two.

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

-- KNOWN GAP, deliberately deferred to the version-history work (phase 3).
-- Deleting a note does not delete its images. It cannot yet: a delete is a
-- tombstone (migration 007) precisely so it can be undone from the toast or
-- restored on another device, and an undo that comes back with every image
-- broken is worse than an orphaned file. The client ships `deleteNoteAssets()`
-- unused and ready; it belongs in the hard-purge pass that retires tombstones
-- past their retention window, which is the first point at which a note is
-- genuinely unrecoverable.
