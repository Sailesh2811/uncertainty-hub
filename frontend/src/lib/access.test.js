/**
 * Content gating.
 *
 * Every lesson is free right now (`ALL_LESSONS_FREE`), so most of this suite
 * asserts that the course really is open: the failure that matters today is a
 * padlock drawn on a lesson anyone can read, which looks like a paywall the
 * reader cannot get past and costs the signup it was meant to earn.
 *
 * The per-track table underneath the flag is still there and is still checked
 * on the server (`backend/tests/test_lesson_access.py`), which is the side that
 * enforces gating. If the flag is turned off here it has to be turned off
 * there in the same change, or the UI opens a lesson the route then refuses.
 */

import { describe, expect, it } from 'vitest'
import { ALL_LESSONS_FREE, canAccessCompiler, canAccessLesson, getFreeCount, isLessonFree } from './access.js'
import { TRACKS } from './lessons.js'

const SIGNED_IN = { id: '11111111-1111-1111-1111-111111111111' }

/** Every lesson id in the roster, in track order. */
const allLessons = TRACKS.flatMap(track =>
  track.lessons.map(lesson => ({ track: track.key, id: lesson.id })),
)

describe('the free tier', () => {
  it('is currently off, so every lesson in the roster is free', () => {
    expect(ALL_LESSONS_FREE).toBe(true)
    for (const { id } of allLessons) {
      expect(isLessonFree(id), `${id} is gated`).toBe(true)
    }
  })

  it('counts a whole track as free, for every track', () => {
    for (const track of TRACKS) {
      expect(getFreeCount(track.key)).toBe(track.lessons.length)
    }
  })

  it('reports zero free lessons for a track that does not exist', () => {
    expect(getFreeCount('nonexistent')).toBe(0)
    expect(getFreeCount(undefined)).toBe(0)
  })

  it('treats an unknown lesson id as gated rather than free', () => {
    // A typo in a route must not hand out content, and must not hand out a
    // lesson that does not exist either.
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

  it('opens everything signed out too, while the tier is off', () => {
    for (const { id } of allLessons) {
      expect(canAccessLesson(id, null)).toBe(true)
    }
  })

  it('follows the free list rather than assuming an answer', () => {
    // The point of the indirection: when the tier comes back, this is the
    // line that starts refusing, without the callers changing.
    for (const { id } of allLessons) {
      expect(canAccessLesson(id, null)).toBe(isLessonFree(id))
    }
    expect(canAccessLesson('not_a_lesson', null)).toBe(false)
  })

  it('does not gate on the email, which may be absent for a real account', () => {
    // Phone and OAuth-only identities have a null email in Supabase, so a
    // truthiness check on it would lock a signed-in user out of everything.
    const noEmail = { id: SIGNED_IN.id, email: null }
    expect(canAccessLesson(allLessons.at(-1).id, noEmail)).toBe(true)
  })
})

describe('canAccessCompiler', () => {
  it('requires sign-in, which the open course did not change', () => {
    // The compiler runs code on our servers, so it needs an account whatever
    // the lessons cost.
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
