-- Notebook attachments, phase 4: notes belong to a lesson or a project.
--
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New
-- query). Purely additive — an older client never writes the column and ignores
-- it on read — so ordering against the frontend deploy does not matter.
--
-- WHY
-- The notebook works well and sits entirely beside the rest of the product.
-- Nothing in a lesson links to it and nothing in a note points back, so taking
-- notes on a lesson means opening a second surface and re-establishing the
-- context by hand every time. This column is the join that makes the notebook
-- part of Quantum Codebook rather than an app bundled with it.
--
-- SHAPE
--   { "kind": "lesson" | "project", "id": "<lesson id or project slug>",
--     "label": "<human title at the time of attaching>" }
--
-- `label` is denormalized on purpose. Lesson ids resolve to a live title through
-- the roster in src/lib/lessons.js, but project titles live inside the Projects
-- page's data blob and are not exported anywhere the notebook can cheaply read.
-- Storing the label means the chip always has something true-ish to show, and a
-- fresh lookup still wins where one is available — so a renamed lesson updates,
-- and a renamed project shows its old name until the note is re-attached.
--
-- A lesson id is the content file name (see CLAUDE.md), which is also the
-- routing key, so `/lesson/{id}` is buildable straight from the column with no
-- second lookup.

alter table public.notebook_notes
  add column if not exists attached_to jsonb;

-- "Notes for this lesson" is the query this exists to serve: one user's notes
-- filtered to one attachment target. A jsonb path index keeps that cheap as the
-- note count grows.
create index if not exists notebook_notes_attached_idx
  on public.notebook_notes ((attached_to ->> 'kind'), (attached_to ->> 'id'), user_id)
  where attached_to is not null;

-- Reject a malformed attachment at the boundary rather than letting it reach
-- the UI as a chip with no label and a link to nowhere. Null stays valid: most
-- notes are not attached to anything, and that is the normal case.
alter table public.notebook_notes
  drop constraint if exists notebook_notes_attached_to_shape;
alter table public.notebook_notes
  add constraint notebook_notes_attached_to_shape check (
    attached_to is null
    or (
      jsonb_typeof(attached_to) = 'object'
      and attached_to ->> 'kind' in ('lesson', 'project')
      and coalesce(attached_to ->> 'id', '') <> ''
    )
  );

-- NOTE ON THE PLANNED STATIC GUARD.
-- The phase-4 plan called for extending `npm run check:roster` to flag an
-- attached_to lesson id that no longer exists. That is not implementable as
-- written: attachments live in per-user rows, and check:roster is a static pass
-- over files in the repo — it cannot see anyone's notes. The protection is
-- therefore at render time instead: an id missing from the roster degrades to a
-- plain label with no link rather than a dead one (see resolveAttachment in
-- src/lib/notebook/attachments.js, which is covered by tests).
