# Supabase database

The current schema is defined by the ordered SQL migrations in `migrations/` (currently `0001_foundation.sql` through `0020_profile_plan.sql`). `legacy/` contains superseded migration history and should not be applied to a new database.

The schema supports Supabase Auth, learner profiles and progress, assessments and contests, notebook data and storage, saved work, engagement/review, admin functions, credits, and hardware jobs. Row-level security is a core authorization boundary. Backend callers normally use a PostgREST client carrying the authenticated user's access token; a small number of server-owned writes use the service-role key. See `backend/app/db.py` and the relevant migration policies before changing access rules.

## Configure and migrate

Backend runtime configuration is documented in `backend/.env.example`. It requires:

```text
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_ANON_KEY=<project public key>
SUPABASE_SERVICE_KEY=<service role key>
```

The frontend uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Those values are public build configuration; never use a service-role key in the browser.

From the repository root, use the migration runner:

```powershell
npm run db:status
npm run db:migrate
npm run db:migrate -- --dry-run
```

The runner records applied migration names and checksums in `qcb_meta.schema_migrations`. It applies pending migrations in order and fails if an already-applied file has changed. Add a new numbered migration for schema changes; do not edit an applied migration. The runner can connect using the Supabase Management API or `psql`; its error output describes the required environment variables and options.

## Reset warning

Reset is destructive. It drops application data in `public` and reapplies the migrations. Read the reset SQL and runner before using it, and use only against a disposable database or after confirming a backup and explicit data-loss plan.

```powershell
npm run db:reset -- --dry-run
npm run db:reset -- --yes
```

The notebook-assets bucket is object storage, separate from Postgres. `npm run db:empty-storage` removes its stored objects and should only be used when intentionally clearing those files. User-account deletion is a separate opt-in script under `reset/`.

## Database tests

`tests/run.sh` builds a disposable local Postgres test environment, applies the current migration series, and checks schema behavior such as triggers and RLS. Follow the script's prerequisites and inspect its reset behavior before running it. Do not point test or reset commands at a database containing data you need.

## Deployment notes

- Apply schema migrations deliberately as part of a release process and confirm `db:status` afterward.
- Keep the service-role key only in backend secrets. Restrict its use to operations that cannot safely be performed through user-scoped RLS.
- Keep schema policy tests in step with policy changes. A syntactically valid migration alone does not prove row isolation.
- `legacy/` and `legacy/backups/` are archival material, not deployment input.
