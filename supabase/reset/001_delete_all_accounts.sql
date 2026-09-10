-- ═══════════════════════════════════════════════════════════════════════════
-- OPTIONAL — delete every account.
--
-- This is split out of 000_hard_reset.sql because it is the one part of a reset
-- that takes something from real people. Dropping application data costs a user
-- their progress, which they can earn again. Dropping their account signs them
-- out for good and makes them register from scratch, and if they signed up with
-- an OAuth provider they may not even remember which one.
--
-- RUN IT ONLY IF YOU MEAN IT. There is no undo, and Supabase keeps no copy.
--
-- ORDER
--   * Before the migrations: the cascades out of auth.users have nothing to
--     cascade to (public is empty), so this is just the identity rows.
--   * After the migrations: it also empties every table, since all of them
--     cascade from auth.users. Same end state, more work.
--   Either is correct. Before is cheaper.
--
-- If you skip this file, 0002_identity.sql backfills a profile for every
-- surviving account, so nobody is left with an account and no profile.
-- ═══════════════════════════════════════════════════════════════════════════

-- Count what you are about to remove, and look at it, before running the
-- delete below:
--
--   select count(*) as accounts from auth.users;
--   select email, created_at, last_sign_in_at from auth.users
--    order by created_at desc limit 50;

begin;
delete from auth.users;
commit;

-- Should return 0.
--   select count(*) from auth.users;
