import { describe, it, expect } from 'vitest'
import { TRACKS, LESSON_TITLES, PRELUDE_LESSONS } from './lessons.js'
import {
  COURSES, COURSE_OF, INSTITUTION_COURSES, LEGACY_COURSES, PLANNED_LESSONS, SECTIONS,
  courseFor, courseLessons, courseOutline, courseSpan, courseProgress,
} from './courses.js'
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
      expect(course.outline.length, course.key).toBeGreaterThanOrEqual(3)
      expect(course.outline.length, course.key).toBeLessThanOrEqual(12)
      expect(new Set(course.outline).size, course.key).toBe(course.outline.length)
    }
  })

  // The AICTE reorganisation (AICTE_CURRICULUM_PLAN.md): every course is an
  // AICTE course, in a /learn section, with its billing and references.
  it('bills every course the way the AICTE curriculum does', () => {
    const sections = new Set(SECTIONS.map((s) => s.key))
    for (const course of COURSES) {
      expect(course.code, course.key).toMatch(/^(QTM \d{2}(\.\d)?|Elective)$/)
      expect(sections.has(course.semester), course.key).toBe(true)
      expect(['core', 'lab', 'elective']).toContain(course.kind)
      expect(course.ltp).toMatch(/^\d+:\d+:\d+$/)
      expect(course.credits).toBeGreaterThan(0)
      expect(course.syllabus.length, course.key).toBeGreaterThan(0)
      expect(Array.isArray(course.references)).toBe(true)
    }
    const codes = COURSES.map((c) => c.code).filter((c) => c !== 'Elective')
    expect(new Set(codes).size).toBe(codes.length)
    // Core codes QTM 01 to QTM 15 each appear, here or as an institution-run
    // course; QTM 10 is five parts.
    const all = [...codes, ...INSTITUTION_COURSES.map((c) => c.code)].map((c) => c.replace(/\.\d$/, ''))
    for (let n = 1; n <= 15; n += 1) expect(all, `QTM ${n}`).toContain(`QTM ${String(n).padStart(2, '0')}`)
    expect(codes.filter((c) => c.startsWith('QTM 10.'))).toEqual(['QTM 10.1', 'QTM 10.2', 'QTM 10.3', 'QTM 10.4', 'QTM 10.5'])
  })

  it('describes every planned lesson, and plans none that already exists', () => {
    for (const course of COURSES) {
      expect([...course.lessons, ...course.planned].sort()).toEqual([...course.outline].sort())
      for (const id of course.planned) {
        expect(PLANNED_LESSONS[id], `${course.key} plans ${id} with no description`).toBeDefined()
      }
    }
    // A written lesson leaves the planned table: no stale entries.
    for (const id of Object.keys(PLANNED_LESSONS)) {
      expect(LESSON_TITLES[id], `${id} is written; remove it from PLANNED_LESSONS`).toBeUndefined()
      expect(COURSES.some((c) => c.planned.includes(id)), `${id} is planned in no course`).toBe(true)
    }
  })

  it('points every see-also at a lesson in another course', () => {
    const outlined = new Set(COURSES.flatMap((c) => c.outline))
    for (const course of COURSES) {
      for (const id of course.seeAlso) {
        expect(outlined.has(id), `${course.key} see-also ${id}`).toBe(true)
        expect(course.outline).not.toContain(id)
      }
    }
  })

  it('keeps the old course lists to lessons that exist', () => {
    for (const ids of Object.values(LEGACY_COURSES)) {
      for (const id of ids) expect(LESSON_TITLES[id], id).toBeDefined()
    }
  })

  // A capstone has to be launchable, not just a roadmap card: a course that
  // ends by sending the reader to a read-only slug ends in a dead link.
  it('caps each course that names a project with one that has a workspace', () => {
    const capped = COURSES.filter((c) => c.capstone)
    for (const course of capped) {
      expect(hasProjectWorkspace(course.capstone), `${course.key} capstone ${course.capstone}`).toBe(true)
      expect(course.capstoneTitle, course.key).toBeTruthy()
    }
    expect(new Set(capped.map((c) => c.capstone)).size).toBe(capped.length)
  })

  it('keeps the content voice: no em or en dash in reader-facing copy', () => {
    const copy = [
      ...COURSES.flatMap((c) => [c.title, c.subtitle, c.intro, c.needs, c.after, c.figure, ...c.syllabus, ...c.references]),
      ...Object.values(PLANNED_LESSONS).flatMap((p) => [p.title, p.covers]),
      ...INSTITUTION_COURSES.flatMap((c) => [c.title, c.note]),
      ...SECTIONS.flatMap((s) => [s.title, s.blurb]),
    ]
    for (const text of copy) {
      expect(text).not.toMatch(/[—–]/)
      expect(text.trim().length).toBeGreaterThan(0)
    }
  })
})

describe('course lookup', () => {
  it('finds the course for a lesson and nothing for an unknown id', () => {
    expect(courseFor('qubits_states').key).toBe('foundations')
    expect(courseFor('surface_code').key).toBe('faulttolerance')
    expect(courseFor('density_matrices').code).toBe('QTM 02')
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
    for (const course of COURSES.filter((c) => c.lessons.length)) {
      const span = courseSpan(course)
      expect(span.length).toBeGreaterThan(0)
      // Sorted by the roster's own order, not alphabetically.
      expect(span).toEqual(order.filter((k) => span.includes(k)))
    }
    // The point of the split: a subject course is allowed to cross levels.
    expect(courseSpan(COURSES[0])).toEqual(['beginner'])
    expect(courseSpan(COURSES.find((c) => c.key === 'foundations'))).toEqual(['beginner', 'intermediate'])
    expect(courseSpan(COURSES.find((c) => c.key === 'materials'))).toEqual(['intermediate', 'advance'])
  })

  // Every planned lesson is written now (2026-10-31), but the outline still
  // knows how to draw one, so a made-up course keeps the rule tested.
  it('lists the outline with planned rows in place', () => {
    const course = { outline: ['not_written_yet', 'superdense_coding'], lessons: ['superdense_coding'], planned: ['not_written_yet'] }
    const outline = courseOutline(course)
    expect(outline[0]).toMatchObject({ id: 'not_written_yet', label: 'not_written_yet', planned: true, track: null })
    expect(outline[1].id).toBe('superdense_coding')
    expect(outline[1].planned).toBeUndefined()
  })
})

describe('course progress', () => {
  const all = () => true

  it('counts only reachable lessons, and points at the first one left', () => {
    const course = COURSES.find((c) => c.key === 'foundations')
    const completed = new Set(['qubits_states', 'single_gates'])
    const progress = courseProgress(course, completed, { isReachable: all })
    expect(progress).toMatchObject({ total: 7, reachable: 7, done: 2, planned: 0 })
    expect(progress.next.id).toBe('superposition')
  })

  it('treats a locked lesson as out of reach rather than incomplete', () => {
    const course = COURSES.find((c) => c.key === 'foundations')
    const free = new Set(['qubits_states', 'single_gates', 'superposition'])
    const progress = courseProgress(course, new Set(free), {
      isReachable: (id) => free.has(id),
    })
    expect(progress).toMatchObject({ total: 7, reachable: 3, done: 3 })
    expect(progress.next).toBeNull()
  })
})
