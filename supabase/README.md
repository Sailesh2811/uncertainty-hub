# Database

The whole schema, in files that can rebuild it from nothing.

That is the change this directory represents. The previous schema could not be
rebuilt: four of its tables (`profiles`, `lesson_progress`, `quiz_scores`,
`saved_code`) were created by hand in the Supabase dashboard and appear in no
migration, and one trigger the backend depended on was defined nowhere at all.
Everything now lives here, and `tests/run.sh` proves it applies to an empty
database and behaves as documented.

```
migrate.mjs                applies all of the below, and records what it applied.
reset/empty-storage.mjs    empties the notebook-assets bucket. Run this first.
reset/000_hard_reset.sql   drops all app data. Keeps accounts. Then this.
reset/001_delete_all_...   deletes every account. Opt-in; usually skipped.
migrations/0001..0006      the schema, applied in numeric order.
tests/                     a local harness that runs all of the above for real.
legacy/                    the old migration series, kept as history. Do not run.
```

## Applying it

```bash
npm run db:status                 # what is applied, what is pending
npm run db:migrate                # apply everything pending, in order
npm run db:migrate -- --dry-run   # say what it would apply, touch nothing
```

`supabase/migrate.mjs` does the applying and keeps a ledger of it in
`qcb_meta.schema_migrations` -- one row per file, with its sha256 and when it
ran. So `db:migrate` applies what is missing and nothing else, running it twice
is a no-op rather than an error, and adding an `0007` later is one command
rather than a question about which files are already in.

Three things follow from the ledger, and each of them is the point:

* **It is safe in a deploy step.** The files are deliberately not idempotent
  (plain `create table`), so before the ledger the only way to re-run the series
  was to know, by hand, where it had got to.
* **An edited migration is a hard error.** If a file's checksum no longer
  matches what was applied, the file in git has stopped describing the database
  it built, and a fresh environment would not come out like production. The fix
  is a new numbered file; `db:status` names the offender and prints the one
  statement that re-checksums it if the edit really was cosmetic.
* **The ledger lives outside `public`.** `000_hard_reset.sql` drops that whole
  schema, so a ledger inside it would be destroyed by the very operation whose
  result it has to record. `qcb_meta` survives, and `reset` clears it
  deliberately.

### Credentials

Two ways in. The default needs no psql, no Docker and no database password:

`SUPABASE_URL` names the project and is already in `backend/.env`, which the
runner reads. The token is yours and belongs in your shell, not in that file:

```bash
export SUPABASE_ACCESS_TOKEN=sbp_...            # PowerShell: $env:SUPABASE_ACCESS_TOKEN="sbp_..."
npm run db:status
```

It is a **personal access token** from
[supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens),
and it is none of the three project keys. Those authenticate a *caller* against
one project's data; this one authenticates *you* against the control plane, so it
can run DDL and reach every project you own. That is exactly why it should not
live in `backend/.env` -- that file is the API's runtime config and gets copied
to wherever the API runs, which has no business holding a key that can drop a
schema.

The other way is psql, which is what the test harness uses and what CI would use
against a throwaway database:

```bash
node supabase/migrate.mjs up --db-url "postgresql://postgres:...@host:5432/postgres"
```

### Starting over

`reset` is the destructive path: it drops `public`, clears the ledger, and
replays `0001`-`0006` onto the empty schema.

```bash
npm run db:empty-storage          # step 0, and not optional -- see below
npm run db:reset                  # refuses, and explains what it would destroy
npm run db:reset -- --yes         # means it
```

It leaves **accounts alone**: `auth.users` is untouched, everyone can still log
in, and they simply start from zero progress. `0002_identity.sql` backfills a
profile for every surviving account, so nobody is left holding an account with
no profile row -- the signup trigger fires only on INSERT, and without the
backfill those users' dashboards would be silently empty. Deleting accounts is
separate and opt-in (`reset/001_delete_all_accounts.sql`, run by hand), because
progress can be redone and an account cannot be un-deleted.

**Storage is step 0 and it is not SQL.** Supabase guards its storage tables with
a `storage.protect_delete()` trigger, so `delete from storage.objects` is refused
outright (`ERROR: 42501: Direct deletion from storage tables is not allowed`).
The guard is right -- a row there is the database's record of a file that also
exists in object storage, and deleting only the row orphans the file with nothing
left pointing at it. `empty-storage.mjs` goes through the Storage API, which
removes both halves. Skipping it is survivable if you do not mind the orphans:
0005 upserts the bucket either way, and the old images simply survive under their
existing public URLs attached to notes that no longer exist.

### Doing it by hand

Still possible, and still the fallback if you have no access token: open the SQL
editor (Dashboard -> SQL Editor -> New query) and run `reset/000_hard_reset.sql`
followed by `migrations/0001` through `0006`, in that order. They must run in
order -- 0001 defines the helper functions every later file constrains its
columns with, and 0006's view reads tables from 0002 through 0005. Each file is
one transaction, so a failure leaves that file unapplied rather than half
applied. Nothing here is idempotent by design: plain `create table`, not
`create table if not exists`, so running one twice fails loudly instead of
silently agreeing with a table it did not create.

If you do apply files by hand, tell the ledger, or the next `db:migrate` will
try them again:

```sql
insert into qcb_meta.schema_migrations (filename, checksum) values (...);
```

`db:status` prints the checksum it expects for each file.

### After applying

Point the backend at the project. `backend/.env` needs three values now, not
two — see `backend/.env.example`:

```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_ANON_KEY=<the anon/public key>
SUPABASE_SERVICE_KEY=<the service_role key>
```

`SUPABASE_ANON_KEY` is new and the API will refuse to start without it. It is
required because requests are now authorized as the *caller* rather than as
service_role; see "Authorization" below.

Then sign in once and confirm the account came back:

```sql
select id, email, full_name, role from public.profiles;
```

One row, created by the `on_auth_user_created` trigger. If it is empty, the
trigger did not fire and nothing else will work.

## Authorization

**The backend talks to PostgREST as the user who made the request.** It builds a
client per request from that caller's verified access token (`app/db.py`), so
the RLS policies in these migrations are the actual boundary.

Before, every request used the service_role key, which bypasses RLS entirely.
That made each `.eq("user_id", ...)` in a route load-bearing authorization
rather than a narrowing of an already-limited result — forget one on a new
route and any signed-in caller could read or delete any other user's row by id.
The policies were written and then bypassed on every request.

The filters are still there. They are how the queries find their indexes, and
they say what the code means. They are just no longer the only thing between
two users.

One write still uses service_role: awarding achievements. `user_achievements`
has no insert policy at all, deliberately — a client that could write there
could award itself every badge — so the sync route uses `service_db()`, derives
the badges from `user_stats`, and takes the uid from the verified token. If you
reach for `service_db()` for anything else, write a policy instead.

## Testing a change

```bash
supabase/tests/run.sh
```

Needs a local PostgreSQL 15+ on `PATH`, and node. It builds a throwaway cluster
in a temp directory, stubs the parts of `auth` and `storage` that Supabase
provides, applies the reset and every migration, and runs
`01_schema_assertions.sql` against the result.

It applies them **through `migrate.mjs`**, over psql, rather than with a loop of
its own -- so the runner this harness proves is the runner that touches
production, ledger and all. It then runs `up` a second time and asserts it is a
no-op, which is the one property a hand-applied series could never have. It never touches a cluster you
already run and never touches the Supabase project.

Run it before applying anything to the live project. The reset is not undoable,
and this is the only place a mistake is cheap. It has already caught three things reading could not: a
`security definer` function that would not compile, a trigger that would have
broken notebook sync on every device, and a reset that tried to delete storage
rows from SQL.

That last one only became catchable once the stub grew a `protect_delete`
trigger, and it had to be **statement-level** to match reality: the project that
produced the error has no `notebook-assets` bucket at all, so the delete matched
nothing and still failed. A row-level copy never fires on an empty table, which
is precisely how the first version of the stub green-lit a statement that cannot
run. A stub more permissive than the real thing is worse than no stub.

`npm run check:schema` (in `frontend/`) is the cheap companion: it fails if the
code talks to a table no migration creates, which is exactly the drift that made
this rebuild necessary.

## Conventions

Written out in full at the top of `0001_foundation.sql`. In short:

- Ownership is `user_id uuid not null references auth.users(id) on delete
  cascade`. **Never an email** — Supabase lets a user change theirs, and it is
  null for OAuth-only identities, so an email key silently forks one account
  into two.
- Every table has RLS enabled and at least one policy. `01_schema_assertions.sql`
  checks the catalogue for this, so a new table without one fails the suite
  rather than being quietly world-readable.
- A rebuild keeps accounts by default, and `0002_identity.sql` backfills a
  profile for every account that already existed. The signup trigger fires only
  on INSERT, so without that backfill every pre-existing user has an account and
  no profile — a silent failure in which the dashboard is simply empty for them.
- `updated_at` is stamped by the shared `touch_updated_at()` trigger. The one
  exception is `notebook_notes`, where it is the client's sync clock rather than
  an audit stamp — the reason is written at the point where the trigger is
  deliberately absent.
- Content ids (`lesson_id`, `project_slug`, `achievement_key`) are text matching
  the file names in the repo. There is no content table to point a foreign key
  at: the curriculum lives in git and a database copy would be a second source
  of truth.
- Derived numbers are derived. XP and streaks are the `user_stats` view, not
  columns, so they cannot drift out of step with what actually happened.

## legacy/

The twelve original migrations, the `RUN_PENDING.sql` that concatenated three of
them, and the pre-cutover data snapshot. Kept because they record what the live
database was built from and why several decisions were made. **Do not run them.**
They target a schema that no longer exists, and two of them share the number
`011`.
