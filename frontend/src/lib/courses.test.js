import { describe, it, expect } from 'vitest'
import { TRACKS, LESSON_TITLES, PRELUDE_LESSONS } from './lessons.js'
import { COURSES, COURSE_OF, courseFor, courseLessons, courseSpan, courseProgress } from './courses.js'
import { hasProjectWorkspace } from './projectWorkspaces.js'

const ALL_COURSE_LESSONS = COURSES.flatMap((c) => c.lessons)

describe('course table', () => {
  it('covers every lesson in the roster exactly once', () => {
    expect([...ALL_COURSE_LESSONS].sort()).toEqual(Object.keys(LESSON_TITLES).sort())
    expect(new Set(ALL_COURSE_LESSONS).size).toBe(ALL_COURSE_LESSONS.length)
  })

  it('names no lesson that does not exist', () => {
    for (const id of ALL_COURSE_LESSONS) {
      expect(LESSON_TITLES[id], `${id} is not in the roster`).toBeDefined()
    }
  })

  it('numbers the courses in reading order, from Course 0', () => {
    COURSES.forEach((course, i) => expect(course.number).toBe(i))
    expect(COURSES[0].prelude).toBe(true)
    expect(COURSES.filter((c) => c.prelude)).toHaveLength(1)
    // The prelude's lessons are exactly the ones the reading path skips.
    expect([...PRELUDE_LESSONS].sort()).toEqual([...COURSES[0].lessons].sort())
    expect(new Set(COURSES.map((c) => c.key)).size).toBe(COURSES.length)
  })

  it('keeps every course to a size a reader can finish', () => {
    for (const course of COURSES) {
      expect(course.lessons.length).toBeGreaterThanOrEqual(3)
      expect(course.lessons.length).toBeLessThanOrEqual(6)
    }
  })

  // A capstone has to be launchable, not just a roadmap card: a course that
  // ends by sending the reader to a read-only slug ends in a dead link.
  it('caps each course with a project that has a workspace', () => {
    for (const course of COURSES) {
      expect(hasProjectWorkspace(course.capstone), `${course.key} capstone ${course.capstone}`).toBe(true)
    }
    expect(new Set(COURSES.map((c) => c.capstone)).size).toBe(COURSES.length)
  })

  it('keeps the content voice: no em dash in reader-facing copy', () => {
    const copy = COURSES.flatMap((c) => [c.title, c.subtitle, c.intro, c.needs, c.after])
    for (const text of copy) {
      expect(text).not.toMatch(/—/)
      expect(text.trim().length).toBeGreaterThan(0)
    }
  })
})

describe('course lookup', () => {
  it('finds the course for a lesson and nothing for an unknown id', () => {
    expect(courseFor('qubits_states').key).toBe('foundations')
    expect(courseFor('surface_code').key).toBe('faulttolerance')
    expect(courseFor('not_a_lesson')).toBeNull()
  })

  it('resolves each lesson to its track, so the level badge and href survive', () => {
    for (const course of COURSES) {
      for (const lesson of courseLessons(course)) {
        expect(lesson.label).toBe(LESSON_TITLES[lesson.id])
        expect(lesson.track, `${lesson.id} has no track`).toBeTruthy()
        expect(lesson.track.lessons.some((l) => l.id === lesson.id)).toBe(true)
      }
    }
  })

  it('reports the levels a course spans, in curriculum order', () => {
    const order = TRACKS.map((t) => t.key)
    for (const course of COURSES) {
      const span = courseSpan(course)
      expect(span.length).toBeGreaterThan(0)
      // Sorted by the roster's own order, not alphabetically.
      expect(span).toEqual(order.filter((k) => span.includes(k)))
    }
    // The point of the split: a subject course is allowed to cross levels.
    expect(courseSpan(COURSES[0])).toEqual(['beginner'])
    expect(courseSpan(COURSES[3])).toEqual(['intermediate', 'advance'])
  })
})

describe('course progress', () => {
  const all = () => true

  it('counts only reachable lessons, and points at the first one left', () => {
    const course = COURSES.find((c) => c.key === 'foundations')
    const completed = new Set(['qubits_states', 'single_gates'])
    const progress = courseProgress(course, completed, { isReachable: all })
    expect(progress).toMatchObject({ total: 5, reachable: 5, done: 2 })
    expect(progress.next.id).toBe('superposition')
  })

  it('treats a locked lesson as out of reach rather than incomplete', () => {
    const course = COURSES.find((c) => c.key === 'foundations')
    const free = new Set(['qubits_states', 'single_gates', 'superposition'])
    const progress = courseProgress(course, new Set(free), {
      isReachable: (id) => free.has(id),
    })
    expect(progress).toMatchObject({ total: 5, reachable: 3, done: 3 })
    expect(progress.next).toBeNull()
  })
})
