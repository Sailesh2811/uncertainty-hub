# Database

The whole schema, in files that can rebuild it from nothing.

That is the change this directory represents. The previous schema could not be
rebuilt: four of its tables (`profiles`, `lesson_progress`, `quiz_scores`,
`saved_code`) were created by hand in the Supabase dashboard and appear in no
migration, and one trigger the backend depended on was defined nowhere at all.
Everything now lives here, and `tests/run.sh` proves it applies to an empty
database and behaves as documented.

```
reset/empty-storage.mjs    empties the notebook-assets bucket. Run this first.
reset/000_hard_reset.sql   drops all app data. Keeps accounts. Then this.
reset/001_delete_all_...   deletes every account. Opt-in; usually skipped.
migrations/0001..0006      the schema, applied in numeric order.
tests/                     a local harness that runs all of the above for real.
legacy/                    the old migration series, kept as history. Do not run.
```

## Applying it

**Step 0 — empty the storage bucket.** This one is not SQL:

```bash
node supabase/reset/empty-storage.mjs          # --dry-run to look first
```

Supabase guards its storage tables with a `storage.protect_delete()` trigger, so
`delete from storage.objects` is refused outright (`ERROR: 42501: Direct
deletion from storage tables is not allowed`). The guard is right — a row there
is the database's record of a file that also exists in object storage, and
deleting only the row orphans the file with nothing left pointing at it. The
script uses the Storage API, which removes both halves. By hand instead:
Dashboard → Storage → `notebook-assets` → delete the bucket.

**Then** open the SQL editor (Dashboard → SQL Editor → New query) and run each
file top to bottom, in this order:

1. `reset/000_hard_reset.sql` — **destructive.** Drops the `public` schema and
   the bucket's storage policies, so every row of application data goes. It
   deliberately does **not** touch `auth.users`: accounts survive, everyone can
   still log in, and they simply start from zero progress. Read its header
   before running it, and skip it on a project that never had the old schema.
2. `migrations/0001_foundation.sql`
3. `migrations/0002_identity.sql`
4. `migrations/0003_learning.sql`
5. `migrations/0004_workbench.sql`
6. `migrations/0005_notebook.sql`
7. `migrations/0006_engagement.sql`

Step 0 is genuinely optional if you do not mind keeping the old images: 0005
upserts the bucket's settings either way. The files simply survive under their
existing public URLs, attached to notes that no longer exist.

**Deleting accounts is separate and opt-in.** `reset/001_delete_all_accounts.sql`
does that, and only that. It is split out because it is the one part of a reset
that takes something a user cannot earn back: progress can be redone, an account
cannot be un-deleted, and an OAuth signup may not even remember which provider it
used. If you skip it, `0002_identity.sql` backfills a profile for every surviving
account, so nobody is left holding an account with no profile row.

They must run in that order: 0001 defines the helper functions every later file
constrains its columns with, and 0006's view reads tables from 0002 through
0005. Each file is one transaction, so a failure leaves that file unapplied
rather than half applied.

Nothing here is idempotent by design — these use plain `create table`, not
`create table if not exists`, so running one twice fails loudly instead of
silently agreeing with a table it did not create. That is the property the old
series lacked.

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

Needs a local PostgreSQL 15+ on `PATH` and nothing else. It builds a throwaway
cluster in a temp directory, stubs the parts of `auth` and `storage` that
Supabase provides, applies the reset and every migration, and runs
`01_schema_assertions.sql` against the result. It never touches a cluster you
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
