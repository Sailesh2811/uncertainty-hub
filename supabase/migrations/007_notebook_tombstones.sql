-- Notebook sync, phase 1: tombstones.
--
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New
-- query).
--
-- ORDER MATTERS: run this BEFORE deploying the frontend that ships with it.
-- The migration is additive and an older client is unaffected by it (it never
-- writes `deleted_at`, and every existing row keeps `null`, which means
-- "live" — the state those rows are in today). The reverse is not true: the
-- new client writes `deleted_at` on every upsert, so against a table without
-- the column *every note sync fails*, not just deletes. Notes stay safe in
-- localStorage either way — the store swallows the error and keeps the local
-- write — but nothing would reach the server until the column exists.
--
-- Why this column exists. Deleting a note used to `delete` the row outright.
-- That reads as correct until a second device is involved: device B still holds
-- a local copy, and `syncWithRemote()` classifies a local note with no remote
-- row as "a note the server hasn't seen yet" and re-uploads it. So the delete
-- was not merely un-propagated — it was undone, and the note reappeared on the
-- device that deleted it at the next sync. A tombstone is the difference
-- between "the server has never seen this" and "the server saw it and it is
-- gone", which is exactly the distinction the push side was missing.
--
-- Rows are kept, not purged, so a delete can propagate to a device that has
-- been offline for a while. A later migration can hard-delete tombstones past a
-- retention window; until then they are small (content is emptied on delete).

alter table public.notebook_notes
  add column if not exists deleted_at timestamptz;

-- The sync pull fetches this user's rows ordered by recency; without this the
-- planner falls back to the user_id index and re-sorts every note each time.
create index if not exists notebook_notes_user_updated_idx
  on public.notebook_notes(user_id, updated_at desc);

-- Live notes are the common read; keep them cheap as tombstones accumulate.
create index if not exists notebook_notes_live_idx
  on public.notebook_notes(user_id)
  where deleted_at is null;

-- RLS is unchanged: the existing "Users manage their own notes" policy already
-- covers the update that writes `deleted_at`, because a soft delete is an
-- ordinary update on a row the user owns.
