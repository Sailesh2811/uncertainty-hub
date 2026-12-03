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

  -- 0018: rows that decide completion and the certificate are the API's to
  -- write. Alice cannot write even her own: a completion, a passing score, a
  -- finished project, a review streak or a login day straight through
  -- PostgREST would skip the check that earns it.
  begin
    insert into public.lesson_progress (user_id, lesson_id, source)
    values ('11111111-1111-1111-1111-111111111111', 'interference', 'quiz');
    assert false, 'alice should not be able to complete her own lesson directly';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.lesson_progress set source = 'explored'
     where user_id = '11111111-1111-1111-1111-111111111111';
    get diagnostics n = row_count;
    assert n = 0, 'alice should not be able to rewrite her own completion';
  end;
  begin
    insert into public.quiz_scores (user_id, lesson_id, score, total)
    values ('11111111-1111-1111-1111-111111111111', 'interference', 5, 5);
    assert false, 'alice should not be able to record her own passing score';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.project_progress (user_id, project_slug, completed_steps)
    values ('11111111-1111-1111-1111-111111111111', 'shor-factoring-rsa', '{0,1,2}');
    assert false, 'alice should not be able to write her own project progress';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.review_items (user_id, lesson_id, q_index, streak, seen, correct)
    values ('11111111-1111-1111-1111-111111111111', 'qubits_states', 0, 2, 2, 2);
    assert false, 'alice should not be able to write her own review streak';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.login_days (user_id, day)
    values ('11111111-1111-1111-1111-111111111111', date '2025-01-01');
    assert false, 'alice should not be able to invent a login day';
  exception when insufficient_privilege then null;
  end;

  raise notice 'ok  rls: isolation on read, WITH CHECK on write, achievements and progress read-only';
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

-- ── admin: the role, and what it widens ────────────────────────────────────
-- 0008 is the file that makes profiles.role mean something. Three claims are
-- worth proving against a real database, because all three are the kind that
-- read as true and enforce nothing: the privilege guard actually refuses a
-- self-promotion, an admin actually sees other people's progress, and an admin
-- deliberately still cannot see other people's private work.

-- The bootstrap account. It signs up here rather than in the fixtures above so
-- that the assertion is about the trigger, not about the backfill.
do $$
declare got record;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values ('44444444-4444-4444-4444-444444444444', 'QUALIUM.AI@gmail.com',
          '{"full_name":"Portal Owner"}'::jsonb);

  select * into got from public.profiles
   where id = '44444444-4444-4444-4444-444444444444';
  -- Matched case-insensitively: an address typed with capitals at the signup
  -- form is the same account, and a case-sensitive compare would silently
  -- create the one account that cannot be promoted by anybody.
  assert got.role = 'admin',
    format('the bootstrap address should sign up as an admin, got %L', got.role);

  assert public.bootstrap_admin_email() = 'qualium.ai@gmail.com',
    'the bootstrap address moved; 0008 is the only place it should be spelled';

  raise notice 'ok  admin: the bootstrap address is granted the role at signup';
end $$;

-- A learner cannot promote themselves. The "Users update their own profile"
-- policy from 0002 permits the UPDATE -- its WITH CHECK is only auth.uid() = id
-- -- so the trigger is the only thing refusing it. This is the assertion that
-- fails if trg_profiles_guard_privileges is ever dropped.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

do $$
begin
  -- an ordinary profile edit still works
  update public.profiles set bio = 'learning' where id = auth.uid();

  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    assert false, 'a learner was able to promote themselves to admin';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profiles set suspended_at = now() where id = auth.uid();
    assert false, 'a learner was able to touch their own suspension';
  exception when insufficient_privilege then null;
  end;

  -- 0020: nor put themselves on Pro; the plan column follows subscriptions.
  begin
    update public.profiles set plan = 'pro' where id = auth.uid();
    assert false, 'a learner was able to put their own profile on Pro';
  exception when insufficient_privilege then null;
  end;

  assert not public.is_admin(), 'is_admin() should be false for a learner';

  raise notice 'ok  admin: a learner may edit their profile but not their privileges';
end $$;
commit;

-- The admin's view. Bob owns a lesson completion and a saved snippet; the
-- admin must see the first and not the second.
insert into public.saved_code (user_id, title, code)
values ('22222222-2222-2222-2222-222222222222', 'bob private', 'print(1)');

begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare n int;
begin
  assert public.is_admin(), 'is_admin() should be true for the bootstrap admin';

  select count(*) into n from public.profiles;
  assert n > 1, format('an admin should see every profile, saw %s', n);

  select count(*) into n from public.lesson_progress
   where user_id = '22222222-2222-2222-2222-222222222222';
  assert n = 1, format('an admin should see another user''s completion, saw %s', n);

  -- AND THIS IS THE ONE THAT MUST KEEP FAILING TO RETURN ROWS.
  -- saved_code, saved_circuits, notebook_notes and bookmarks get no admin
  -- policy on purpose: they hold the user's own work, and no admin screen has
  -- a reason to open one. If this assertion ever breaks, a policy was widened
  -- and the answer to "can an admin read my notebook?" changed.
  select count(*) into n from public.saved_code
   where user_id = '22222222-2222-2222-2222-222222222222';
  assert n = 0, 'an admin must NOT be able to read another user''s saved code';

  select count(*) into n from public.notebook_notes
   where user_id = '11111111-1111-1111-1111-111111111111';
  assert n = 0, 'an admin must NOT be able to read another user''s notes';

  -- the reporting views answer over the whole platform for an admin
  select total_users into n from public.admin_platform_stats;
  assert n > 1, format('admin_platform_stats should count every account, got %s', n);

  select count(*) into n from public.admin_user_overview;
  assert n > 1, 'admin_user_overview should have a row per account for an admin';

  raise notice 'ok  admin: reads progress across accounts, never private work';
end $$;

-- The two write actions, still as the admin.
do $$
declare got record;
begin
  -- suspending someone else works, and the reason travels with it
  update public.profiles
     set suspended_at = now(), suspended_reason = 'spam'
   where id = '22222222-2222-2222-2222-222222222222';

  select * into got from public.profiles
   where id = '22222222-2222-2222-2222-222222222222';
  assert got.suspended_at is not null, 'an admin should be able to suspend an account';

  -- a reason with no suspension is refused: the pair moves together, or an
  -- un-suspend leaves a row that still reads as suspended in the UI
  begin
    update public.profiles
       set suspended_at = null
     where id = '22222222-2222-2222-2222-222222222222';
    assert false, 'clearing the suspension without the reason should be refused';
  exception when check_violation then null;
  end;

  update public.profiles
     set suspended_at = null, suspended_reason = null
   where id = '22222222-2222-2222-2222-222222222222';

  -- promoting someone else works
  update public.profiles set role = 'admin'
   where id = '22222222-2222-2222-2222-222222222222';
  select role into got from public.profiles
   where id = '22222222-2222-2222-2222-222222222222';
  assert got.role = 'admin', 'an admin should be able to promote another account';

  -- but never themselves, in either direction. The accident this prevents --
  -- the last admin locking themselves out of the portal that grants the role
  -- -- has no recovery short of running SQL by hand.
  begin
    update public.profiles set role = 'learner' where id = auth.uid();
    assert false, 'an admin should not be able to demote themselves';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profiles set suspended_at = now() where id = auth.uid();
    assert false, 'an admin should not be able to suspend themselves';
  exception when insufficient_privilege then null;
  end;

  -- 0020: the plan is a mirror of subscriptions, so not even an admin writes
  -- it by hand; a comped account is a subscriptions row.
  begin
    update public.profiles set plan = 'pro'
     where id = '11111111-1111-1111-1111-111111111111';
    assert false, 'an admin should not be able to set a plan by hand';
  exception when insufficient_privilege then null;
  end;

  raise notice 'ok  admin: may change another account''s privileges, never their own';
end $$;
commit;

-- A suspended admin is not an admin. is_admin() tests the suspension as well
-- as the role, so a suspension reaches the database boundary and not only the
-- session.
--
-- Suspending bob is done as the admin and not as postgres, because the guard
-- polices this column for *every* caller: auth.uid() is null outside a request,
-- so is_admin() is false and a superuser UPDATE is refused like any other. That
-- is why 0008 has to disable the trigger around its own backfill.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
update public.profiles
   set suspended_at = now(), suspended_reason = 'test'
 where id = '22222222-2222-2222-2222-222222222222';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare n int;
begin
  assert not public.is_admin(),
    'a suspended account must not count as an admin, whatever its role column says';

  select count(*) into n from public.profiles;
  assert n = 1,
    format('a suspended admin should be back to seeing only themselves, saw %s', n);

  raise notice 'ok  admin: a suspension revokes the role at the database boundary';
end $$;
commit;

-- 0018: a suspension reaches every write, not only the admin role. Bob is
-- still suspended here and his token is still valid; the restrictive policies
-- refuse his inserts, and his updates and deletes match nothing.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare n int;
begin
  assert not public.is_active(), 'a suspended account must not count as active';
  begin
    insert into public.saved_code (user_id, title, code)
    values ('22222222-2222-2222-2222-222222222222', 'after suspension', 'print(1)');
    assert false, 'a suspended account should not be able to save code';
  exception when insufficient_privilege then null;
  end;
  update public.profiles set full_name = 'renamed while suspended'
   where id = '22222222-2222-2222-2222-222222222222';
  get diagnostics n = row_count;
  assert n = 0, 'a suspended account should not be able to edit its profile';

  raise notice 'ok  suspension: restrictive policies refuse a suspended account''s writes';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
begin
  assert public.is_active(), 'an account that is not suspended is active';
  insert into public.saved_code (user_id, title, code)
  values ('11111111-1111-1111-1111-111111111111', 'still allowed', 'print(2)');
  delete from public.saved_code where title = 'still allowed';
  raise notice 'ok  suspension: an active account still writes its own work';
end $$;
commit;

-- Put bob back the way the assertions below expect to find him -- again as the
-- admin, for the reason above.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
update public.profiles
   set role = 'learner', suspended_at = null, suspended_reason = null
 where id = '22222222-2222-2222-2222-222222222222';
commit;

-- ── contests: invited, sealed, and written only by the server ───────────────
-- 0009 makes four claims that read as true and could enforce nothing:
--   * a draft is invisible even to the people invited to it,
--   * an uninvited account cannot see the contest at all,
--   * a participant cannot write their own session -- no insert, no update,
--     because a client that could would award itself the contest,
--   * the leaderboard is sealed until release, and then shows invitees only.
-- Dave signs up with capitals in his address and is invited in lowercase, so
-- the invite match is proved case-insensitive in the same breath.
do $$
begin
  insert into auth.users (id, email) values
    ('55555555-5555-5555-5555-555555555555', 'Dave@Example.com'),
    ('66666666-6666-6666-6666-666666666666', 'erin@example.com');
end $$;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
insert into public.contests (id, slug, title, test_id, duration_minutes, created_by)
values ('c0000000-0000-0000-0000-000000000001', 'spring-cup', 'Spring Cup',
        'superposition-basics', 30, '44444444-4444-4444-4444-444444444444');
insert into public.contest_invites (contest_id, email, invited_by)
values ('c0000000-0000-0000-0000-000000000001', 'dave@example.com',
        '44444444-4444-4444-4444-444444444444');
commit;

do $$
begin
  begin
    insert into public.contest_invites (contest_id, email)
    values ('c0000000-0000-0000-0000-000000000001', 'Mixed@Example.com');
    assert false, 'an invite with capitals was stored; it would never match current_email()';
  exception when check_violation then null;
  end;
  raise notice 'ok  contests: invites are stored lowercase or not at all';
end $$;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
do $$
declare n int;
begin
  assert public.current_email() = 'dave@example.com',
    format('current_email() should fold case, got %L', public.current_email());
  assert public.is_contest_participant('c0000000-0000-0000-0000-000000000001'),
    'dave is invited (by address) and should count as a participant';

  select count(*) into n from public.contests;
  assert n = 0, 'a draft contest must be invisible to its own invitees';

  select count(*) into n from public.contest_invites;
  assert n = 1, format('an invitee should see their own invite and only that, saw %s', n);

  raise notice 'ok  contests: a draft is invisible even to the people invited to it';
end $$;
commit;

-- The admin opens the door.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
update public.contests
   set status = 'live', started_at = now(), ends_at = now() + interval '1 hour'
 where id = 'c0000000-0000-0000-0000-000000000001';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
do $$
declare n int;
begin
  select count(*) into n from public.contests;
  assert n = 0, 'an uninvited account must not see a live contest';
  select count(*) into n from public.contest_invites;
  assert n = 0, 'an uninvited account must not see anyone else''s invite';
  raise notice 'ok  contests: an uninvited account sees nothing, live or not';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
do $$
declare n int;
begin
  select count(*) into n from public.contests;
  assert n = 1, 'an invitee should see the contest once it is live';

  -- No insert policy on contest_sessions: the write is refused outright.
  begin
    insert into public.contest_sessions
      (contest_id, user_id, question_ids, expires_at, status, submitted_at, score, total, passed)
    values ('c0000000-0000-0000-0000-000000000001', auth.uid(), array['sb-q1'],
            now() + interval '30 minutes', 'submitted', now(), 4, 4, true);
    assert false, 'a participant was able to write their own contest session';
  exception when insufficient_privilege then null;
  end;

  raise notice 'ok  contests: a participant cannot insert their own session';
end $$;
commit;

-- The server writes the session, as service_role does in the API.
insert into public.contest_sessions
  (contest_id, user_id, question_ids, expires_at, status, submitted_at, score, total, passed)
values ('c0000000-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555',
        array['sb-q1', 'sb-q2'], now() + interval '30 minutes', 'submitted', now(), 1, 2, false);

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
do $$
declare n int; s int;
begin
  -- No update policy either: an UPDATE matches no row rather than erroring,
  -- and the score must come out exactly as the server wrote it.
  update public.contest_sessions set score = 2, passed = true where user_id = auth.uid();
  select score into s from public.contest_sessions where user_id = auth.uid();
  assert s = 1, format('a participant rewrote their own score to %s', s);

  select count(*) into n from public.contest_leaderboard;
  assert n = 0, 'the leaderboard must be sealed until results are released';

  raise notice 'ok  contests: a participant cannot rewrite their score, and results start sealed';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
update public.contests
   set status = 'ended', results_released_at = now()
 where id = 'c0000000-0000-0000-0000-000000000001';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
do $$
declare n int;
begin
  select count(*) into n from public.contest_leaderboard;
  assert n = 1, format('an invitee should see the released leaderboard, saw %s rows', n);
  raise notice 'ok  contests: the leaderboard opens to invitees on release';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
do $$
declare n int;
begin
  select count(*) into n from public.contest_leaderboard;
  assert n = 0, 'an uninvited account must not read a released leaderboard';
  raise notice 'ok  contests: a released leaderboard is still invitees-only';
end $$;
commit;

-- ── public contests (0011) ─────────────────────────────────────────────────
-- Anyone signed in may read a live public contest; nobody may read a draft one;
-- and its leaderboard opens by itself once the window has closed.
insert into public.contests (id, slug, title, test_id, duration_minutes, visibility, status, started_at, ends_at)
values ('c0000000-0000-0000-0000-000000000002', 'weekly-1', 'Weekly 1', 'superposition-basics', 20, 'public', 'live',
        now() - interval '2 hours', now() - interval '1 hour'),
       ('c0000000-0000-0000-0000-000000000003', 'weekly-draft', 'Weekly draft', 'superposition-basics', 20, 'public', 'draft', null, null);
insert into public.contest_sessions (contest_id, user_id, question_ids, started_at, expires_at, submitted_at, status, score, total, passed, points)
values ('c0000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', array['q1'],
        now() - interval '110 minutes', now() - interval '90 minutes', now() - interval '100 minutes', 'submitted', 1, 1, true, 140);

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare n int;
begin
  assert public.is_contest_participant('c0000000-0000-0000-0000-000000000002'),
         'a signed-in account should count as a participant of a public contest';
  select count(*) into n from public.contests where slug = 'weekly-1';
  assert n = 1, 'a live public contest must be visible to an uninvited account';
  select count(*) into n from public.contests where slug = 'weekly-draft';
  assert n = 0, 'a draft public contest must stay invisible';
  select count(*) into n from public.contest_leaderboard where contest_id = 'c0000000-0000-0000-0000-000000000002';
  assert n = 1, format('a closed public contest should show its board without Release, saw %s rows', n);
  assert (select points from public.contest_leaderboard where contest_id = 'c0000000-0000-0000-0000-000000000002') = 140,
         'the leaderboard should carry points';
  raise notice 'ok  contests: public contests admit everyone signed in and unseal on close';
end $$;
commit;

begin;
set local role anon;
do $$
declare n int;
begin
  select count(*) into n from public.contests where visibility = 'public';
  assert n = 0, 'a signed-out caller must not see public contests';
  raise notice 'ok  contests: public still means signed in';
end $$;
commit;

-- ── proctored contests (0024) ──────────────────────────────────────────────
-- The leave record is the server's: a participant reads their own rows and
-- cannot add, remove or forge one; another participant reads nothing; the
-- admin reads all. A contest is unproctored unless an admin says otherwise.
do $$
begin
  assert (select proctored from public.contests where id = 'c0000000-0000-0000-0000-000000000001') = false,
         'a contest must default to unproctored';
  begin
    insert into public.contest_proctor_events (session_id, contest_id, user_id, kind)
    select id, contest_id, user_id, 'looked-away' from public.contest_sessions
     where user_id = '55555555-5555-5555-5555-555555555555';
    assert false, 'an unknown proctor event kind was stored';
  exception when check_violation then null;
  end;
end $$;

insert into public.contest_proctor_events (session_id, contest_id, user_id, kind)
select id, contest_id, user_id, 'hidden' from public.contest_sessions
 where user_id = '55555555-5555-5555-5555-555555555555';

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';
do $$
declare n int;
begin
  select count(*) into n from public.contest_proctor_events;
  assert n = 1, format('a participant should read their own proctor events, saw %s', n);

  begin
    insert into public.contest_proctor_events (session_id, contest_id, user_id, kind)
    select session_id, contest_id, user_id, 'blur' from public.contest_proctor_events limit 1;
    assert false, 'a participant was able to write a proctor event';
  exception when insufficient_privilege then null;
  end;

  -- No delete policy: the delete matches nothing and the record survives.
  delete from public.contest_proctor_events where user_id = auth.uid();
  select count(*) into n from public.contest_proctor_events;
  assert n = 1, 'a participant was able to delete their own proctor record';

  raise notice 'ok  proctoring: a participant reads their record and cannot change it';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
do $$
declare n int;
begin
  select count(*) into n from public.contest_proctor_events;
  assert n = 0, 'a participant must not read anyone else''s proctor events';
  raise notice 'ok  proctoring: nobody else''s record is visible';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
do $$
declare n int;
begin
  select count(*) into n from public.contest_proctor_events;
  assert n = 1, format('the admin should read every proctor event, saw %s', n);
  raise notice 'ok  proctoring: the admin reads the whole record';
end $$;
commit;

-- ── credits (0012) ─────────────────────────────────────────────────────────
-- The ledger is server-written only; spending is atomic and refuses what it
-- must; the balance is a sum.
insert into public.credit_ledger (user_id, amount, reason, ref_id)
values ('11111111-1111-1111-1111-111111111111', 120, 'contest_payout', 'weekly-1');

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare n int; left_over int;
begin
  begin
    insert into public.credit_ledger (user_id, amount, reason, ref_id)
    values ('11111111-1111-1111-1111-111111111111', 999, 'contest_payout', 'self-award');
    assert false, 'a user must not be able to write their own credits';
  exception when insufficient_privilege then null;
  end;

  select balance into left_over from public.credit_balance;
  assert left_over = 120, format('balance should be 120, saw %s', left_over);

  begin
    perform public.unlock_perk('daily-ten');   -- costs 150, has 120
    assert false, 'an unaffordable perk must be refused';
  exception when raise_exception then null;
  end;

  left_over := public.unlock_perk('badge-contender');   -- costs 100
  assert left_over = 20, format('unlock should return the new balance 20, saw %s', left_over);
  select count(*) into n from public.user_achievements where achievement_key = 'credits-contender';
  assert n = 1, 'the badge perk should award the badge in the same transaction';

  begin
    perform public.unlock_perk('badge-contender');
    assert false, 'a perk must not be bought twice';
  exception when unique_violation then null;
  end;

  select count(*) into n from public.credit_ledger;
  assert n = 2, format('alice should see her two ledger rows, saw %s', n);
  raise notice 'ok  credits: ledger is server-written, unlock is atomic and refuses the poor and the repeat';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare n int;
begin
  select count(*) into n from public.credit_ledger;
  assert n = 0, 'bob must not see alice''s ledger';
  raise notice 'ok  credits: the ledger is private';
end $$;
commit;

-- ── hardware runs (0014) ───────────────────────────────────────────────────
insert into public.credit_ledger (user_id, amount, reason, ref_id)
values ('22222222-2222-2222-2222-222222222222', 100, 'contest_payout', 'weekly-2');
insert into public.hardware_jobs (id, user_id, device, qasm, shots, status)
values ('a0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'ibm_brisbane', 'OPENQASM 2.0;', 1024, 'queued');

begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare n int; left_over int;
begin
  select count(*) into n from public.hardware_jobs;
  assert n = 1, 'bob should see his own hardware job';
  begin
    insert into public.hardware_jobs (user_id, device, qasm, shots)
    values ('22222222-2222-2222-2222-222222222222', 'ibm_brisbane', 'OPENQASM 2.0;', 1024);
    assert false, 'a user must not be able to record a hardware run';
  exception when insufficient_privilege then null;
  end;
  -- a consumable perk: same perk, two refs, two charges; same ref twice, refused
  left_over := public.unlock_perk('hardware-run', 'a0000000-0000-0000-0000-000000000001');
  assert left_over = 60, format('first run should leave 60, saw %s', left_over);
  left_over := public.unlock_perk('hardware-run', 'a0000000-0000-0000-0000-000000000002');
  assert left_over = 20, format('second run should leave 20, saw %s', left_over);
  begin
    perform public.unlock_perk('hardware-run', 'a0000000-0000-0000-0000-000000000002');
    assert false, 'the same run must not be charged twice';
  exception when unique_violation then null;
  end;
  raise notice 'ok  hardware: jobs are server-written and a run is charged once per job';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare n int;
begin
  select count(*) into n from public.hardware_jobs;
  assert n = 0, 'alice must not see bob''s hardware jobs';
  raise notice 'ok  hardware: jobs are private';
end $$;
commit;

-- ── billing (0015) ─────────────────────────────────────────────────────────
-- Orders and subscriptions are server-written; use_tool() spends the free
-- allowance first, then credits, never below zero, and nothing for Pro;
-- fulfil_credit_order() credits once and only for the right amount.
insert into public.credit_orders (user_id, razorpay_order_id, pack, credits, amount_paise)
values ('11111111-1111-1111-1111-111111111111', 'order_T1', 'credits-100', 100, 9900);
insert into public.subscriptions (razorpay_subscription_id, user_id, plan, status, current_start, current_end)
values ('sub_T1', '22222222-2222-2222-2222-222222222222', 'pro-monthly', 'active', now() - interval '1 day', now() + interval '29 days');

-- 0020: the profile mirrors the subscription the moment it is written, and
-- the admin views read the plan off the profile.
do $$
declare got record; n int;
begin
  select plan, plan_until into got from public.profiles
   where id = '22222222-2222-2222-2222-222222222222';
  assert got.plan = 'pro', format('bob''s profile should read pro, saw %L', got.plan);
  assert got.plan_until = (select current_end from public.subscriptions where razorpay_subscription_id = 'sub_T1'),
    'plan_until should be the end of the paid period';

  select plan, plan_until into got from public.profiles
   where id = '11111111-1111-1111-1111-111111111111';
  assert got.plan = 'free' and got.plan_until is null, 'alice has no subscription and reads free';

  assert public.effective_plan('pro', now() - interval '1 day') = 'free', 'a lapsed pro plan reads free';
  assert public.effective_plan('pro', null) = 'pro', 'pro with no end reads pro';
  assert public.effective_plan('free', null) = 'free', 'free reads free';

  select plan into got from public.admin_user_overview
   where user_id = '22222222-2222-2222-2222-222222222222';
  assert got.plan = 'pro', 'the admin users view carries the plan';
  select pro_users into n from public.admin_platform_stats;
  assert n = 1, format('the platform totals should count one Pro account, saw %s', n);

  raise notice 'ok  plan: the profile mirrors the subscription';
end $$;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare v jsonb; n int; bal int;
begin
  begin
    perform public.fulfil_credit_order('order_T1', 'pay_x', 9900);
    assert false, 'a user must not be able to mark their own order paid';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.subscriptions (razorpay_subscription_id, user_id, plan, status, current_end)
    values ('sub_self', '11111111-1111-1111-1111-111111111111', 'pro-yearly', 'active', now() + interval '1 year');
    assert false, 'a user must not be able to give themselves Pro';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.credit_orders set status = 'paid', paid_at = now();
  exception when insufficient_privilege then null;
  end;
  select count(*) into n from public.credit_orders where status = 'paid';
  assert n = 0, 'an update with no policy must change nothing';

  assert not public.is_pro(), 'alice has no subscription';

  select balance into bal from public.credit_balance;
  assert bal = 20, format('alice should start billing with 20 credits, saw %s', bal);

  -- 0017: the Compiler gives a free account 10 runs a day.
  for i in 1..10 loop
    v := public.use_tool('code-run');
    assert v->>'source' = 'free', format('run %s should be free, saw %s', i, v);
  end loop;
  v := public.use_tool('code-run');
  assert v->>'source' = 'credits' and (v->>'balance')::int = 19, format('run 11 should cost 1 credit, saw %s', v);

  begin
    for i in 1..100 loop perform public.use_tool('code-run'); end loop;
    assert false, 'an empty wallet must be refused';
  exception when raise_exception then null;
  end;
  select balance into bal from public.credit_balance;
  assert bal = 19, format('a refused run rolls back with its batch, balance should be 19, saw %s', bal);

  begin
    perform public.use_tool('free-lunch');
    assert false, 'an unknown tool must be refused';
  exception when invalid_parameter_value then null;
  end;

  select used into n from public.tool_usage where tool = 'code-run';
  assert n = 11, format('alice used 11 code runs, saw %s', n);

  -- 0016: coursework has its own meter, so a run that claims to be coursework
  -- is counted, not free, and does not touch the code-run allowance.
  v := public.use_tool('coursework-run');
  assert v->>'source' = 'free' and (v->>'free_left')::int = 149, format('coursework run 1 should be free with 149 left, saw %s', v);
  select used into n from public.tool_usage where tool = 'coursework-run';
  assert n = 1, format('the coursework run must be counted, saw %s', n);
  raise notice 'ok  billing: allowance first, then credits, never below zero; orders and Pro are server-written';
end $$;
commit;

begin;
set local role service_role;
do $$
declare bal int;
begin
  assert public.fulfil_credit_order('order_T1', 'pay_1', 9900), 'the first fulfil credits the order';
  assert not public.fulfil_credit_order('order_T1', 'pay_1', 9900), 'a second fulfil changes nothing';
  select coalesce(sum(amount), 0) into bal from public.credit_ledger
   where user_id = '11111111-1111-1111-1111-111111111111';
  assert bal = 119, format('alice should have 19 + 100, saw %s', bal);

  insert into public.credit_orders (user_id, razorpay_order_id, pack, credits, amount_paise)
  values ('11111111-1111-1111-1111-111111111111', 'order_T2', 'credits-300', 300, 24900);
  begin
    perform public.fulfil_credit_order('order_T2', 'pay_2', 100);
    assert false, 'an underpaid order must not be credited';
  exception when invalid_parameter_value then null;
  end;
  raise notice 'ok  billing: an order is credited once, and only for its price';
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare v jsonb; before_bal int; after_bal int; n int;
begin
  assert public.is_pro(), 'bob has an active period';
  select balance into before_bal from public.credit_balance;
  for i in 1..30 loop
    v := public.use_tool('tutor');
    assert v->>'source' = 'pro', format('Pro use %s should be free, saw %s', i, v);
  end loop;
  select balance into after_bal from public.credit_balance;
  assert after_bal = before_bal, 'Pro must not spend credits';
  -- 0017: Pro's Compiler allowance is 25 a day, then credits like anyone.
  for i in 1..25 loop
    v := public.use_tool('code-run');
    assert v->>'source' = 'pro', format('Pro code run %s should be free, saw %s', i, v);
  end loop;
  begin
    v := public.use_tool('code-run');
    assert v->>'source' = 'credits', format('Pro code run 26 should cost credits, saw %s', v);
  exception when raise_exception then null;  -- bob may have none to spend
  end;
  select count(*) into n from public.credit_orders;
  assert n = 0, 'bob must not see alice''s orders';
  raise notice 'ok  billing: Pro is unmetered and orders are private';
end $$;
commit;

update public.subscriptions set status = 'cancelled' where razorpay_subscription_id = 'sub_T1';
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert public.is_pro(), 'a cancelled subscription keeps Pro to the end of the paid period';
end $$;
commit;
update public.subscriptions set status = 'halted' where razorpay_subscription_id = 'sub_T1';
do $$
declare got record;
begin
  select plan, plan_until into got from public.profiles
   where id = '22222222-2222-2222-2222-222222222222';
  assert got.plan = 'free' and got.plan_until is null,
    format('a halted subscription should read free on the profile, saw %L', got.plan);
end $$;
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert not public.is_pro(), 'a halted subscription (payments failing) is not Pro';
  raise notice 'ok  billing: cancelled keeps the paid period, halted does not';
end $$;
commit;

-- ── entitlements (0017, prices and timed courses from 0019) ───────────────
-- unlock_content() charges once per item and writes the unlock in the same
-- transaction; a course lasts 90 days and buying it again extends it; a
-- for-good unlock (a course bought before 0019) refuses a second purchase;
-- nobody writes content_unlocks or review_days directly; the notebook holds
-- 5 live notes free, 10 with Pro, plus bought slots.
-- Top alice up to exactly 1300: two course periods (1000) leave 300, enough
-- for a note slot (50) but not for a lab and a project together (400).
insert into public.credit_ledger (user_id, amount, reason, ref_id)
select '11111111-1111-1111-1111-111111111111', 1300 - coalesce(sum(amount), 0), 'purchase', 'order-test-0017'
  from public.credit_ledger where user_id = '11111111-1111-1111-1111-111111111111';

-- A course alice bought before 0019: expires_at null, so it is hers for good.
insert into public.content_unlocks (user_id, kind, item, credits_spent)
values ('11111111-1111-1111-1111-111111111111', 'course', 'search', 3000);

do $$
declare c int; d int;
begin
  select cost, access_days into c, d from public.content_prices where kind = 'course';
  assert c = 500 and d = 90, format('a course is 500 credits for 90 days, saw %s for %s', c, d);
  select cost into c from public.content_prices where kind = 'project';
  assert c = 150, format('a project is 150 credits, saw %s', c);
  select cost into c from public.content_prices where kind = 'lab';
  assert c = 250, format('a lab is 250 credits, saw %s', c);
  select cost into c from public.content_prices where kind = 'note-slot';
  assert c = 50, format('a note slot is 50 credits, saw %s', c);
  select cost into c from public.tool_meters where tool = 'tutor';
  assert c = 4, format('a tutor message past the allowance is 4 credits, saw %s', c);
  raise notice 'ok  entitlements: 0021 prices';
end $$;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare v jsonb; bal int; n int; cap int; live int; first_end timestamptz; u public.content_unlocks%rowtype;
begin
  select balance into bal from public.credit_balance;
  v := public.unlock_content('course', 'foundations');
  assert v->>'item' = 'foundations' and (v->>'balance')::int = bal - 500, format('course unlock, saw %s', v);
  first_end := (v->>'expires_at')::timestamptz;
  assert first_end between now() + interval '89 days' and now() + interval '91 days',
    format('a course opens for 90 days, saw %s', first_end);

  v := public.unlock_content('course', 'foundations');
  assert (v->>'balance')::int = bal - 1000, format('an extension is charged again, saw %s', v);
  select * into u from public.content_unlocks where kind = 'course' and item = 'foundations';
  assert u.expires_at = first_end + interval '90 days',
    format('an extension adds 90 days to the current end, saw %s after %s', u.expires_at, first_end);
  assert u.purchases = 2 and u.credits_spent = 1000, format('the row counts both purchases, saw %s', row_to_json(u));
  select count(*) into n from public.credit_ledger
   where reason = 'content_unlock' and ref_id in ('course-foundations', 'course-foundations-2');
  assert n = 2, format('each purchase is its own debit, saw %s', n);

  begin
    perform public.unlock_content('course', 'search');
    assert false, 'a course held for good must not be bought again';
  exception when unique_violation then null;
  end;
  begin
    perform public.unlock_content('lab', 'superconducting');
    perform public.unlock_content('project', 'hhl-linear-systems');
    assert false, 'the wallet cannot cover a lab and a project after two course periods';
  exception when raise_exception then null;
  end;
  select count(*) into n from public.content_unlocks;
  assert n = 2, format('the refused batch must leave only the two courses, saw %s', n);
  begin
    perform public.unlock_content('badge', 'x');
    assert false, 'an unknown kind must be refused';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.unlock_content('project', 'Not A Slug');
    assert false, 'an item of the wrong shape must be refused';
  exception when invalid_parameter_value then null;
  end;

  v := public.unlock_content('note-slot', 'slot-99');
  assert v->>'item' = 'slot-1', format('a note slot is numbered by the database, saw %s', v);
  begin
    insert into public.content_unlocks (user_id, kind, item, credits_spent)
    values ('11111111-1111-1111-1111-111111111111', 'lab', 'neutral-atom', 1);
    assert false, 'a user must not write their own unlock';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.review_days (user_id, day, answered, correct)
    values ('11111111-1111-1111-1111-111111111111', current_date, 5, 5);
    assert false, 'a user must not count their own review answers';
  exception when insufficient_privilege then null;
  end;

  cap := public.note_allowance();
  assert cap = 6, format('a free account with one slot holds 6 notes, saw %s', cap);
  select count(*) into live from public.notebook_notes where deleted_at is null;
  for i in (live + 1)..cap loop
    insert into public.notebook_notes (id, user_id, title)
    values ('cap_' || i, '11111111-1111-1111-1111-111111111111', 'n');
  end loop;
  begin
    insert into public.notebook_notes (id, user_id, title)
    values ('cap_over', '11111111-1111-1111-1111-111111111111', 'n');
    assert false, 'a note past the allowance must be refused';
  exception when program_limit_exceeded then null;
  end;
  -- Saving a note already held is not a new note.
  insert into public.notebook_notes (id, user_id, title)
  values ('cap_' || cap, '11111111-1111-1111-1111-111111111111', 'edited')
  on conflict (id) do update set title = excluded.title;
  -- Delete one, and its place is free; undeleting it past the cap is refused.
  update public.notebook_notes set deleted_at = now() where id = 'cap_' || cap;
  insert into public.notebook_notes (id, user_id, title)
  values ('cap_new', '11111111-1111-1111-1111-111111111111', 'n');
  begin
    update public.notebook_notes set deleted_at = null where id = 'cap_' || cap;
    assert false, 'an undelete past the allowance must be refused';
  exception when program_limit_exceeded then null;
  end;
  raise notice 'ok  entitlements: unlocks are atomic, courses extend, for-good is once; notes hold to the allowance';
end $$;
commit;

update public.subscriptions set status = 'active' where razorpay_subscription_id = 'sub_T1';
do $$ begin
  assert (select plan from public.profiles where id = '22222222-2222-2222-2222-222222222222') = 'pro',
    'reactivating the subscription puts the profile back on pro';
  raise notice 'ok  plan: the profile follows every change to the subscription';
end $$;
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$
declare n int;
begin
  assert public.note_allowance() = 10, 'Pro holds 10 notes';
  select count(*) into n from public.content_unlocks;
  assert n = 0, 'bob must not see alice''s unlocks';
  raise notice 'ok  entitlements: Pro holds 10 notes, and unlocks are private';
end $$;
commit;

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

-- ── shared usage counters (0022) ──────────────────────────────────────────
begin;
set local role service_role;
do $$
declare n int;
begin
  assert public.bump_usage_counter('tutor:site', date '2026-11-09') = 1, 'a new day starts at one';
  assert public.bump_usage_counter('tutor:site', date '2026-11-09') = 2, 'the same day counts up';
  assert public.bump_usage_counter('tutor:user:a', date '2026-11-09') = 1, 'buckets are separate';
  assert public.bump_usage_counter('tutor:site', date '2026-11-10') = 1, 'a new day starts again';
  perform public.bump_usage_counter('tutor:site', date '2026-11-20');
  select count(*) into n from public.usage_counters where bucket = 'tutor:site';
  assert n = 1, format('days older than a week are trimmed, saw %s rows', n);
end $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare n int;
begin
  begin
    perform public.bump_usage_counter('tutor:site', date '2026-11-20');
    assert false, 'a learner must not be able to bump a counter';
  exception when insufficient_privilege then null;
  end;
  begin
    select count(*) into n from public.usage_counters;
    assert false, 'a learner must not be able to read the counters';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  usage counters: atomic per bucket and day, trimmed, server only';
end $$;
commit;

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
