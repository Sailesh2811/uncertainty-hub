/**
 * Where the reader is in the curriculum.
 *
 * Every lesson is free right now, so the signed-out and signed-in cases have
 * collapsed onto each other in production. The paywall logic in curriculum.js
 * has not gone anywhere though, and it is the part that is easy to break while
 * nothing exercises it, so this suite mocks the free list instead of reading
 * the real one: `openCourse()` reproduces today's setting, `withPaywall()`
 * reproduces a free tier. Both keep passing whichever way `ALL_LESSONS_FREE`
 * is set, which is the point.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TRACKS, PRELUDE_LESSONS } from './lessons.js'

const state = vi.hoisted(() => ({ free: new Set() }))

vi.mock('./access.js', () => ({
  isLessonFree: (id) => state.free.has(id),
}))

const { curriculumProgress, reachableLessons } = await import('./curriculum.js')

const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))

/** Today: nothing is gated. */
const openCourse = () => {
  state.free = new Set(ALL)
}

/** A free tier of the first `n` lessons of each track. */
const withPaywall = (n = 2) => {
  state.free = new Set(TRACKS.flatMap((t) => t.lessons.slice(0, n).map((l) => l.id)))
  return [...state.free]
}

beforeEach(openCourse)

describe('reachableLessons', () => {
  it('is the whole roster, in curriculum order, when signed in', () => {
    expect(reachableLessons({ signedIn: true }).map((l) => l.id)).toEqual(ALL)
  })

  it('is also the whole roster signed out, now that every lesson is free', () => {
    expect(reachableLessons({ signedIn: false }).map((l) => l.id)).toEqual(ALL)
  })

  it('narrows to the free head of each track when a tier is set', () => {
    const free = withPaywall()
    expect(reachableLessons({ signedIn: false }).map((l) => l.id)).toEqual(free)
  })

  it('tags every lesson with the track it belongs to', () => {
    for (const lesson of reachableLessons({ signedIn: true })) {
      expect(lesson.track.lessons).toContainEqual(
        expect.objectContaining({ id: lesson.id })
      )
    }
  })
})

describe('curriculumProgress', () => {
  it('starts on the first lesson of the first track', () => {
    const p = curriculumProgress(new Set(), { signedIn: true })
    expect(p.done).toBe(0)
    expect(p.next.id).toBe(ALL[0])
    expect(p.total).toBe(ALL.length)
    expect(p.lockedAhead).toBe(0)
  })

  it('resumes on the first unread lesson, not the one after the last read', () => {
    // Skipping ahead is allowed, so "read 1 and 3" resumes on 2 rather than 4.
    const p = curriculumProgress(new Set([ALL[0], ALL[2]]), { signedIn: true })
    expect(p.done).toBe(2)
    expect(p.next.id).toBe(ALL[1])
  })

  it('crosses into the next track once one is finished', () => {
    const first = TRACKS[0].lessons.map((l) => l.id).filter((id) => !PRELUDE_LESSONS.has(id))
    const p = curriculumProgress(new Set(first), { signedIn: true })
    expect(p.next.id).toBe(TRACKS[1].lessons[0].id)
    expect(p.next.track.key).toBe(TRACKS[1].key)
  })

  it('never makes a toolkit lesson the next one', () => {
    // Course 0 is filed under beginner, after Entanglement. A reader who has
    // read the five foundations lessons goes on to the next track.
    const foundations = TRACKS[0].lessons.map((l) => l.id).filter((id) => !PRELUDE_LESSONS.has(id))
    const p = curriculumProgress(new Set(foundations), { signedIn: true })
    expect(PRELUDE_LESSONS.has(p.next.id)).toBe(false)
    expect(p.next.track.key).toBe(TRACKS[1].key)
    // and only the toolkit left unread counts as finished
    const rest = ALL.filter((id) => !PRELUDE_LESSONS.has(id))
    expect(curriculumProgress(new Set(rest), { signedIn: true }).next).toBe(null)
  })

  it('has no next lesson once everything is read', () => {
    const p = curriculumProgress(new Set(ALL), { signedIn: true })
    expect(p.next).toBe(null)
    expect(p.done).toBe(p.total)
    expect(p.lockedAhead).toBe(0)
  })

  it('leaves nothing locked ahead of a signed-out reader', () => {
    const p = curriculumProgress(new Set(), { signedIn: false })
    expect(p.reachable).toBe(ALL.length)
    expect(p.total).toBe(ALL.length)
    expect(p.lockedAhead).toBe(0)
    expect(p.next.id).toBe(ALL[0])
  })

  it('counts only what a signed-out reader can open when a tier is set', () => {
    const free = withPaywall()
    const p = curriculumProgress(new Set(), { signedIn: false })
    expect(p.reachable).toBe(free.length)
    expect(p.total).toBe(ALL.length)
    expect(p.lockedAhead).toBe(ALL.length - free.length)
  })

  it('stops at the paywall rather than naming a locked lesson', () => {
    // A signed-out reader who has read the whole free tier is finished with
    // what they can reach; the honest next step is signing in, not the lesson
    // behind the padlock.
    const free = withPaywall()
    const p = curriculumProgress(new Set(free), { signedIn: false })
    expect(p.next).toBe(null)
    expect(p.done).toBe(free.length)
    expect(p.lockedAhead).toBeGreaterThan(0)
  })

  it('ignores completions for lessons the reader cannot reach', () => {
    const free = withPaywall()
    const locked = ALL.find((id) => !free.includes(id))
    const p = curriculumProgress(new Set([locked]), { signedIn: false })
    expect(p.done).toBe(0)
    expect(p.next.id).toBe(free[0])
  })
})
