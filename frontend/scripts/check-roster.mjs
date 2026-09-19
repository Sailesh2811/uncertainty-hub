// Consistency guard: the lesson roster in src/lib/lessons.js (which carries
// frontend-only metadata — icons, track colors, curated labels, and the
// pedagogical ordering) must stay in sync with the lesson content files in
// backend/content/<level>/*.json (the source of truth for which lessons exist).
//
// Without this check, adding a content JSON without registering it in the roster
// leaves the lesson unreachable, and removing a JSON leaves a dead nav link.
// Run via `npm run check:roster`; exits non-zero on any drift.

import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const rosterPath = join(here, '..', 'src', 'lib', 'lessons.js')
const contentBase = join(here, '..', '..', 'backend', 'content')

// Each roster array maps to one content folder. Note the "advance" folder name.
const TRACKS = [
  { array: 'BEGINNER_LESSONS', folder: 'beginner' },
  { array: 'INTERMEDIATE_LESSONS', folder: 'intermediate' },
  { array: 'HARDWARE_LESSONS', folder: 'hardware' },
  { array: 'ADVANCED_LESSONS', folder: 'advance' },
  { array: 'RESEARCH_LESSONS', folder: 'research' },
]

const rosterSource = readFileSync(rosterPath, 'utf-8')

function rosterIds(arrayName) {
  const start = rosterSource.indexOf(`export const ${arrayName}`)
  if (start === -1) throw new Error(`Could not find ${arrayName} in lessons.js`)
  const block = rosterSource.slice(start, rosterSource.indexOf(']', start))
  return [...block.matchAll(/id:\s*'([^']+)'/g)].map(m => m[1])
}

function contentIds(folder) {
  return readdirSync(join(contentBase, folder))
    .filter(f => f.endsWith('.json'))
    .map(f => f.replace(/\.json$/, ''))
}

// The file name is the canonical lesson id (routes and progress keys use it).
// A JSON whose internal "id" field disagrees is a latent 404 trap — the backend
// currently papers over it by ignoring the field, but the drift should not grow.
function internalIdMismatches(folder) {
  const out = []
  for (const file of readdirSync(join(contentBase, folder)).filter(f => f.endsWith('.json'))) {
    const slug = file.replace(/\.json$/, '')
    try {
      const data = JSON.parse(readFileSync(join(contentBase, folder, file), 'utf-8'))
      if (typeof data.id === 'string' && data.id !== slug) {
        out.push({ file: `${folder}/${file}`, internal: data.id, slug })
      }
    } catch {
      // Malformed JSON is surfaced elsewhere; skip here.
    }
  }
  return out
}

let problems = 0
for (const { array, folder } of TRACKS) {
  const roster = new Set(rosterIds(array))
  const content = new Set(contentIds(folder))

  const missingFromRoster = [...content].filter(id => !roster.has(id))
  const missingFromContent = [...roster].filter(id => !content.has(id))

  for (const id of missingFromRoster) {
    console.error(`✗ [${folder}] content/${folder}/${id}.json exists but is NOT in ${array} (lesson unreachable)`)
    problems++
  }
  for (const id of missingFromContent) {
    console.error(`✗ [${folder}] ${array} lists "${id}" but content/${folder}/${id}.json is missing (dead link)`)
    problems++
  }

  for (const { file, internal, slug } of internalIdMismatches(folder)) {
    console.error(`✗ [${folder}] ${file} has internal id "${internal}" but must equal its file name "${slug}" (latent 404)`)
    problems++
  }
}

if (problems > 0) {
  console.error(`\nRoster check failed: ${problems} mismatch(es) between lessons.js and backend/content.`)
  process.exit(1)
}

console.log('✓ Roster in sync: lessons.js matches backend/content for all tracks.')
