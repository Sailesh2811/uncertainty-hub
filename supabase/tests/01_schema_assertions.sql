-- ═══════════════════════════════════════════════════════════════════════════
-- Behavioural assertions for the schema.
--
-- Every claim a comment in the migrations makes about behaviour -- the signup
-- trigger fires, RLS actually isolates, the quota lets an overwrite through,
-- the version history trims itself, XP is derived -- is checked here against a
-- real Postgres. A comment that says a rule holds and a database that does not
-- enforce it is the exact kind of inconsistency this rebuild exists to remove.
--
-- Run via supabase/tests/run.sh. Requires 00_supabase_stub.sql, the reset, and
-- the full migration series to have been applied first.
--
-- Style: every check is an `assert`, so the first failure aborts with the
-- message rather than printing a table nobody reads.
-- ═══════════════════════════════════════════════════════════════════════════

\set ON_ERROR_STOP on

-- ── identity ───────────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  got   record;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (alice, 'alice@example.com', '{"full_name":"Alice Quantum"}'::jsonb);

  select * into got from public.profiles where id = alice;
  assert got.id is not null,                  'handle_new_user did not create a profile';
  assert got.email = 'alice@example.com',     'profile email not copied from auth.users';
  assert got.full_name = 'Alice Quantum',     'full_name not read from raw_user_meta_data';
  assert got.role = 'learner',                'role should default to learner';

  -- name falls back to the local part of the email when no metadata is sent
  insert into auth.users (id, email) values
    ('22222222-2222-2222-2222-222222222222', 'bob@example.com');
  select full_name into got from public.profiles
   where id = '22222222-2222-2222-2222-222222222222';
  assert got.full_name = 'bob', 'full_name should fall back to the email local part';

  -- email changes propagate
  update auth.users set email = 'alice+new@example.com' where id = alice;
  select email into got from public.profiles where id = alice;
  assert got.email = 'alice+new@example.com', 'sync_profile_email did not fire';

  raise notice 'ok  identity: signup trigger, name fallback, email sync';
end $$;

-- An account that existed before the schema did must come out of 0002 with a
-- profile. The signup trigger cannot do this -- it fires on insert, and this
-- account was inserted before the trigger existed -- so this is the backfill,
-- and it is the difference between keeping a project's users and stranding
-- them with an account they cannot use.
do $$
declare got record;
begin
  select * into got from public.profiles
   where id = '99999999-9999-9999-9999-999999999999';

  assert got.id is not null,
    'the backfill in 0002 did not give a pre-existing account a profile';
  assert got.email = 'existing@example.com', 'backfilled profile has the wrong email';
  -- read from raw_user_meta_data->>'name', the Google shape
  assert got.full_name = 'Existing Learner',
    format('backfilled name should come from user metadata, got %L', got.full_name);

  -- and user_stats, which left-joins from profiles, must now see them
  assert exists (select 1 from public.user_stats
                  where user_id = '99999999-9999-9999-9999-999999999999'),
    'a backfilled user has no user_stats row, so their dashboard would be blank';

  raise notice 'ok  backfill: an account older than the schema gets a profile';
end $$;

-- ── content id shape ───────────────────────────────────────────────────────
do $$
begin
  assert     public.is_content_id('qubits_states'),  'valid lesson id rejected';
  assert     public.is_content_id('bb84-quantum-key-distribution'), 'valid slug rejected';
  assert not public.is_content_id('Qubits_States'),  'uppercase should be rejected';
  assert not public.is_content_id('../../etc'),      'path traversal should be rejected';
  assert not public.is_content_id(''),               'empty should be rejected';
  assert not public.is_content_id(repeat('a', 81)),  'over-long id should be rejected';
  raise notice 'ok  is_content_id';
end $$;

-- ── quiz scoring ───────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  ok    boolean;
begin
  insert into public.quiz_scores (user_id, lesson_id, score, total)
  values (alice, 'qubits_states', 8, 10);
  select passed into ok from public.quiz_scores
   where user_id = alice and lesson_id = 'qubits_states';
  assert ok, '8/10 should pass the 0.70 mark';

  insert into public.quiz_scores (user_id, lesson_id, score, total)
  values (alice, 'superposition', 6, 10);
  select passed into ok from public.quiz_scores
   where user_id = alice and lesson_id = 'superposition';
  assert not ok, '6/10 should not pass the 0.70 mark';

  -- the constraint that stops one request completing any lesson
  begin
    insert into public.quiz_scores (user_id, lesson_id, score, total)
    values (alice, 'interference', 100, 1);
    assert false, 'score > total should have been rejected';
  exception when check_violation then null;
  end;

  raise notice 'ok  quiz_scores: generated passed column, score <= total';
end $$;

-- ── assessment & challenge attempts ────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  ok    boolean;
begin
  insert into public.assessment_attempts (user_id, test_id, score, total)
  values (alice, 'superposition-basics', 8, 10);
  select passed into ok from public.assessment_attempts
   where user_id = alice and test_id = 'superposition-basics';
  assert ok, '8/10 should pass the 0.70 mark, same as quiz_scores';

  begin
    insert into public.assessment_attempts (user_id, test_id, score, total)
    values (alice, 'entanglement-basics', 100, 1);
    assert false, 'score > total should have been rejected';
  exception when check_violation then null;
  end;

  insert into public.challenge_attempts (user_id, challenge_id, challenge_type, score, passed)
  values (alice, 'bell-pair', 'circuit', 0.999, true);

  begin
    insert into public.challenge_attempts (user_id, challenge_id, challenge_type, score, passed)
    values (alice, 'bad-type', 'nonsense', 0.5, false);
    assert false, 'an unknown challenge_type should be rejected';
  exception when check_violation then null;
  end;

  begin
    insert into public.challenge_attempts (user_id, challenge_id, challenge_type, score, passed)
    values (alice, 'out-of-range', 'code', 1.5, true);
    assert false, 'a score outside 0..1 should be rejected';
  exception when check_violation then null;
  end;

  raise notice 'ok  assessment_attempts/challenge_attempts: generated passed column, range checks';
end $$;

-- ── lesson progress ────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  n int;
begin
  -- re-passing a quiz must not be an error, and must not duplicate
  insert into public.lesson_progress (user_id, lesson_id, source)
  values (alice, 'qubits_states', 'quiz')
  on conflict (user_id, lesson_id) do update set source = excluded.source;
  insert into public.lesson_progress (user_id, lesson_id, source)
  values (alice, 'qubits_states', 'quiz')
  on conflict (user_id, lesson_id) do update set source = excluded.source;

  select count(*) into n from public.lesson_progress
   where user_id = alice and lesson_id = 'qubits_states';
  assert n = 1, 'the completion upsert should be idempotent';

  begin
    insert into public.lesson_progress (user_id, lesson_id, source)
    values (alice, 'interference', 'opened');
    assert false, 'an unknown completion source should be rejected';
  exception when check_violation then null;
  end;

  raise notice 'ok  lesson_progress: idempotent upsert, source constrained';
end $$;

-- ── project progress ───────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  after_ timestamptz;
begin
  insert into public.project_progress (user_id, project_slug, completed_steps)
  values (alice, 'bb84-quantum-key-distribution', array['setup','sift']);

  -- status and completed_at are one fact; the table refuses to disagree
  begin
    update public.project_progress set status = 'completed'
     where user_id = alice and project_slug = 'bb84-quantum-key-distribution';
    assert false, 'completed without a completed_at should be rejected';
  exception when check_violation then null;
  end;

  -- The trigger is tested by trying to write updated_at by hand and watching the
  -- database refuse to keep it. Comparing before/after would not work: now() is
  -- transaction time, so every statement in this block shares one clock and a
  -- working trigger would look like a no-op.
  update public.project_progress
     set status = 'completed',
         completed_at = now(),
         updated_at = timestamptz '2020-01-01'
   where user_id = alice and project_slug = 'bb84-quantum-key-distribution';
  select updated_at into after_ from public.project_progress
   where user_id = alice and project_slug = 'bb84-quantum-key-distribution';
  assert after_ > timestamptz '2021-01-01',
         'touch_updated_at did not fire on project_progress: a client wrote updated_at';

  raise notice 'ok  project_progress: status/completed_at coupled, updated_at maintained';
end $$;

-- ── workbench ──────────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  after_ timestamptz;
  n int;
begin
  insert into public.saved_code (user_id, title, code)
  values (alice, 'scratch', 'print(1)');
  -- This is the trigger the old schema referenced from saved_code.py but never
  -- defined anywhere. Same technique as project_progress above.
  update public.saved_code
     set code = 'print(2)', updated_at = timestamptz '2020-01-01'
   where user_id = alice;
  select updated_at into after_ from public.saved_code where user_id = alice;
  assert after_ > timestamptz '2021-01-01', 'trg_saved_code_updated_at did not fire';

  -- two snippets may share a title
  insert into public.saved_code (user_id, title, code) values (alice, 'scratch', 'x=1');
  select count(*) into n from public.saved_code where user_id = alice and title = 'scratch';
  assert n = 2, 'saved_code titles should not be unique';

  -- a circuit name, by contrast, is an overwrite
  insert into public.saved_circuits (user_id, name, circuit)
  values (alice, 'bell', '{"gates":[]}'::jsonb);
  insert into public.saved_circuits (user_id, name, circuit)
  values (alice, 'bell', '{"gates":[{"type":"h"}]}'::jsonb)
  on conflict (user_id, name) do update set circuit = excluded.circuit;
  select count(*) into n from public.saved_circuits where user_id = alice;
  assert n = 1, 'saving under an existing circuit name should overwrite';

  begin
    insert into public.saved_circuits (user_id, name, circuit)
    values (alice, 'bad', '[]'::jsonb);
    assert false, 'a non-object circuit should be rejected';
  exception when check_violation then null;
  end;

  raise notice 'ok  workbench: updated_at triggers, title vs name semantics';
end $$;

-- ── quotas, including the upsert case ──────────────────────────────────────
do $$
declare
  carol uuid := '33333333-3333-3333-3333-333333333333';
begin
  insert into auth.users (id, email) values (carol, 'carol@example.com');

  -- fill to the 300-row cap
  insert into public.saved_circuits (user_id, name, circuit)
  select carol, 'c' || g, '{}'::jsonb from generate_series(1, 300) g;

  -- a 301st distinct circuit is refused
  begin
    insert into public.saved_circuits (user_id, name, circuit)
    values (carol, 'one-too-many', '{}'::jsonb);
    assert false, 'the quota should have refused a 301st circuit';
  exception when program_limit_exceeded then null;
  end;

  -- but overwriting one they already have must still work. This is the case a
  -- bare quota gets wrong: ON CONFLICT DO UPDATE fires BEFORE INSERT triggers
  -- before it discovers the conflict.
  insert into public.saved_circuits (user_id, name, circuit)
  values (carol, 'c1', '{"gates":[{"type":"x"}]}'::jsonb)
  on conflict (user_id, name) do update set circuit = excluded.circuit;

  assert (select circuit -> 'gates' -> 0 ->> 'type'
            from public.saved_circuits where user_id = carol and name = 'c1') = 'x',
         'an overwrite at the quota ceiling should be allowed';

  raise notice 'ok  quotas: cap enforced, overwrite at the cap still allowed';
end $$;

-- ── notebook ───────────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  n int;
begin
  insert into public.notebook_notes (id, user_id, title, attached_to)
  values ('n1abc_1', alice, 'Bell states',
          '{"kind":"lesson","id":"qubits_states"}'::jsonb);

  begin
    insert into public.notebook_notes (id, user_id, attached_to)
    values ('n1abc_2', alice, '{"kind":"planet"}'::jsonb);
    assert false, 'a malformed attachment should be rejected';
  exception when check_violation then null;
  end;

  -- notebook_notes is the ONE table whose updated_at the client owns: it is the
  -- sync vector clock, not an audit stamp. A trigger here would restamp every
  -- pushed row with server time, and the next pull would read every untouched
  -- note as "moved" -- re-adopting clean notes and breeding a conflicted copy
  -- for edited ones. So a hand-written updated_at must survive.
  update public.notebook_notes
     set title = 'Bell states II', updated_at = timestamptz '2020-01-01'
   where id = 'n1abc_1';
  assert (select updated_at from public.notebook_notes where id = 'n1abc_1')
           = timestamptz '2020-01-01',
         'notebook_notes.updated_at must be client-owned; a trigger is overwriting it';

  -- 25 snapshots, trimmed to the newest 20 by the trigger
  for i in 1..25 loop
    insert into public.notebook_note_versions (note_id, user_id, title, reason)
    values ('n1abc_1', alice, 'v' || i, 'manual');
  end loop;
  select count(*) into n from public.notebook_note_versions
   where user_id = alice and note_id = 'n1abc_1';
  assert n = 20, format('version history should trim to 20, found %s', n);

  assert (select title from public.notebook_note_versions
           where user_id = alice and note_id = 'n1abc_1'
           order by created_at desc, id desc limit 1) = 'v25',
         'the trim should keep the newest versions, not the oldest';

  raise notice 'ok  notebook: attachment shape, client-owned updated_at, 20-version trim';
end $$;

-- ── row level security ─────────────────────────────────────────────────────
-- The whole point of moving the backend onto the caller's JWT: these policies
-- are the authorization boundary now, so they get tested as one.
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  bob   uuid := '22222222-2222-2222-2222-222222222222';
  n int;
begin
  insert into public.lesson_progress (user_id, lesson_id, source)
  values (bob, 'superposition', 'quiz');
  raise notice 'ok  rls: fixtures planted for two users';
end $$;

-- Alice, acting as herself, must see only her own rows.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare n int;
begin
  select count(*) into n from public.lesson_progress;
  assert n = 1, format('alice should see 1 completion, saw %s', n);
  assert (select lesson_id from public.lesson_progress) = 'qubits_states',
         'alice is seeing another user''s completion';

  select count(*) into n from public.profiles;
  assert n = 1, format('alice should see 1 profile, saw %s', n);

  select count(*) into n from public.saved_circuits;
  assert n = 1, format('alice should see only her own circuit, saw %s', n);

  -- writing a row owned by someone else must be refused by the WITH CHECK
  begin
    insert into public.lesson_progress (user_id, lesson_id, source)
    values ('22222222-2222-2222-2222-222222222222', 'interference', 'quiz');
    assert false, 'alice should not be able to write a row owned by bob';
  exception when insufficient_privilege then null;
  end;

  -- achievements are read-only to the user: earning is the API's decision
  begin
    insert into public.user_achievements (user_id, achievement_key)
    values ('11111111-1111-1111-1111-111111111111', 'first-lesson');
    assert false, 'a user should not be able to award themselves a badge';
  exception when insufficient_privilege then null;
  end;

  raise notice 'ok  rls: isolation on read, WITH CHECK on write, achievements read-only';
end $$;
commit;

-- ── shares are public by design ────────────────────────────────────────────
insert into public.notebook_shares (slug, note_id, user_id, title, report)
values ('abcdefghjkmn23456789pq', 'n1abc_1',
        '11111111-1111-1111-1111-111111111111', 'Bell states', '{"blocks":[]}'::jsonb);

begin;
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.notebook_shares
   where slug = 'abcdefghjkmn23456789pq';
  assert n = 1, 'a signed-out visitor must be able to read a share by slug';
end $$;
commit;

begin;
set local role anon;
do $$
declare n int;
begin
  -- but nothing else is readable signed out
  select count(*) into n from public.notebook_notes;
  assert n = 0, 'a signed-out visitor must not read notes';
  select count(*) into n from public.profiles;
  assert n = 0, 'a signed-out visitor must not read profiles';
  raise notice 'ok  shares public by slug; everything else closed to anon';
end $$;
commit;

-- ── derived stats ──────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  today date := (now() at time zone 'utc')::date;
  s record;
begin
  -- a 3-day run ending today, and an older isolated day
  insert into public.login_days (user_id, day) values
    (alice, today), (alice, today - 1), (alice, today - 2), (alice, today - 30);

  insert into public.user_achievements (user_id, achievement_key)
  values (alice, 'first-lesson');

  select * into s from public.user_stats where user_id = alice;

  assert s.lessons_completed = 1, format('lessons_completed = %s', s.lessons_completed);
  assert s.projects_completed = 1, format('projects_completed = %s', s.projects_completed);
  assert s.quiz_attempts = 2, format('quiz_attempts = %s', s.quiz_attempts);
  assert s.quiz_passes = 1, format('quiz_passes = %s', s.quiz_passes);
  assert s.notes_count = 1, format('notes_count = %s', s.notes_count);
  assert s.active_days = 4, format('active_days = %s', s.active_days);
  assert s.current_streak = 3, format('current_streak = %s, expected 3', s.current_streak);
  assert s.longest_streak = 3, format('longest_streak = %s, expected 3', s.longest_streak);
  -- 1 lesson (100) + 1 project (250) + 1 badge (50)
  assert s.xp = 400, format('xp = %s, expected 400', s.xp);

  raise notice 'ok  user_stats: counts, gaps-and-islands streak, derived xp';
end $$;

-- A user with no activity at all still gets a row of zeroes rather than no row,
-- so the dashboard has nothing to special-case.
do $$
declare s record;
begin
  select * into s from public.user_stats
   where user_id = '33333333-3333-3333-3333-333333333333';
  assert s.user_id is not null, 'user_stats should have a row for every profile';
  assert s.xp = 0 and s.current_streak = 0, 'a new user should read as zeroes';
  raise notice 'ok  user_stats: zero row for a brand-new account';
end $$;

-- ── the cascade ────────────────────────────────────────────────────────────
do $$
declare
  alice uuid := '11111111-1111-1111-1111-111111111111';
  n int;
begin
  delete from auth.users where id = alice;

  select count(*) into n from public.profiles where id = alice;
  assert n = 0, 'deleting an account must remove its profile';

  select
    (select count(*) from public.lesson_progress where user_id = alice)
  + (select count(*) from public.quiz_scores      where user_id = alice)
  + (select count(*) from public.saved_code       where user_id = alice)
  + (select count(*) from public.saved_circuits   where user_id = alice)
  + (select count(*) from public.notebook_notes   where user_id = alice)
  + (select count(*) from public.notebook_note_versions where user_id = alice)
  + (select count(*) from public.notebook_shares  where user_id = alice)
  + (select count(*) from public.login_days       where user_id = alice)
  + (select count(*) from public.user_achievements where user_id = alice)
  + (select count(*) from public.project_progress where user_id = alice)
  + (select count(*) from public.assessment_attempts where user_id = alice)
  + (select count(*) from public.challenge_attempts where user_id = alice)
  into n;
  assert n = 0, format('deleting an account left %s orphaned rows', n);

  raise notice 'ok  cascade: deleting an account removes every row it owns';
end $$;

-- ── every table is protected ───────────────────────────────────────────────
-- A new table added later without RLS is the single most likely way this schema
-- regresses, and it would not fail any of the tests above -- it would simply be
-- readable by everyone. So the check is over the catalogue, not over a query.
do $$
declare unprotected text;
begin
  select string_agg(c.relname, ', ')
    into unprotected
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and not c.relrowsecurity;
  assert unprotected is null,
    format('these public tables have no row level security: %s', unprotected);

  select string_agg(c.relname, ', ')
    into unprotected
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and not exists (select 1 from pg_policy p where p.polrelid = c.oid);
  assert unprotected is null,
    format('these public tables have RLS on but no policy at all: %s', unprotected);

  raise notice 'ok  every public table has RLS enabled and at least one policy';
end $$;

\echo '── all schema assertions passed ──'
