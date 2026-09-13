// Consistency guard: the practice tests in src/lib/assessment/tests.js and the
// contest answer key in backend/content/assessments/*.json must agree.
//
// There are two copies on purpose. Practice grades in the browser, so its key
// ships with the build; a contest must not, so its key lives on the server
// (see backend/app/services/assessment_content.py). The failure this catches is
// a question edited in one place and not the other: the practice runner marks
// an answer right, the contest marks the same answer wrong, and the only
// symptom is a participant who lost a contest insisting they got it right.
//
// Compared per question: id, type, the mcq answer and option ids, the code
// question's expected output, the circuit question's width and target
// amplitudes. Prose (prompts, explanations) may drift without failing; answers
// may not. Run via `npm run check:assessments`; exits non-zero on any drift.

import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const testsModule = join(here, '..', 'src', 'lib', 'assessment', 'tests.js')
const contentDir = join(here, '..', '..', 'backend', 'content', 'assessments')

const { TESTS } = await import(pathToFileURL(testsModule).href)

const TOLERANCE = 1e-9
const problems = []

// A contest can only be graded server-side for mcq/code/circuit (see
// backend/app/services/assessment_content.py) — 'explain', 'order',
// 'numeric' and 'match' are practice-only by construction, so a question of
// one of these types is expected to have no server-side mirror at all.
const PRACTICE_ONLY_TYPES = new Set(['explain', 'order', 'numeric', 'match'])

const server = new Map(
  readdirSync(contentDir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const test = JSON.parse(readFileSync(join(contentDir, f), 'utf-8'))
      if (test.id !== f.replace(/\.json$/, '')) {
        problems.push(`${f}: internal id "${test.id}" does not match its file name`)
      }
      return [test.id, test]
    }),
)

const sameNumber = (a, b) => Math.abs(Number(a) - Number(b)) <= TOLERANCE

function sameTarget(a = {}, b = {}) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) {
    const [ar = 0, ai = 0] = a[key] || []
    const [br = 0, bi = 0] = b[key] || []
    if (!sameNumber(ar, br) || !sameNumber(ai, bi)) return false
  }
  return true
}

function compareQuestion(where, practice, contest) {
  if (practice.type !== contest.type) {
    problems.push(`${where}: type is "${practice.type}" in practice, "${contest.type}" on the server`)
    return
  }
  switch (practice.type) {
    case 'mcq': {
      if (practice.correctOptionId !== contest.correctOptionId) {
        problems.push(`${where}: correct option is "${practice.correctOptionId}" in practice, "${contest.correctOptionId}" on the server`)
      }
      const a = practice.options.map(o => o.id).join(',')
      const b = (contest.options || []).map(o => o.id).join(',')
      if (a !== b) problems.push(`${where}: option ids differ (${a} vs ${b})`)
      break
    }
    case 'code':
      if (String(practice.expectedOutput).trim() !== String(contest.expectedOutput).trim()) {
        problems.push(`${where}: expected output differs ("${practice.expectedOutput}" vs "${contest.expectedOutput}")`)
      }
      break
    case 'circuit':
      if (practice.numQubits !== contest.numQubits) {
        problems.push(`${where}: width differs (${practice.numQubits} vs ${contest.numQubits})`)
      }
      if (!sameTarget(practice.target, contest.target)) {
        problems.push(`${where}: target amplitudes differ`)
      }
      break
    default:
      problems.push(`${where}: type "${practice.type}" cannot be graded by the server`)
  }
}

for (const practice of TESTS) {
  const contest = server.get(practice.id)
  if (!contest) {
    problems.push(`${practice.id}: in tests.js but not in backend/content/assessments/`)
    continue
  }
  const byId = new Map((contest.questions || []).map(q => [q.id, q]))
  for (const question of practice.questions) {
    if (PRACTICE_ONLY_TYPES.has(question.type)) continue
    const other = byId.get(question.id)
    if (!other) {
      problems.push(`${practice.id}/${question.id}: in practice but not on the server`)
      continue
    }
    compareQuestion(`${practice.id}/${question.id}`, question, other)
    byId.delete(question.id)
  }
  for (const leftover of byId.keys()) {
    problems.push(`${practice.id}/${leftover}: on the server but not in practice`)
  }
  server.delete(practice.id)
}

// A server-only test is allowed: a contest may use a paper that is never
// offered for practice, which is exactly how an organiser keeps questions
// unseen. It is reported, not failed.
for (const id of server.keys()) {
  console.log(`note  ${id}: contest-only test (no practice copy). That is allowed.`)
}

if (problems.length) {
  console.error('✗ Assessment content out of sync:')
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log(`✓ Assessment content in sync: ${TESTS.length} test(s), practice and server keys agree.`)
