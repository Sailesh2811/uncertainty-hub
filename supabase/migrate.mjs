#!/usr/bin/env node
//
// Apply this directory's schema to a database, and remember what it applied.
//
//   node supabase/migrate.mjs status
//   node supabase/migrate.mjs up            [--dry-run]
//   node supabase/migrate.mjs reset --yes   [--dry-run]      DESTRUCTIVE
//
// WHAT THIS REPLACES
// Opening the Supabase SQL editor and pasting seven files in the right order,
// from memory, against production. That works exactly once. It leaves no record
// of what ran, so the second time round the only way to find out which files
// are already applied is to read the schema and infer it -- and the files are
// deliberately not idempotent, so a wrong guess fails halfway through a
// transaction on live data. Adding an 0007 later meant knowing, by hand, that
// 0001-0006 were in.
//
// So the runner keeps a ledger. `qcb_meta.schema_migrations` records the file
// name, its sha256 and when it ran; `up` applies what is missing, in numeric
// order, and nothing else. Running it twice is a no-op instead of a failure,
// which is the property that makes it safe to put in a deploy step.
//
// THE LEDGER LIVES OUTSIDE `public` ON PURPOSE. `reset/000_hard_reset.sql` does
// `drop schema public cascade`, so a ledger in `public` would be dropped by the
// very operation whose result it has to record. `qcb_meta` survives, and
// `reset` clears it explicitly as part of the same run.
//
// CHECKSUMS ARE CHECKED, NOT JUST STORED. Editing a migration that has already
// run is the mistake this catches: the file in git no longer describes the
// database it built, so a fresh environment comes out different from
// production. It is a hard error, and the fix is a new numbered file.
//
// TWO WAYS TO REACH A DATABASE
//   * Supabase Management API (default). Needs SUPABASE_ACCESS_TOKEN -- a
//     personal access token from https://supabase.com/dashboard/account/tokens,
//     which is NOT any of the project keys -- plus SUPABASE_URL to name the
//     project. No psql, no Docker, no database password.
//   * psql, with --db-url <postgres connection string>. This is what
//     tests/run.sh drives, so the runner that touches production is the one the
//     test harness proves before every change.
//
// No dependencies, for the same reason empty-storage.mjs has none: a script
// that rebuilds the database should not stop working because someone has not
// run `npm install` in frontend/.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')

const MIGRATIONS = join(here, 'migrations')
const RESET_SQL = join(here, 'reset', '000_hard_reset.sql')

const LEDGER = 'qcb_meta.schema_migrations'
const LEDGER_DDL = `
create schema if not exists qcb_meta;
create table if not exists qcb_meta.schema_migrations (
  filename   text primary key,
  checksum   text        not null,
  applied_at timestamptz not null default now()
);
comment on table qcb_meta.schema_migrations is
  'Ledger for supabase/migrate.mjs. Outside public so the hard reset, which drops that schema, cannot take it along.';
`

// -- arguments --------------------------------------------------------------

const argv = process.argv.slice(2)
const has = (flag) => argv.includes(flag)
const value = (flag) => {
  const i = argv.indexOf(flag)
  return i === -1 ? null : argv[i + 1]
}
// The command is the first bare word — but a flag's *value* is a bare word too,
// so `--db-url postgres://...` ahead of the command would otherwise be read as
// the command and rejected as unknown.
const FLAGS_WITH_VALUES = ['--db-url']
const positional = argv.filter(
  (a, i) => !a.startsWith('-') && !FLAGS_WITH_VALUES.includes(argv[i - 1])
)
const command = positional[0] ?? 'status'

const DRY_RUN = has('--dry-run')
const DB_URL = value('--db-url') ?? process.env.DATABASE_URL ?? null

function die(message) {
  console.error(`\nmigrate -- ${message}\n`)
  process.exit(1)
}

// -- configuration ----------------------------------------------------------

// Same reader as empty-storage.mjs: backend/.env already holds SUPABASE_URL for
// the API, so in this repo the usual invocation needs nothing in the
// environment beyond the access token.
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
const env = (name) => process.env[name] || fileEnv[name] || ''

// -- executors --------------------------------------------------------------
// Both take SQL and either return rows or throw. Nothing below this section
// knows which one is in use.

// psql's default column separator is a pipe, which a comment or a checksum
// could contain. ASCII unit separator cannot appear in any of these columns.
const SEP = '\x1f'

function psqlExecutor(url) {
  const probe = spawnSync('psql', ['--version'], { encoding: 'utf-8' })
  if (probe.error) die('--db-url was given but psql is not on PATH.')
  return {
    describe: `psql -> ${url.replace(/:[^:@/]*@/, ':****@')}`,
    async run(sql, { rows = false } = {}) {
      // Through stdin rather than -c: a migration is a whole script, and -c
      // sends its argument as a single query string, which wraps the file's own
      // `begin`/`commit` inside a second implicit transaction. -f reads it the
      // way the SQL editor does.
      const args = ['-w', '-v', 'ON_ERROR_STOP=1', '-q']
      if (rows) args.push('-t', '-A', '-F', SEP)
      args.push(url, '-f', '-')
      const r = spawnSync('psql', args, {
        input: sql,
        encoding: 'utf-8',
        maxBuffer: 64 * 1024 * 1024,
      })
      if (r.error) throw r.error
      if (r.status !== 0) throw new Error((r.stderr || r.stdout || '').trim())
      if (!rows) return []
      return r.stdout.split('\n').filter(Boolean).map((l) => l.split(SEP))
    },
  }
}

function managementApiExecutor() {
  const url = env('SUPABASE_URL')
  const token = env('SUPABASE_ACCESS_TOKEN')
  if (!url) die('SUPABASE_URL is not set (backend/.env or the environment).')
  if (!token) {
    die(
      'SUPABASE_ACCESS_TOKEN is not set.\n\n' +
      '  It is a personal access token, not one of the project keys: create one\n' +
      '  at https://supabase.com/dashboard/account/tokens and export it, or pass\n' +
      '  --db-url <postgres connection string> to go through psql instead.'
    )
  }
  const ref = new URL(url).hostname.split('.')[0]
  const endpoint = `https://api.supabase.com/v1/projects/${ref}/database/query`
  return {
    describe: `Management API -> project ${ref}`,
    async run(sql, { rows = false } = {}) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sql }),
      })
      const text = await res.text()
      if (!res.ok) {
        let detail = text
        try { detail = JSON.parse(text).message ?? text } catch { /* keep the raw body */ }
        throw new Error(`HTTP ${res.status} -- ${detail}`)
      }
      if (!rows) return []
      const body = text ? JSON.parse(text) : []
      // The endpoint returns objects; the psql path returns positional arrays.
      // Normalise here so the callers below stay executor-agnostic.
      return Array.isArray(body) ? body.map((r) => Object.values(r).map(String)) : []
    },
  }
}

// Built on first use, not at import: constructing it validates configuration,
// and `migrate.mjs --help`-style mistakes should be answered with the mistake
// rather than with a complaint about a missing access token.
let executor = null
const db = {
  get describe() { return (executor ??= build()).describe },
  run(...args) { return (executor ??= build()).run(...args) },
}
function build() {
  return DB_URL ? psqlExecutor(DB_URL) : managementApiExecutor()
}

// -- the migration set ------------------------------------------------------

const sha256 = (s) => createHash('sha256').update(s, 'utf-8').digest('hex')

// The checksum is taken over the file with its line endings normalised to LF.
// Git's core.autocrlf rewrites a checkout's endings per machine, so the same
// committed file hashed differently on two machines (or on one machine before
// and after a re-checkout) and read as "edited since it was applied" when
// nothing in the SQL had changed. Rows recorded before this rule hold the hash
// of whatever bytes were on disk at the time, so a ledger row also matches on
// the raw-byte hash (`rawChecksum`); new rows record the normalised one.
const normalise = (s) => s.replace(/\r\n?/g, '\n')

function localMigrations() {
  return readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort() // zero-padded numeric prefixes, so lexical order is numeric order
    .map((f) => {
      const sql = readFileSync(join(MIGRATIONS, f), 'utf-8')
      return { filename: f, sql, checksum: sha256(normalise(sql)), rawChecksum: sha256(sql) }
    })
}

const recorded = (row, m) => row.checksum === m.checksum || row.checksum === m.rawChecksum

async function appliedMigrations() {
  await db.run(LEDGER_DDL)
  const rows = await db.run(
    `select filename, checksum, applied_at from ${LEDGER} order by filename;`,
    { rows: true }
  )
  return new Map(rows.map(([filename, checksum, appliedAt]) => [filename, { checksum, appliedAt }]))
}

// Applying a file and recording it are two round trips, so a crash between them
// leaves a migration applied and unrecorded. The message below is what makes
// that recoverable rather than mysterious: it names the one statement that
// repairs the ledger.
async function apply(m) {
  await db.run(m.sql)
  try {
    await db.run(
      `insert into ${LEDGER} (filename, checksum) values ('${m.filename}', '${m.checksum}');`
    )
  } catch (err) {
    throw new Error(
      `${m.filename} applied, but the ledger insert failed: ${err.message}\n` +
      `  The database is correct and the record is missing. Repair it with:\n` +
      `    insert into ${LEDGER} (filename, checksum) values ('${m.filename}', '${m.checksum}');`
    )
  }
}

// -- commands ---------------------------------------------------------------

async function status() {
  const local = localMigrations()
  const applied = await appliedMigrations()

  console.log(`\n${db.describe}\n`)
  let pending = 0
  let problems = 0
  for (const m of local) {
    const row = applied.get(m.filename)
    if (!row) {
      pending++
      console.log(`  pending   ${m.filename}`)
    } else if (!recorded(row, m)) {
      problems++
      console.log(`  CHANGED   ${m.filename}   (applied ${row.appliedAt})`)
    } else {
      console.log(`  applied   ${m.filename}   ${row.appliedAt}`)
    }
  }
  for (const filename of applied.keys()) {
    if (!local.some((m) => m.filename === filename)) {
      problems++
      console.log(`  MISSING   ${filename}   (in the ledger, not in migrations/)`)
    }
  }
  console.log(`\n  ${local.length} file(s), ${pending} pending, ${problems} problem(s).\n`)
  return { pending, problems }
}

function refuseOnDrift(local, applied) {
  const changed = local.filter((m) => {
    const row = applied.get(m.filename)
    return row && !recorded(row, m)
  })
  if (!changed.length) return
  die(
    'these migrations have been edited since they were applied:\n' +
    changed.map((m) => `    ${m.filename}`).join('\n') +
    '\n\n  The file in git no longer describes the database it built, so a fresh\n' +
    '  environment would not come out the same as this one. Put the change in a\n' +
    '  new numbered file instead. If the edit really is cosmetic, re-checksum it\n' +
    '  deliberately:\n' +
    changed.map((m) =>
      `    update ${LEDGER} set checksum = '${m.checksum}' where filename = '${m.filename}';`
    ).join('\n')
  )
}

async function up() {
  const local = localMigrations()
  const applied = await appliedMigrations()
  refuseOnDrift(local, applied)

  const pending = local.filter((m) => !applied.has(m.filename))
  console.log(`\n${db.describe}`)
  if (!pending.length) {
    console.log('\n  Nothing to do -- every migration is applied.\n')
    return
  }
  console.log(`\n  ${pending.length} pending:\n`)
  for (const m of pending) console.log(`    ${m.filename}`)
  if (DRY_RUN) {
    console.log('\n  --dry-run: nothing was applied.\n')
    return
  }
  console.log()
  for (const m of pending) {
    process.stdout.write(`  applying ${m.filename} ... `)
    await apply(m)
    console.log('ok')
  }
  console.log('\n  Done.\n')
}

async function reset() {
  if (!has('--yes')) {
    const files = localMigrations()
    const range = `${files[0].filename} - ${files[files.length - 1].filename}`
    die(
      'reset destroys every row of application data in this project.\n\n' +
      `  Target: ${db.describe}\n\n` +
      `  It drops the public schema and rebuilds it from ${range}.\n` +
      '  Accounts survive (auth.users is untouched); progress, saved code, saved\n' +
      '  circuits and every notebook do not. There is no undo.\n\n' +
      '  Empty the storage bucket first:  node supabase/reset/empty-storage.mjs\n' +
      '  Then, if you mean it:            node supabase/migrate.mjs reset --yes'
    )
  }
  const local = localMigrations()
  console.log(`\n${db.describe}\n`)
  if (DRY_RUN) {
    console.log('  --dry-run: would drop public, clear the ledger, then apply:\n')
    for (const m of local) console.log(`    ${m.filename}`)
    console.log()
    return
  }
  process.stdout.write('  dropping and recreating public ... ')
  await db.run(readFileSync(RESET_SQL, 'utf-8'))
  console.log('ok')

  await db.run(LEDGER_DDL)
  process.stdout.write('  clearing the ledger ... ')
  await db.run(`delete from ${LEDGER};`)
  console.log('ok')

  for (const m of local) {
    process.stdout.write(`  applying ${m.filename} ... `)
    await apply(m)
    console.log('ok')
  }
  console.log('\n  Done. Sign in once and check that public.profiles has your row.\n')
}

// -- entry ------------------------------------------------------------------

const COMMANDS = { status, up, reset }

if (!COMMANDS[command]) {
  die(`unknown command "${command}". Expected one of: ${Object.keys(COMMANDS).join(', ')}.`)
}

try {
  const result = await COMMANDS[command]()
  // `status` is a check, so it has to be able to fail a CI step.
  if (command === 'status' && result && (result.pending || result.problems)) process.exit(1)
} catch (err) {
  die(err.message)
}
