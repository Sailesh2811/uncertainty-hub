-- ═══════════════════════════════════════════════════════════════════════════
-- 0023 project submissions: what a learner can and cannot do by talking to
-- PostgREST and Storage directly, with the page out of the way.
--
-- Its own file so the proctoring branch (0024), which edits
-- 01_schema_assertions.sql, merges without a conflict. Runs after 01.
-- Users here are new uuids, so nothing planted by 01 is relied on.
-- ═══════════════════════════════════════════════════════════════════════════

-- Supabase grants these on storage.objects; the stub does not, because 01 never
-- writes to Storage as a user. Test-only, like the stub itself.
grant select, insert, delete on storage.objects to authenticated;

do $$
begin
  insert into auth.users (id, email) values
    ('77777777-7777-7777-7777-777777777777', 'dan@example.com'),
    ('88888888-8888-8888-8888-888888888888', 'eve@example.com');
  insert into storage.buckets (id, name, public)
  values ('project-submissions', 'project-submissions', false)
  on conflict (id) do nothing;
  raise notice 'ok  submissions: fixtures planted';
end $$;

-- ── Dan, acting as himself ─────────────────────────────────────────────────
begin;
set local role authenticated;
set local request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';

do $$
declare
  dan text := '77777777-7777-7777-7777-777777777777';
  got record;
  n   int;
begin
  -- a file in his own prefix, with the metadata Storage would record
  insert into storage.objects (bucket_id, name, owner, metadata)
  values ('project-submissions', dan || '/a1/report.pdf', dan::uuid,
          '{"size": 12345, "mimetype": "application/pdf"}'::jsonb);

  -- a file in someone else's prefix is refused
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('project-submissions', '88888888-8888-8888-8888-888888888888/x/evil.pdf', dan::uuid);
    assert false, 'dan uploaded into eve''s prefix';
  exception when insufficient_privilege then null;
  end;

  -- a row pointing at no file is refused
  begin
    insert into public.project_submissions (user_id, title, file_path, file_name, file_size)
    values (dan::uuid, 'Ghost', dan || '/nope/ghost.pdf', 'ghost.pdf', 10);
    assert false, 'a submission with no stored file was accepted';
  exception when foreign_key_violation then null;
  end;

  -- a row pointing into someone else's prefix is refused
  begin
    insert into public.project_submissions (user_id, title, file_path, file_name, file_size)
    values (dan::uuid, 'Borrowed', '88888888-8888-8888-8888-888888888888/x/evil.pdf', 'evil.pdf', 10);
    assert false, 'a submission pointing into another prefix was accepted';
  exception when check_violation then null;
  end;

  -- the real one, with a backdated timestamp and a made-up size and type
  insert into public.project_submissions
    (user_id, title, file_path, file_name, file_size, mime_type, created_at)
  values
    (dan::uuid, 'Grover', dan || '/a1/report.pdf', 'report.pdf', 1, 'text/plain', '2000-01-01');

  select * into got from public.project_submissions where file_path = dan || '/a1/report.pdf';
  assert got.created_at > now() - interval '1 minute', 'a client-sent created_at was kept';
  assert got.file_size = 12345, format('file_size should come from storage, got %s', got.file_size);
  assert got.mime_type = 'application/pdf', format('mime_type should come from storage, got %s', got.mime_type);

  -- the same file cannot be recorded twice
  begin
    insert into public.project_submissions (user_id, title, file_path, file_name, file_size)
    values (dan::uuid, 'Again', dan || '/a1/report.pdf', 'report.pdf', 1);
    assert false, 'one file was recorded twice';
  exception when unique_violation then null;
  end;

  -- a submission cannot be rewritten: there is no update policy
  update public.project_submissions set title = 'Rewritten' where file_path = dan || '/a1/report.pdf';
  assert (select title from public.project_submissions where file_path = dan || '/a1/report.pdf') = 'Grover',
    'a submission was rewritten after it was handed in';

  raise notice 'ok  submissions: row taken from the stored file, prefix and existence enforced, no rewrites';

  -- the file cap: 60 objects, then refused
  select public.project_file_count() into n;
  for i in (n + 1)..60 loop
    insert into storage.objects (bucket_id, name, owner)
    values ('project-submissions', dan || '/f' || i || '/x.txt', dan::uuid);
  end loop;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('project-submissions', dan || '/f61/x.txt', dan::uuid);
    assert false, 'a 61st file was accepted';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  submissions: a 61st file in the bucket is refused';
end $$;
commit;

-- ── Eve sees none of it ────────────────────────────────────────────────────
begin;
set local role authenticated;
set local request.jwt.claim.sub = '88888888-8888-8888-8888-888888888888';

do $$
begin
  assert (select count(*) from public.project_submissions) = 0, 'eve can see dan''s submissions';
  assert (select count(*) from storage.objects where bucket_id = 'project-submissions') = 0,
    'eve can see dan''s project files';

  -- Files are deleted only through the Storage API (the stub's protect_delete
  -- trigger copies Supabase's), so only the row delete is tried here.
  delete from public.project_submissions;
  raise notice 'ok  submissions: another learner can neither read them nor delete the row';
end $$;
commit;

do $$
begin
  assert (select count(*) from public.project_submissions) = 1, 'eve deleted dan''s submission';
end $$;

-- ── Dan can withdraw his own ───────────────────────────────────────────────
begin;
set local role authenticated;
set local request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';

do $$
begin
  delete from public.project_submissions;
  assert (select count(*) from public.project_submissions) = 0, 'dan could not withdraw his submission';
  raise notice 'ok  submissions: the owner can withdraw';
end $$;
commit;

\echo '── project submission assertions passed ──'
