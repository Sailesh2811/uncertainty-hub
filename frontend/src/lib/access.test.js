/**
 * Content gating.
 *
 * The two ways this can be wrong are asymmetric. Gating a lesson that should
 * be free costs a signup that never happens; ungating one that should be paid
 * gives the whole course away. Neither shows up in the UI as an error, so the
 * table below is checked against the real roster rather than a fixture.
 */

import { describe, expect, it } from 'vitest'
import { canAccessCompiler, canAccessLesson, getFreeCount, isLessonFree } from './access.js'
import { TRACKS } from './lessons.js'

const SIGNED_IN = { id: '11111111-1111-1111-1111-111111111111' }

/** Every lesson id in the roster, in track order. */
const allLessons = TRACKS.flatMap(track =>
  track.lessons.map(lesson => ({ track: track.key, id: lesson.id })),
)

describe('the free tier', () => {
  it('opens exactly the first N lessons of each track', () => {
    for (const track of TRACKS) {
      const free = getFreeCount(track.key)
      const flags = track.lessons.map(lesson => isLessonFree(lesson.id))

      expect(flags.slice(0, free).every(Boolean)).toBe(true)
      expect(flags.slice(free).some(Boolean)).toBe(false)
    }
  })

  it('leaves the majority of the course gated', () => {
    // A blunt guard against a future edit that sets every count to the track
    // length and silently unlocks everything.
    const freeCount = allLessons.filter(({ id }) => isLessonFree(id)).length
    expect(freeCount).toBeGreaterThan(0)
    expect(freeCount).toBeLessThan(allLessons.length / 2)
  })

  it('reports zero free lessons for a track that does not exist', () => {
    expect(getFreeCount('nonexistent')).toBe(0)
    expect(getFreeCount(undefined)).toBe(0)
  })

  it('treats an unknown lesson id as gated rather than free', () => {
    // A typo in a route must not hand out content.
    expect(isLessonFree('not_a_lesson')).toBe(false)
    expect(isLessonFree(undefined)).toBe(false)
  })
})

describe('canAccessLesson', () => {
  it('opens everything once signed in', () => {
    for (const { id } of allLessons) {
      expect(canAccessLesson(id, SIGNED_IN)).toBe(true)
    }
  })

  it('falls back to the free list when signed out', () => {
    for (const { id } of allLessons) {
      expect(canAccessLesson(id, null)).toBe(isLessonFree(id))
    }
  })

  it('does not gate on the email, which may be absent for a real account', () => {
    // Phone and OAuth-only identities have a null email in Supabase, so a
    // truthiness check on it would lock a signed-in user out of everything.
    const noEmail = { id: SIGNED_IN.id, email: null }
    const gated = allLessons.find(({ id }) => !isLessonFree(id))

    expect(canAccessLesson(gated.id, noEmail)).toBe(true)
  })
})

describe('canAccessCompiler', () => {
  it('requires sign-in', () => {
    expect(canAccessCompiler(SIGNED_IN)).toBe(true)
    expect(canAccessCompiler(null)).toBe(false)
    expect(canAccessCompiler(undefined)).toBe(false)
  })

  it('returns a boolean, not the user object', () => {
    // Callers render this directly in JSX in places; a leaked object would
    // print as [object Object].
    expect(typeof canAccessCompiler(SIGNED_IN)).toBe('boolean')
  })
})
