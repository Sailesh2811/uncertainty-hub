// The backend's REQUIRED_CHALLENGES is a copy of the assessment roster. This
// is the test that keeps the copy honest, the same way check:assessments does
// for contests: read the Python source, compare the ids.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CHALLENGE_KINDS } from './assessment/challenges.js'

const here = dirname(fileURLToPath(import.meta.url))
const py = readFileSync(join(here, '..', '..', '..', 'backend', 'app', 'services', 'mastery.py'), 'utf-8')

describe('certificate requirements', () => {
  it('backend REQUIRED_CHALLENGES matches the assessment challenge roster', () => {
    const block = py.match(/REQUIRED_CHALLENGES = \(([\s\S]*?)\)/)[1]
    const backend = [...block.matchAll(/"([a-z0-9-]+)"/g)].map(m => m[1]).sort()
    const frontend = Object.values(CHALLENGE_KINDS).flat().map(c => c.id).sort()
    expect(backend).toEqual(frontend)
  })
})
