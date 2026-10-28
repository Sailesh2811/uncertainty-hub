import { describe, expect, it } from 'vitest'
import { LESSON_TITLES } from './lessons.js'
import { COURSES } from './courses.js'
import { TESTS } from './assessment/tests.js'
import { TEST_INDEX } from './assessment/testIndex.js'
import { CHALLENGE_KINDS } from './assessment/challenges.js'
import { HARDWARE_LABS } from './hardwareLabs.js'
import {
  CHALLENGE_PLACEMENT,
  CHECKPOINTS,
  KIND_ORDER,
  LAB_PLACEMENT,
  PATH_LENGTH,
  PATH_NODES,
  REQUIRED_LENGTH,
  TEST_PLACEMENT,
  checkpointProgress,
  pathState,
} from './qpath.js'

const COURSE_KEYS = new Set(COURSES.map((c) => c.key))
const nodesOfKind = (kind) => PATH_NODES.filter((n) => n.kind === kind)
const ALL_CHALLENGES = [
  ...CHALLENGE_KINDS.circuit,
  ...CHALLENGE_KINDS.code,
  ...CHALLENGE_KINDS.hardware,
]

// Q-Path lists every test by name and never asks one a question, so it reads
// assessment/testIndex.js rather than dragging 78 kB of answers on to the
// main screen. The saving is only honest while the two agree, and the way
// they stop agreeing is a quiet one: a renamed test still renders, under its
// old name, on the page most readers open first.
describe('the light test index mirrors the corpus', () => {
  it('names the same tests in the same order', () => {
    expect(TEST_INDEX.map((t) => t.id)).toEqual(TESTS.map((t) => t.id))
  })

  it('copies every field it claims to carry', () => {
    for (const entry of TEST_INDEX) {
      const full = TESTS.find((t) => t.id === entry.id)
      expect(entry.title, entry.id).toBe(full.title)
      expect(entry.level, entry.id).toBe(full.level)
      expect(entry.summary, entry.id).toBe(full.summary)
      expect(entry.questionCount, entry.id).toBe(full.questions.length)
    }
  })
})

describe('the chain is the rosters, in order', () => {
  it('runs one checkpoint per course, in course order', () => {
    expect(CHECKPOINTS.map((c) => c.key)).toEqual(COURSES.map((c) => c.key))
  })

  it('carries every lesson exactly once', () => {
    const lessons = nodesOfKind('lesson').map((n) => n.key)
    expect(lessons.length).toBe(Object.keys(LESSON_TITLES).length)
    expect([...lessons].sort()).toEqual(Object.keys(LESSON_TITLES).sort())
  })

  it('keeps each checkpoint lesson run in its course order', () => {
    for (const course of COURSES) {
      const checkpoint = CHECKPOINTS.find((c) => c.key === course.key)
      const lessons = checkpoint.nodes.filter((n) => n.kind === 'lesson').map((n) => n.key)
      expect(lessons).toEqual(course.lessons)
    }
  })

  it('names every node once, and numbers them straight down the chain', () => {
    expect(new Set(PATH_NODES.map((n) => n.id)).size).toBe(PATH_LENGTH)
    expect(PATH_NODES.map((n) => n.index)).toEqual(PATH_NODES.map((_, i) => i))
  })

  it('orders the kinds inside a checkpoint by the learning progression', () => {
    // Read, explore, practise, build. A node of an earlier kind may never
    // follow one of a later kind.
    for (const checkpoint of CHECKPOINTS) {
      const ranks = checkpoint.nodes.map((n) => KIND_ORDER.indexOf(n.kind))
      expect(ranks, checkpoint.key).toEqual([...ranks].sort((a, b) => a - b))
      expect(ranks.every((r) => r >= 0), checkpoint.key).toBe(true)
    }
  })

  it('gives every node a link, a name and a line of its own', () => {
    for (const node of PATH_NODES) {
      expect(node.href, node.id).toMatch(/^\//)
      expect(node.label.length, node.id).toBeGreaterThan(0)
      expect(node.meta.length, node.id).toBeGreaterThan(0)
    }
  })
})

// The three placement tables are the only hand-written data in qpath.js, so
// they are the only thing that can fall out of step with a roster. A test or
// a challenge added without a checkpoint would otherwise just vanish from the
// path, which is exactly the failure nobody notices.
describe('placement covers the assessment rosters', () => {
  // Every placement table is course key -> ordered ids. Two things can go
  // wrong and both are silent on the page: an id that no roster has (a node
  // pointing at nothing, dropped by nodesFor) and a roster entry nobody
  // placed (an assessment that never appears on the path at all).
  const placed = (table) => Object.values(table).flat()

  it('names a real course in every placement table', () => {
    for (const table of [TEST_PLACEMENT, CHALLENGE_PLACEMENT, LAB_PLACEMENT]) {
      for (const key of Object.keys(table)) expect(COURSE_KEYS, key).toContain(key)
    }
  })

  it('places every practice test, and places none that does not exist', () => {
    expect(placed(TEST_PLACEMENT).sort()).toEqual(TESTS.map((t) => t.id).sort())
    expect(nodesOfKind('test')).toHaveLength(TESTS.length)
  })

  it('places every challenge, and places none that does not exist', () => {
    const keys = ALL_CHALLENGES.map((c) => `${c.kind}:${c.id}`)
    expect(placed(CHALLENGE_PLACEMENT).sort()).toEqual([...keys].sort())
    expect(nodesOfKind('challenge')).toHaveLength(ALL_CHALLENGES.length)
  })

  it('places every 3D lab', () => {
    expect(placed(LAB_PLACEMENT).sort()).toEqual(HARDWARE_LABS.map((l) => l.key).sort())
    expect(nodesOfKind('lab')).toHaveLength(HARDWARE_LABS.length)
  })

  it('keeps each checkpoint tests in the order the placement lists them', () => {
    for (const [key, ids] of Object.entries(TEST_PLACEMENT)) {
      const checkpoint = CHECKPOINTS.find((c) => c.key === key)
      expect(checkpoint.nodes.filter((n) => n.kind === 'test').map((n) => n.key), key).toEqual(ids)
    }
  })

  it('ends every checkpoint that names a capstone on that capstone', () => {
    for (const course of COURSES.filter((c) => c.capstone)) {
      const checkpoint = CHECKPOINTS.find((c) => c.key === course.key)
      const last = checkpoint.nodes[checkpoint.nodes.length - 1]
      expect(last.kind, course.key).toBe('project')
      expect(last.key, course.key).toBe(course.capstone)
    }
  })

  it('counts a lab as optional and everything else as required', () => {
    expect(nodesOfKind('lab').every((n) => n.optional)).toBe(true)
    expect(PATH_NODES.filter((n) => n.optional)).toHaveLength(HARDWARE_LABS.length)
    expect(REQUIRED_LENGTH).toBe(PATH_LENGTH - HARDWARE_LABS.length)
  })
})

const NOTHING = { completed: new Set(), tests: {}, challenges: {}, projects: {} }

describe('pathState', () => {
  it('bills the first node on a fresh account', () => {
    const { current, state, doneCount } = pathState(NOTHING)
    expect(doneCount).toBe(0)
    expect(current.id).toBe(PATH_NODES[0].id)
    expect(state[PATH_NODES[0].id]).toBe('current')
    expect(state[PATH_NODES[1].id]).toBe('ahead')
  })

  it('moves the billing on as nodes are finished', () => {
    const first = PATH_NODES[0]
    const { current, state } = pathState({ ...NOTHING, completed: new Set([first.key]) })
    expect(state[first.id]).toBe('done')
    expect(current.id).toBe(PATH_NODES[1].id)
  })

  it('never bills an optional lab, and never lets one block the chain', () => {
    const lab = PATH_NODES.find((n) => n.optional)
    const before = PATH_NODES.slice(0, lab.index).filter((n) => !n.optional)
    const records = {
      ...NOTHING,
      completed: new Set(before.filter((n) => n.kind === 'lesson').map((n) => n.key)),
      tests: Object.fromEntries(before.filter((n) => n.kind === 'test').map((n) => [n.key, { passed: true }])),
      challenges: Object.fromEntries(before.filter((n) => n.kind === 'challenge').map((n) => [n.key, { passed: true }])),
      projects: Object.fromEntries(before.filter((n) => n.kind === 'project').map((n) => [n.key, { status: 'completed' }])),
    }
    const { current, state } = pathState(records)
    expect(current.id).not.toBe(lab.id)
    expect(current.index).toBeGreaterThan(lab.index)
    // Reached, so it is not dimmed, and it is still not something to tick off.
    expect(state[lab.id]).toBe('open')
  })

  it('reads a pass, not an attempt, as finished', () => {
    const test = PATH_NODES.find((n) => n.kind === 'test')
    const tried = pathState({ ...NOTHING, tests: { [test.key]: { best: 2, passed: false } } })
    expect(tried.done.has(test.id)).toBe(false)
    const passed = pathState({ ...NOTHING, tests: { [test.key]: { best: 9, passed: true } } })
    expect(passed.done.has(test.id)).toBe(true)
  })

  it('reports no current node once the path is finished', () => {
    const everything = {
      completed: new Set(nodesOfKind('lesson').map((n) => n.key)),
      tests: Object.fromEntries(nodesOfKind('test').map((n) => [n.key, { passed: true }])),
      challenges: Object.fromEntries(nodesOfKind('challenge').map((n) => [n.key, { passed: true }])),
      projects: Object.fromEntries(nodesOfKind('project').map((n) => [n.key, { status: 'completed' }])),
    }
    const { current, doneCount, required } = pathState(everything)
    expect(current).toBeNull()
    expect(doneCount).toBe(required)
  })

  it('lets the paywall overrule every other state', () => {
    const locked = PATH_NODES[0]
    const { state } = pathState(NOTHING, (node) => (node.id === locked.id ? false : null))
    expect(state[locked.id]).toBe('locked')
    // A plan that has not answered yet locks nothing.
    expect(pathState(NOTHING, () => null).state[locked.id]).toBe('current')
  })
})

describe('checkpointProgress', () => {
  it('counts only what can be finished, and knows when a course is clear', () => {
    const checkpoint = CHECKPOINTS.find((c) => c.nodes.some((n) => n.optional))
    const required = checkpoint.nodes.filter((n) => !n.optional)
    expect(checkpointProgress(checkpoint, new Set()).total).toBe(required.length)
    expect(checkpointProgress(checkpoint, new Set()).complete).toBe(false)
    const all = new Set(required.map((n) => n.id))
    expect(checkpointProgress(checkpoint, all).complete).toBe(true)
    expect(checkpointProgress(checkpoint, all).fraction).toBe(1)
  })
})
