// The paid tier's free lists live on both sides: the server refuses
// (app/services/entitlements.py) and this module draws the padlocks. They are
// held equal here, by reading the Python, so a project made free on one side
// cannot stay locked on the other.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FREE_LESSONS, FREE_PROJECTS, lockOf, opensLab, opensLesson, opensProject } from './entitlements.js'
import { HARDWARE_LABS } from './hardwareLabs.js'
import { COURSES, LEGACY_COURSES } from './courses.js'

const here = dirname(fileURLToPath(import.meta.url))
const backend = (...p) => readFileSync(join(here, '..', '..', '..', 'backend', 'app', 'services', ...p), 'utf-8')
const py = backend('entitlements.py')
const projectIndex = backend('project_index.py')

function pyTuple(name, src = py) {
  const m = src.match(new RegExp(`${name} = \\(([\\s\\S]*?)\\n?\\)`))
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])
}

describe('free lists', () => {
  it('match the server', () => {
    expect(FREE_LESSONS).toEqual(pyTuple('FREE_LESSONS'))
    expect(HARDWARE_LABS.map((l) => l.key)).toEqual(pyTuple('LABS'))
  })

  it('are the first two projects of each stage and the first research studio', () => {
    const slugs = pyTuple('PROJECT_SLUGS', projectIndex)
    // _STAGE_SIZES is (stage, size, free) per row; walk it the way _stages() does.
    const block = py.match(/_STAGE_SIZES = \(([\s\S]*?)\n\)/)[1]
    const sizes = [...block.matchAll(/\("([a-z]+)", (\d+), (\d+)\)/g)].map((m) => ({ size: +m[2], free: +m[3] }))
    expect(sizes.reduce((a, s) => a + s.size, 0)).toBe(slugs.length)
    let start = 0
    const expected = sizes.flatMap(({ size, free }) => {
      const stage = slugs.slice(start, start + size)
      start += size
      return stage.slice(0, free)
    })
    expect(FREE_PROJECTS).toEqual(expected)
    expect(sizes.map((s) => s.free)).toEqual([2, 2, 2, 1])
  })

  it('open the curriculum at Course 1, and open all of Course 0', () => {
    const foundations = COURSES.find((c) => c.key === 'foundations')
    expect(FREE_LESSONS.slice(0, 2)).toEqual(foundations.lessons.slice(0, 2))
    expect(FREE_LESSONS.slice(2)).toEqual(COURSES.find((c) => c.prelude).lessons)
  })
})

describe('opens', () => {
  const free = { all_access: false, unlocks: { course: [], project: [], lab: [] } }

  it('says null while the plan is unknown, except for free things', () => {
    expect(opensLesson(null, 'qubits_states')).toBe(true)
    expect(opensLesson(null, 'qft')).toBeNull()
    expect(opensProject(null, FREE_PROJECTS[0])).toBe(true)
    expect(opensLab(null, 'superconducting')).toBeNull()
  })

  it('locks a free account out of paid pieces and opens bought ones', () => {
    expect(opensLesson(free, 'qft')).toBe(false)
    expect(opensLesson({ ...free, unlocks: { ...free.unlocks, course: ['fourier'] } }, 'qft')).toBe(true)
    expect(opensProject(free, 'hhl-linear-systems')).toBe(false)
    expect(opensLab({ ...free, unlocks: { ...free.unlocks, lab: ['trapped-ion'] } }, 'trapped-ion')).toBe(true)
  })

  it('honours a course bought before the AICTE reorganisation', () => {
    const bought = (key) => ({ ...free, unlocks: { ...free.unlocks, course: [key] } })
    expect(opensLesson(bought('search'), 'quantum_walks')).toBe(true)
    expect(opensLesson(bought('search'), 'shors_algorithm')).toBe(false)
    expect(opensLesson(bought('crypto'), 'post_quantum_cryptography')).toBe(true)
    expect(opensLesson(bought('crypto'), 'quantum_teleportation')).toBe(true)
  })

  it('opens everything with all_access', () => {
    const pro = { ...free, all_access: true }
    expect(opensLesson(pro, 'surface_code')).toBe(true)
    expect(opensProject(pro, 'hhl-linear-systems')).toBe(true)
    expect(opensLab(pro, 'neutral-atom')).toBe(true)
  })
})

describe('lockOf', () => {
  it('reads the 402 a gated route sends and nothing else', () => {
    const detail = { code: 'locked', kind: 'course', item: 'fourier' }
    expect(lockOf({ response: { status: 402, data: { detail } } })).toEqual(detail)
    expect(lockOf({ response: { status: 402, data: { detail: 'Your free uses are used up.' } } })).toBeNull()
    expect(lockOf({ response: { status: 403, data: { detail } } })).toBeNull()
  })
})

describe('legacy courses', () => {
  it('mirror the backend table exactly', () => {
    const block = py.match(/LEGACY_COURSES = \{([\s\S]*?)\n\}/)[1]
    const backend = Object.fromEntries([...block.matchAll(/"([a-z]+)": \(([^)]*)\)/g)].map((m) => [
      m[1], [...m[2].matchAll(/"([a-z_]+)"/g)].map((x) => x[1]),
    ]))
    expect(backend).toEqual(LEGACY_COURSES)
  })
})
