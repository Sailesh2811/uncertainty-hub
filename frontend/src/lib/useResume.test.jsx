/**
 * @vitest-environment jsdom
 *
 * The home page's Start/Resume button reads useResume. The rule pinned here is
 * the paywall one: "Resume" never points at a lesson the plan does not open,
 * an unknown plan locks nothing, and a reader who has finished everything
 * open is shown the next lesson as an unlock rather than "done".
 */
import { renderHook, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach, vi } from 'vitest'

const state = vi.hoisted(() => ({ completed: new Set(), ent: null, last: null }))

vi.mock('./useCompleted.js', () => ({ useCompleted: () => state.completed }))
vi.mock('./lastRead.js', () => ({ getLastRead: () => state.last }))
vi.mock('./entitlements.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useEntitlements: () => ({ ent: state.ent, error: null }),
}))

const { useResume } = await import('./useResume.js')
const { TRACKS, PRELUDE_LESSONS } = await import('./lessons.js')

// The reading order: the toolkit (Course 0) is free and never a next lesson.
const ORDER = TRACKS.flatMap((t) => t.lessons.map((l) => l.id)).filter((id) => !PRELUDE_LESSONS.has(id))
const USER = { id: 'u1' }
const FREE_PLAN = { all_access: false, unlocks: { course: [], project: [], lab: [] } }

afterEach(() => {
  cleanup()
  state.completed = new Set()
  state.ent = null
  state.last = null
})

describe('useResume and the paywall', () => {
  it('starts a fresh account on the first lesson', () => {
    const { result } = renderHook(() => useResume(USER))
    expect(result.current.kind).toBe('start')
    expect(result.current.lesson.id).toBe(ORDER[0])
  })

  it('locks nothing while the plan is unknown', () => {
    state.completed = new Set(ORDER.slice(0, 2))
    const { result } = renderHook(() => useResume(USER))
    expect(result.current.kind).toBe('resume')
    expect(result.current.lesson.id).toBe(ORDER[2])
  })

  it('names the next lesson as an unlock once the free lessons are done', () => {
    state.completed = new Set(ORDER.slice(0, 2))
    state.ent = FREE_PLAN
    const { result } = renderHook(() => useResume(USER))
    expect(result.current.kind).toBe('locked')
    expect(result.current.lesson.id).toBe(ORDER[2])
    expect(result.current.course?.title).toBeTruthy()
  })

  it('resumes past the free lessons on a plan that opens everything', () => {
    state.completed = new Set(ORDER.slice(0, 2))
    state.ent = { ...FREE_PLAN, all_access: true }
    const { result } = renderHook(() => useResume(USER))
    expect(result.current.kind).toBe('resume')
    expect(result.current.lesson.id).toBe(ORDER[2])
  })

  it('does not offer a last-read page in a lesson the plan no longer opens', () => {
    state.completed = new Set([ORDER[0]])
    state.ent = FREE_PLAN
    state.last = { lessonId: ORDER[5], pageIndex: 2 }
    const { result } = renderHook(() => useResume(USER))
    expect(result.current.kind).toBe('resume')
    expect(result.current.lesson.id).toBe(ORDER[1])
  })
})
