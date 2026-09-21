// Consistency guard: every database object the code talks to must be declared
// in supabase/migrations, and every project slug must be known to both sides.
//
// WHY THIS EXISTS
// Four tables — profiles, lesson_progress, quiz_scores, saved_code — were
// created by hand in the Supabase dashboard and never written down anywhere in
// this repo. A trigger the backend depended on (trg_saved_code_updated_at) was
// referenced in a route comment and defined nowhere. Nothing failed, because
// the live project happened to have them; the repo simply could not rebuild
// itself, and no review could see what the schema actually was.
//
// That failure is silent by nature, so it needs a check rather than care. This
// one reads the table names out of the code, reads the CREATEs out of the
// migrations, and fails if the code names something the migrations do not
// create.
//
// It is a name check, not a column check. Verifying columns means parsing SQL
// and every SELECT list, and the thing that actually went wrong here was a
// whole table going unrecorded. supabase/tests/run.sh covers behaviour.
//
// Run via `npm run check:schema`; exits non-zero on any drift.

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..', '..')
const migrationsDir = join(repo, 'supabase', 'migrations')

let problems = 0
const fail = (msg) => { console.error(`✗ ${msg}`); problems++ }

// ── what the migrations declare ────────────────────────────────────────────

const migrationSql = readdirSync(migrationsDir)
  .filter(f => f.endsWith('.sql'))
  .sort()
  .map(f => readFileSync(join(migrationsDir, f), 'utf-8'))
  .join('\n')

const declared = new Set()
for (const m of migrationSql.matchAll(
  /create\s+(?:or\s+replace\s+)?(?:table|view|materialized\s+view)\s+(?:if\s+not\s+exists\s+)?public\.(\w+)/gi
)) declared.add(m[1])

if (declared.size === 0) {
  fail('no tables or views found in supabase/migrations — is the directory empty?')
}

// ── what the code talks to ─────────────────────────────────────────────────

function walk(dir, test, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '__pycache__' || entry === 'venv') continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, test, out)
    else if (test(entry)) out.push(full)
  }
  return out
}

const referenced = new Map() // table -> Set(files)
const note = (table, file) => {
  if (!referenced.has(table)) referenced.set(table, new Set())
  referenced.get(table).add(relative(repo, file))
}

// Backend: `.table("name")` off a PostgREST client.
for (const file of walk(join(repo, 'backend', 'app'), f => f.endsWith('.py'))) {
  const src = readFileSync(file, 'utf-8')
  for (const m of src.matchAll(/\.table\(\s*["'](\w+)["']/g)) note(m[1], file)
}

// Frontend: `(await getSupabase()).from('name')`, plus the `const X = 'name'`
// indirection the notebook modules use (REMOTE_TABLE, TABLE) before passing it
// to .from(). Matched case-insensitively because the client is reached through
// getSupabase() now, and a case-sensitive 'supabase' skipped every caller of it.
for (const file of walk(join(repo, 'frontend', 'src'), f => /\.jsx?$/.test(f))) {
  const src = readFileSync(file, 'utf-8')
  if (!/supabase/i.test(src)) continue

  for (const m of src.matchAll(/\.from\(\s*['"](\w+)['"]\s*\)/g)) note(m[1], file)

  // A .from(SOME_CONST) whose constant is declared in the same module.
  const constants = new Map()
  for (const m of src.matchAll(/^\s*(?:export\s+)?const\s+(\w*TABLE\w*)\s*=\s*['"](\w+)['"]/gm)) {
    constants.set(m[1], m[2])
  }
  for (const m of src.matchAll(/\.from\(\s*(\w+)\s*\)/g)) {
    const resolved = constants.get(m[1])
    if (resolved) note(resolved, file)
  }
}

// ── the comparison ─────────────────────────────────────────────────────────

for (const [table, files] of [...referenced].sort()) {
  if (!declared.has(table)) {
    fail(`code reads/writes public.${table}, but no migration creates it `
       + `— used in ${[...files].join(', ')}`)
  }
}

// The reverse is a warning, not a failure: a table can legitimately be declared
// ahead of the code that will use it, which is exactly what this rebuild did
// for bookmarks and user_achievements.
const unused = [...declared].filter(t => !referenced.has(t)).sort()
if (unused.length) {
  console.log(`  note: declared but not referenced by any code yet — ${unused.join(', ')}`)
}

// ── project roster: frontend page vs backend index ─────────────────────────
// project_progress is keyed by a slug that arrives in a URL, and the backend
// refuses one it does not recognise. Its roster is a hand-written list (there
// is no server-side project content to scan), so it has to be checked against
// the page that defines the projects.

function slugsFrom(path, pattern) {
  const src = readFileSync(path, 'utf-8')
  return [...src.matchAll(pattern)].map(m => m[1])
}

const frontendSlugs = slugsFrom(
  join(repo, 'frontend', 'src', 'pages', 'Projects.jsx'),
  /slug:\s*'([a-z0-9-]+)'/g,
)
const backendSlugs = slugsFrom(
  join(repo, 'backend', 'app', 'services', 'project_index.py'),
  /^\s*"([a-z0-9-]+)",\s*$/gm,
)

const fSet = new Set(frontendSlugs)
const bSet = new Set(backendSlugs)

for (const slug of frontendSlugs) {
  if (!bSet.has(slug)) {
    fail(`Projects.jsx lists "${slug}" but backend project_index.py does not `
       + `— saving progress on it would 404`)
  }
}
for (const slug of backendSlugs) {
  if (!fSet.has(slug)) {
    fail(`project_index.py lists "${slug}" but Projects.jsx does not — dead roster entry`)
  }
}

// ── verdict ────────────────────────────────────────────────────────────────

if (problems > 0) {
  console.error(`\nSchema check failed: ${problems} problem(s).`)
  process.exit(1)
}

console.log(`✓ Schema in sync: ${referenced.size} table(s) referenced by code, `
          + `all declared in supabase/migrations.`)
console.log(`✓ Project roster in sync: ${frontendSlugs.length} projects match on both sides.`)
