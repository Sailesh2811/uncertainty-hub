#!/usr/bin/env bash
#
# Apply the reset and the whole migration series to a throwaway Postgres, then
# run the behavioural assertions against it.
#
# This is the only way to find out whether the schema works before running it
# against the live project, where the reset is not undoable. It catches the
# class of bug that reading cannot: a plpgsql body that does not compile, a
# trigger that does not fire, an RLS policy that does not actually isolate.
#
#   Usage:  supabase/tests/run.sh
#
#   Needs:  a local PostgreSQL 15+ (initdb, pg_ctl, psql on PATH) and node.
#           It creates its own cluster in a temp directory on port 55432,
#           uses it, and throws it away. It never touches any cluster you
#           already run, and never touches the Supabase project.
#
# The reset and the migrations are applied by ../migrate.mjs, the same runner
# that applies them to the live project -- deliberately, so the thing this
# harness proves is the thing production runs, ledger and all. Applying the
# files with a bare psql loop here would have tested a code path nobody uses.
#
# The `auth` and `storage` schemas Supabase provides are stubbed by
# 00_supabase_stub.sql -- see the note at the top of that file.

set -euo pipefail

PORT="${QCB_TEST_PORT:-55432}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORK="${TMPDIR:-/tmp}/qcb-schema-check-$$"
PGDATA="$WORK/pgdata"

cleanup() {
  pg_ctl -D "$PGDATA" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$WORK" 2>/dev/null || true
}
trap cleanup EXIT

echo "── building a throwaway cluster on port $PORT ──"
mkdir -p "$WORK"
initdb -D "$PGDATA" -U postgres --auth=trust -E UTF8 >/dev/null
pg_ctl -D "$PGDATA" -o "-p $PORT -c listen_addresses=127.0.0.1" \
       -l "$WORK/pg.log" -w start >/dev/null

PSQL=(psql -w -h 127.0.0.1 -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" -d postgres -c "create database qcb_check;" >/dev/null

run() { "${PSQL[@]}" -d qcb_check -f "$1"; }

echo "── stubbing auth + storage ──"
run "$ROOT/supabase/tests/00_supabase_stub.sql"

DB_URL="postgresql://postgres@127.0.0.1:$PORT/qcb_check"

echo "── reset + migrations (via supabase/migrate.mjs) ──"
node "$ROOT/supabase/migrate.mjs" reset --yes --db-url "$DB_URL"

# Applying twice must be a no-op. This is the property the ledger exists for,
# and the one a hand-run series could never have: the migrations themselves are
# plain `create table`, so a second pass without a ledger fails outright.
echo "── re-running up (must be a no-op) ──"
node "$ROOT/supabase/migrate.mjs" up --db-url "$DB_URL"

echo "── status (must report nothing pending) ──"
node "$ROOT/supabase/migrate.mjs" status --db-url "$DB_URL"

echo "── assertions ──"
run "$ROOT/supabase/tests/01_schema_assertions.sql"
run "$ROOT/supabase/tests/02_project_submissions.sql"

echo
echo "PASS — the schema applies from empty and behaves as documented."
