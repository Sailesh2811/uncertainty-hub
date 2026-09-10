// Empty and remove the `notebook-assets` bucket, through the Storage API.
//
// WHY THIS IS NOT SQL
// Supabase protects its storage tables with a `storage.protect_delete()`
// trigger, so `delete from storage.objects` fails outright:
//
//   ERROR: 42501: Direct deletion from storage tables is not allowed.
//          Use the Storage API instead.
//
// That guard is correct — a row in `storage.objects` is the database's record
// of a file that also exists in object storage, and deleting only the row
// orphans the file forever with nothing left pointing at it to clean up. The
// Storage API removes both halves. So the reset's storage step lives here
// instead of in 000_hard_reset.sql.
//
// USAGE (from the repo root, before running the reset SQL):
//
//   SUPABASE_URL=https://<ref>.supabase.co \
//   SUPABASE_SERVICE_KEY=<service_role key> \
//   node supabase/reset/empty-storage.mjs
//
// On Windows PowerShell:
//
//   $env:SUPABASE_URL="https://<ref>.supabase.co"
//   $env:SUPABASE_SERVICE_KEY="<service_role key>"
//   node supabase/reset/empty-storage.mjs
//
// It reads backend/.env when those variables are not already set, so in this
// repo `node supabase/reset/empty-storage.mjs` on its own is usually enough.
//
// DESTRUCTIVE. Every uploaded notebook image is deleted and not recoverable.
// Pass --dry-run first to see the count without deleting anything.

// No dependencies on purpose. Reaching into frontend/node_modules for
// supabase-js would tie a repo-root reset script to whether the frontend's
// packages happen to be installed, and to that package's internal file layout.
// The Storage REST API is a handful of HTTP calls and node has had global
// fetch since 18.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..', '..')

const BUCKET = 'notebook-assets'
const DRY_RUN = process.argv.includes('--dry-run')

// ── configuration ──────────────────────────────────────────────────────────

function fromEnvFile() {
  const path = join(repo, 'backend', '.env')
  if (!existsSync(path)) return {}
  const out = {}
  for (const line of readFileSync(path, 'utf-8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

const fileEnv = fromEnvFile()
const url = process.env.SUPABASE_URL || fileEnv.SUPABASE_URL
// SUPABASE_KEY is the old name for the same value; accepted so an existing
// backend/.env works without being edited first.
const key =
  process.env.SUPABASE_SERVICE_KEY ||
  fileEnv.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_KEY ||
  fileEnv.SUPABASE_KEY

if (!url || !key) {
  console.error(
    'Need SUPABASE_URL and SUPABASE_SERVICE_KEY (the service_role key — the\n' +
    'anon key cannot delete other users\' files). Set them in the environment\n' +
    'or in backend/.env.',
  )
  process.exit(1)
}

const base = url.replace(/\/+$/, '')

// service_role, because the objects belong to every user and are laid out one
// prefix per uid. No signed-in identity can see across those prefixes, which is
// the whole point of the policies in 0005 — so this is one of the few jobs that
// genuinely requires the key that bypasses them.
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
}

async function api(method, path, body) {
  const res = await fetch(`${base}/storage/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let payload = null
  try { payload = text ? JSON.parse(text) : null } catch { payload = text }
  if (!res.ok) {
    const detail = payload?.message || payload?.error || text || res.statusText
    throw new Error(`${method} ${path} -> ${res.status}: ${detail}`)
  }
  return payload
}

// ── walk the bucket ────────────────────────────────────────────────────────
// Objects are stored as `<uid>/<file>`, so listing is two levels: the uid
// prefixes, then the files under each. The list endpoint returns a folder as an
// entry with a null `id`, which is how a prefix is told from a file.

const PAGE = 1000

async function listAll(prefix) {
  const entries = []
  for (let offset = 0; ; offset += PAGE) {
    const page = await api('POST', `/object/list/${BUCKET}`, {
      prefix,
      limit: PAGE,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    })
    entries.push(...page)
    if (page.length < PAGE) break
  }
  return entries
}

async function collectPaths() {
  const paths = []
  for (const top of await listAll('')) {
    if (top.id) {
      // A file at the bucket root. Not the layout the app writes, but a reset
      // that skipped it would leave the bucket undeletable.
      paths.push(top.name)
      continue
    }
    for (const entry of await listAll(top.name)) {
      paths.push(`${top.name}/${entry.name}`)
    }
  }
  return paths
}

// ── run ────────────────────────────────────────────────────────────────────
// Wrapped in a function that returns an exit code rather than calling
// process.exit() inline. On Windows, exiting while fetch's keep-alive sockets
// are still open aborts libuv with
//   Assertion failed: !(handle->flags & UV_HANDLE_CLOSING), src/win/async.c
// after the output has already printed — which looks exactly like the script
// crashed on a job it had in fact just finished.

async function main() {
  let buckets
  try {
    buckets = await api('GET', '/bucket')
  } catch (err) {
    console.error(`Could not reach Storage: ${err.message}`)
    return 1
  }
  if (!buckets.some((b) => b.name === BUCKET)) {
    console.log(`Bucket "${BUCKET}" does not exist — nothing to do.`)
    return 0
  }

  const paths = await collectPaths()
  console.log(`Found ${paths.length} object(s) in "${BUCKET}".`)

  if (DRY_RUN) {
    for (const p of paths.slice(0, 20)) console.log(`  ${p}`)
    if (paths.length > 20) console.log(`  ... and ${paths.length - 20} more`)
    console.log('\nDry run — nothing deleted.')
    return 0
  }

  // The delete endpoint takes up to 1000 paths per call.
  for (let i = 0; i < paths.length; i += PAGE) {
    const batch = paths.slice(i, i + PAGE)
    try {
      await api('DELETE', `/object/${BUCKET}`, { prefixes: batch })
    } catch (err) {
      console.error(`Failed to delete a batch: ${err.message}`)
      return 1
    }
    console.log(`  deleted ${Math.min(i + PAGE, paths.length)}/${paths.length}`)
  }

  // Deleting the bucket too, so 0005 recreates it from scratch with the file-size
  // limit and MIME allowlist the migration declares. An emptied bucket left
  // behind keeps whatever settings it was last given by hand.
  try {
    await api('DELETE', `/bucket/${BUCKET}`)
  } catch (err) {
    console.error(
      `Objects are gone but the bucket could not be removed: ${err.message}\n` +
      `That is not fatal — 0005_notebook.sql upserts the bucket's settings, so it\n` +
      `will be brought back in line either way.`,
    )
    return 1
  }

    console.log(`\nDone — "${BUCKET}" emptied and removed. Now run the reset SQL.`)
  return 0
}

process.exitCode = await main()
