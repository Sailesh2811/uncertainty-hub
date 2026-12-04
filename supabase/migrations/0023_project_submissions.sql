-- ═══════════════════════════════════════════════════════════════════════════
-- 0023 — project submissions: coursework handed in from the assessment page.
--
--   project_submissions             one row per file a learner hands in
--   storage: project-submissions    private bucket, one prefix per user
--
-- The other half of the "Change in Assessments portal" ticket, proctored
-- contests, is 0024.
--
-- THE BUCKET IS PRIVATE
-- ---------------------
-- Unlike notebook-assets (0005), which is public because a note body is the
-- wrong place for a link that expires: a project file is coursework handed in
-- for review, not an image embedded in a page. It is read through a one-minute
-- signed URL by its owner or an admin and by nobody else. Paths are
-- `{user_id}/{uuid}/{file name}`; the uid prefix is what the policies check,
-- and a check on the row holds its path to the same prefix.
--
-- WRITTEN BY THE LEARNER, LIKE saved_code
-- ---------------------------------------
-- A submission grants nothing (no completion, no certificate, no credits), so
-- there is no reason to route it through service_role the way 0018 routes the
-- progress tables. The learner inserts and withdraws their own rows; the row
-- quota and 0018's suspension rule apply as on every user-writable table.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── project_submissions ────────────────────────────────────────────────────
create table public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  title text not null,
  note  text,

  -- The object in the project-submissions bucket, and what the reader called it.
  file_path  text not null unique,
  file_name  text not null,
  file_size  bigint not null,
  mime_type  text,

  created_at timestamptz not null default now(),

  constraint project_submissions_title_len check (length(title) between 1 and 160),
  constraint project_submissions_note_len  check (note is null or length(note) <= 2000),
  constraint project_submissions_name_len  check (length(file_name) between 1 and 200),
  constraint project_submissions_size      check (file_size > 0 and file_size <= 26214400),
  -- The row must point inside its owner's prefix, or a learner could list a
  -- path in somebody else's folder and an admin would open the wrong file.
  constraint project_submissions_path_owner check (
    split_part(file_path, '/', 1) = user_id::text
  )
);

comment on table public.project_submissions is
  'Project files a learner handed in from the assessment page. Bytes live in the private project-submissions bucket.';

create index project_submissions_user_idx on public.project_submissions (user_id, created_at desc);

create trigger trg_project_submissions_quota
  before insert on public.project_submissions
  for each row execute function public.enforce_row_quota('50');

-- ── the row is filled in from the stored file, not from the request ────────
-- The learner writes this row straight through PostgREST, so every column the
-- request carries is the learner's word. Three of them matter to a reviewer and
-- are taken from the database instead:
--
--   created_at  when it was handed in. A client-sent timestamp would let a late
--               submission claim to be on time; the server's clock decides.
--   file_size   and mime_type: copied from the object Storage actually holds.
--               Storage fills `metadata` from the upload it received, so the
--               row cannot describe a different file from the one stored. When
--               metadata is absent the request's values stand, still bounded
--               by the constraints above.
--
-- And the file must exist. A row pointing at nothing would show a reviewer a
-- submission that cannot be opened, and look like a lost upload.
--
-- SECURITY DEFINER to read storage.objects. The lookup is pinned to this
-- bucket and to the path on the row, which the path_owner check has already
-- held to the caller's own prefix.
create or replace function public.project_submission_from_object()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  meta jsonb;
begin
  -- Prefix first. BEFORE triggers run ahead of CHECK constraints, so without
  -- this the lookup below would answer "is there a file at that path" for any
  -- path at all, other learners' included.
  if split_part(new.file_path, '/', 1) is distinct from new.user_id::text then
    raise exception 'A submission must point inside its owner''s folder'
      using errcode = '23514';
  end if;

  select o.metadata
    into meta
    from storage.objects o
   where o.bucket_id = 'project-submissions'
     and o.name = new.file_path;
  if not found then
    raise exception 'No uploaded file at %', new.file_path
      using errcode = '23503',
            hint = 'Upload the file to the project-submissions bucket before recording it.';
  end if;

  new.created_at := pg_catalog.now();
  if meta ? 'size' then
    new.file_size := (meta ->> 'size')::bigint;
  end if;
  if meta ? 'mimetype' then
    new.mime_type := meta ->> 'mimetype';
  end if;
  return new;
end;
$fn$;

comment on function public.project_submission_from_object() is
  'BEFORE INSERT on project_submissions: requires the stored object to exist and takes created_at, size and type from the server, not the request.';

create trigger trg_project_submissions_from_object
  before insert on public.project_submissions
  for each row execute function public.project_submission_from_object();

-- A submission is a record of what was handed in and when. There is no update
-- policy, so neither the learner nor an admin can rewrite one; withdrawing it
-- (delete) is the only change, and the reviewer sees it gone rather than altered.


-- ── how many files a caller holds in the bucket ────────────────────────────
-- The row quota (50) caps rows, but a file can be uploaded without ever being
-- recorded, and Storage itself has no per-user cap. Without this, one account
-- could fill the bucket at 25 MB a file through the Storage API directly. The
-- insert policy on storage.objects below refuses a 61st file. SECURITY DEFINER
-- because a policy on storage.objects that read storage.objects as the caller
-- would recurse.
create or replace function public.project_file_count()
returns int
language sql
stable
security definer
set search_path = ''
as $fn$
  select pg_catalog.count(*)::int
    from storage.objects o
   where o.bucket_id = 'project-submissions'
     and (storage.foldername(o.name))[1] = (select auth.uid())::text;
$fn$;

comment on function public.project_file_count() is
  'Files the calling user holds in the project-submissions bucket. Read by its insert policy to cap uploads that never became a row.';

revoke all on function public.project_file_count() from public, anon;
grant execute on function public.project_file_count() to authenticated;

alter table public.project_submissions enable row level security;

create policy "Users read their own project submissions"
  on public.project_submissions for select
  using (user_id = (select auth.uid()));

create policy "Users hand in their own project submissions"
  on public.project_submissions for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users withdraw their own project submissions"
  on public.project_submissions for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Admins read every project submission"
  on public.project_submissions for select using (public.is_admin());

-- Same as every user-writable table since 0018.
create policy "Suspended accounts cannot insert"
  on public.project_submissions as restrictive for insert to authenticated
  with check (public.is_active());
create policy "Suspended accounts cannot delete"
  on public.project_submissions as restrictive for delete to authenticated
  using (public.is_active());

commit;


-- ── storage: project-submissions ───────────────────────────────────────────
-- Outside the transaction for the reason 0005 gives: storage.buckets is
-- Supabase's table. storage.objects already carries 0018's restrictive
-- suspension policies, which apply to every bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-submissions',
  'project-submissions',
  false,
  26214400, -- 25 MB; the client refuses larger before it uploads
  array[
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'application/x-ipynb+json',
    'application/json',
    'text/plain',
    'text/x-python',
    'text/markdown',
    'text/csv',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read their own project files" on storage.objects;
create policy "Users read their own project files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'project-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins read every project file" on storage.objects;
create policy "Admins read every project file"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-submissions' and public.is_admin());

drop policy if exists "Users upload project files under their own prefix" on storage.objects;
create policy "Users upload project files under their own prefix"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'project-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
    -- 50 recorded submissions plus room for a few uploads whose row failed.
    and public.project_file_count() < 60
  );

drop policy if exists "Users delete their own project files" on storage.objects;
create policy "Users delete their own project files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'project-submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
