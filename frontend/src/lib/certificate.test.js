// The backend's REQUIRED_CHALLENGES is a copy of the assessment roster. This
// is the test that keeps the copy honest, the same way check:assessments does
// for contests: read the Python source, compare the ids.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CHALLENGE_KINDS } from './assessment/challenges.js'
import { COURSES } from './courses.js'

const here = dirname(fileURLToPath(import.meta.url))
const py = readFileSync(join(here, '..', '..', '..', 'backend', 'app', 'services', 'mastery.py'), 'utf-8')

describe('certificate requirements', () => {
  it('backend REQUIRED_CHALLENGES matches the assessment challenge roster', () => {
    const block = py.match(/REQUIRED_CHALLENGES = \(([\s\S]*?)\)/)[1]
    const backend = [...block.matchAll(/"([a-z0-9-]+)"/g)].map(m => m[1]).sort()
    const frontend = Object.values(CHALLENGE_KINDS).flat().map(c => c.id).sort()
    expect(backend).toEqual(frontend)
  })

  it('backend course certificates mirror the course roster, lessons in order', () => {
    const src = readFileSync(join(here, '..', '..', '..', 'backend', 'app', 'services', 'course_certificates.py'), 'utf-8')
    const block = src.match(/COURSES = \(([\s\S]*?)\n\)/)[1]
    const ids = (text) => [...text.matchAll(/"([a-z_]+)"/g)].map(x => x[1])
    const backend = [...block.matchAll(/\("([a-z]+)", "([^"]+)", "([^"]+)", \(([\s\S]*?)\), \(([\s\S]*?)\)\),/g)].map(m => ({
      key: m[1],
      code: m[2],
      title: m[3],
      lessons: ids(m[4]),
      planned: ids(m[5]),
    }))
    expect(backend).toEqual(COURSES.map(c => ({ key: c.key, code: c.code, title: c.title, lessons: c.lessons, planned: c.planned })))
  })

  it('gives every course its own three-letter serial code', () => {
    const src = readFileSync(join(here, '..', '..', '..', 'backend', 'app', 'services', 'course_certificates.py'), 'utf-8')
    const block = src.match(/SERIAL_CODES = \{([\s\S]*?)\}/)[1]
    const codes = Object.fromEntries([...block.matchAll(/"([a-z]+)": "([A-Z]{3})"/g)].map(m => [m[1], m[2]]))
    expect(Object.keys(codes).sort()).toEqual(COURSES.map(c => c.key).sort())
    expect(new Set(Object.values(codes)).size).toBe(COURSES.length)
  })

  it('draws every course on the Learn page', () => {
    const art = readFileSync(join(here, '..', 'components', 'CourseArt.jsx'), 'utf-8')
    const block = art.match(/const ART = \{([\s\S]*?)\}/)[1]
    const keys = [...block.matchAll(/^\s*([a-z]+):/gm)].map(m => m[1]).sort()
    expect(keys).toEqual(COURSES.map(c => c.key).sort())
  })
})
