/**
 * @vitest-environment jsdom
 *
 * The course page — what it tells the reader to do. `curriculum.test.js` pins
 * the resume rule itself and `courses.test.js` pins the course table; this
 * pins that the page leads with the resume rule, that the courses are cards
 * which open a dialog of topics, that the card holding the next lesson is
 * marked, and that each lesson row says its own state and its own level.
 *
 * The dialog is portalled to <body>, so its parts are queried on `document`.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TRACKS } from '../lib/lessons.js'
import { isLessonFree } from '../lib/access.js'
import { COURSES, courseLessons } from '../lib/courses.js'

const state = vi.hoisted(() => ({ user: { id: 'u1' }, completed: new Set() }))

vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => state.user }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  getCompletedLessons: () => state.completed,
  getProgressDB: () => Promise.resolve(state.completed),
}))

// The plan is left unanswered, which locks nothing. Without this the page
// asks /api/entitlements for real, and whatever happens to be listening on
// the jsdom origin (localhost:3000) answers: a dev server's reply reads as a
// plan with no access and every lesson draws locked.
vi.mock('../lib/entitlements.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useEntitlements: () => ({ ent: null, error: null, retry: () => {} }),
}))

// Every lesson in the curriculum is written now, so no real course has a row
// in preparation. The page still draws one, so Quantum Communication gets a made-up planned
// lesson here. The course objects are the module's own, so the page's helpers
// see the row too.
vi.mock('../lib/courses.js', async (importOriginal) => {
  const real = await importOriginal()
  const comms = real.COURSES.find((c) => c.key === 'crypto')
  comms.outline.push('fixture_planned_lesson')
  comms.planned.push('fixture_planned_lesson')
  real.PLANNED_LESSONS.fixture_planned_lesson = { title: 'A Lesson Not Yet Written', covers: 'Nothing yet.' }
  return real
})

const { default: Learn } = await import('./Learn.jsx')

const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))

// Signed in, progress is the server's and the page waits for it (see
// lib/useCompleted.js), so drawing includes letting that promise settle.
async function draw({ completed = [], user = { id: 'u1' }, url = '/learn' } = {}) {
  state.user = user
  state.completed = new Set(completed)
  const view = render(
    <MemoryRouter initialEntries={[url]}>
      <Learn />
    </MemoryRouter>
  )
  await act(async () => {})
  return view
}

const next = (c) => ({
  cap: c.querySelector('.learn-next-cap').textContent,
  title: c.querySelector('.learn-next-title').textContent,
  href: c.querySelector('.learn-next-actions a').getAttribute('href'),
})

const panelTitle = () => document.querySelector('[role="dialog"] .learn-panel-title')?.textContent ?? null
const dialog = () => document.querySelector('[role="dialog"]')
const cardOf = (container, key) => container.querySelector(`.learn-course-card[data-course="${key}"]`)

// Qubits and Gates, where a new reader starts. COURSES[0] is the toolkit,
// which is read on demand.
const FOUNDATIONS = COURSES.find((c) => c.key === 'foundations')
const FOURIER = COURSES.find((c) => c.key === 'fourier')
// Rows in a dialog: written lessons are links, planned ones are not.
const writtenRows = () => [...document.querySelectorAll('a.learn-lesson')]
// The two tests that open every course in turn render the whole curriculum,
// which grows with each course written; at 94 lessons that passed the default
// 5 s alone. The limit is for the sweep, not a sign of a slow page.
const SWEEP_TIMEOUT = 30_000

describe('Learn', () => {
  it('shows no count to a signed-in reader until the server has answered', () => {
    state.user = { id: 'u1' }
    state.completed = new Set(ALL.slice(0, 3))
    const { container } = render(
      <MemoryRouter initialEntries={['/learn']}>
        <Learn />
      </MemoryRouter>
    )
    // The local mirror used to render here and be replaced a moment later.
    expect(container.querySelector('.learn-next-count')).toBeNull()
    expect(container.querySelector('.learn-next[aria-busy="true"]')).toBeTruthy()
  })

  beforeEach(() => {
    cleanup()
    state.user = { id: 'u1' }
    state.completed = new Set()
  })

  it('tells a new reader to start the first lesson', async () => {
    const { container } = await draw()
    expect(next(container)).toEqual({
      cap: 'Start here',
      title: TRACKS[0].lessons[0].label,
      href: `/lesson/${TRACKS[0].lessons[0].id}`,
    })
  })

  it('tells a returning reader which lesson to continue', async () => {
    const { container } = await draw({ completed: [TRACKS[0].lessons[0].id] })
    expect(next(container)).toMatchObject({
      cap: 'Your next lesson',
      title: TRACKS[0].lessons[1].label,
    })
    expect(container.querySelector('.learn-next-count').textContent).toBe(`1 of ${ALL.length} lessons complete`)
  })

  it('places the next lesson in its course, not its level', async () => {
    const { container } = await draw({ completed: [TRACKS[0].lessons[0].id] })
    expect(container.querySelector('.learn-next-meta').textContent).toBe(
      `${FOUNDATIONS.short}: ${FOUNDATIONS.title} · Lesson 2 of ${FOUNDATIONS.lessons.length}`
    )
  })

  it('keeps the research query string on the next-lesson link', async () => {
    const research = TRACKS.findIndex((t) => t.key === 'research')
    const upTo = TRACKS.slice(0, research).flatMap((t) => t.lessons.map((l) => l.id))
    const { container } = await draw({ completed: upTo })
    expect(next(container).href).toBe(`/lesson/${TRACKS[research].lessons[0].id}?level=research`)
  })

  it('offers a signed-out reader the same next lesson as a member', async () => {
    // Every lesson is free, so signing out changes what is saved, not what
    // can be opened. The page must not send a reader to /login for content.
    const { container } = await draw({ completed: [FOUNDATIONS.lessons[0]], user: null })
    expect(next(container).href).toBe(`/lesson/${FOUNDATIONS.lessons[1]}`)
    expect(container.textContent).toContain('Sign in to save your progress')
  })

  it('sends a reader who finished everything to the projects', async () => {
    const { container } = await draw({ completed: ALL })
    expect(next(container).href).toBe('/projects')
  })

  it('opens no course until one is picked, and marks the one holding the next lesson', async () => {
    const { container } = await draw({ completed: COURSES[0].lessons })
    expect(dialog()).toBeNull()
    const cards = [...container.querySelectorAll('.learn-course-card')]
    expect(cardOf(container, 'foundations').className).toContain('is-current')
    expect(cards.filter((c) => c.className.includes('is-current'))).toHaveLength(1)
    // The toolkit has every lesson written, so finishing them strikes it.
    expect(cardOf(container, 'toolkit').className).toContain('is-complete')
  })

  it('does not strike a course whose written lessons are done while others are in preparation', async () => {
    const comms = COURSES.find((c) => c.key === 'crypto')
    expect(comms.planned.length).toBeGreaterThan(0)
    const { container } = await draw({ completed: comms.lessons })
    expect(cardOf(container, 'crypto').className).not.toContain('is-complete')
  })

  it('opens the course a link names', async () => {
    await draw({ url: '/learn?course=fourier' })
    expect(panelTitle()).toBe(FOURIER.title)
  })

  // /learn?level= was the old picker's URL and is still linked from outside.
  it('opens the first course teaching a level named by a stale link', async () => {
    await draw({ url: '/learn?level=intermediate' })
    const intermediate = TRACKS.find((t) => t.key === 'intermediate').lessons.map((l) => l.id)
    const first = COURSES.find((c) => !c.prelude && c.lessons.some((id) => intermediate.includes(id)))
    expect(panelTitle()).toBe(first.title)
  })

  it('opens a course dialog from its card, and closes it on Escape', async () => {
    const { container } = await draw()
    fireEvent.click(cardOf(container, COURSES[5].key))
    expect(panelTitle()).toBe(COURSES[5].title)
    expect(dialog().getAttribute('aria-modal')).toBe('true')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(dialog()).toBeNull()
  })

  it('moves to the next course from inside the dialog', async () => {
    await draw({ url: '/learn?course=foundations' })
    const buttons = [...document.querySelectorAll('.learn-dialog-nav button')]
    fireEvent.click(buttons[buttons.length - 1])
    expect(panelTitle()).toBe(COURSES[COURSES.indexOf(FOUNDATIONS) + 1].title)
  })

  it('offers every course as a card, and each one states its billing and level span', async () => {
    const { container } = await draw({ url: '/learn?course=foundations' })
    const cards = container.querySelectorAll('.learn-course-card')
    expect(cards).toHaveLength(COURSES.length)
    // One strip segment per outline row, written or planned, so the card's
    // infographic covers the whole syllabus.
    const toolkit = COURSES[0]
    expect(cardOf(container, 'toolkit').querySelectorAll('.learn-card-seg')).toHaveLength(toolkit.outline.length)
    expect(cardOf(container, 'toolkit').querySelectorAll('.learn-card-seg.is-planned')).toHaveLength(toolkit.planned.length)
    expect(document.querySelector('.learn-panel-num').textContent).toBe(
      `Core course · ${FOUNDATIONS.lessons.length} lessons · Level 1 to 2`
    )
    cleanup()
    // A course with lessons in preparation says how many.
    await draw({ url: '/learn?course=crypto' })
    const comms = COURSES.find((c) => c.key === 'crypto')
    expect(document.querySelector('.learn-panel-num').textContent).toContain(
      `${comms.lessons.length} lesson${comms.lessons.length === 1 ? '' : 's'}, ${comms.planned.length} in preparation`
    )
  })

  it('groups the courses into three sections, and never prints a curriculum code', async () => {
    const { container } = await draw()
    const titles = [...container.querySelectorAll('.learn-section-title')].map((h) => h.textContent)
    expect(titles).toEqual(['Foundations', 'Quantum technologies', 'Specialisations'])
    // The source curriculum's bookkeeping stays in the data, off the page.
    expect(container.textContent).not.toMatch(/QTM|M\.Tech|AICTE|L:T:P|[Ss]emester|[Ee]lective/)
  })

  it('shows every section and the 3D labs at once, with no Show filter', async () => {
    // The Show/filter chips were removed in favour of the left contents rail,
    // so the whole page is always on screen.
    const { container, queryByRole } = await draw()
    const titles = [...container.querySelectorAll('.learn-section-title')].map((h) => h.textContent)
    expect(titles).toEqual(['Foundations', 'Quantum technologies', 'Specialisations'])
    expect(container.querySelector('.shelf')).not.toBeNull()
    expect(queryByRole('button', { name: 'All' })).toBeNull()
  })

  // The one place the source curriculum is named: a one-time note for
  // accounts that existed before the reorganisation (CurriculumNotice.jsx).
  it('shows the curriculum note once to an existing account, and never to a new one', async () => {
    localStorage.clear()
    await draw({ user: { id: 'new', createdAt: '2026-11-05T10:00:00Z' } })
    expect(document.querySelector('.curriculum-notice')).toBeNull()
    cleanup()

    await draw({ user: { id: 'old', createdAt: '2026-09-01T10:00:00Z' } })
    const note = document.querySelector('.curriculum-notice')
    expect(note.textContent).toContain('AICTE curriculum for Quantum Technologies')
    expect(note.textContent).toContain('still refining')
    fireEvent.click(note.querySelector('.btn-primary'))
    expect(document.querySelector('.curriculum-notice')).toBeNull()
    cleanup()

    await draw({ user: { id: 'old', createdAt: '2026-09-01T10:00:00Z' } })
    expect(document.querySelector('.curriculum-notice')).toBeNull()
  })

  it('shows what a course covers, planned lessons and books in a course', async () => {
    await draw({ url: '/learn?course=crypto' })
    const comms = COURSES.find((c) => c.key === 'crypto')
    expect(document.querySelectorAll('.learn-syllabus li')).toHaveLength(comms.syllabus.length)
    const planned = [...document.querySelectorAll('.learn-lesson.is-planned')]
    expect(planned).toHaveLength(comms.planned.length)
    // A planned row is not a link: there is nothing to open yet.
    for (const row of planned) expect(row.tagName).not.toBe('A')
    expect(document.querySelectorAll('.learn-refs li')).toHaveLength(comms.references.length)
  })

  it('marks each lesson row as complete or up next', async () => {
    await draw({ completed: [FOUNDATIONS.lessons[0]], user: null, url: '/learn?course=foundations' })
    const rows = writtenRows()
    expect(rows).toHaveLength(FOUNDATIONS.lessons.length)
    expect(rows[0].className).toContain('is-done')
    expect(rows[1].className).toContain('is-next')
  })

  it('draws no padlock and sends no lesson row to the login page', async () => {
    // The gating mirror is real (lib/access.js), so this fails the moment a
    // lesson is gated on one side only.
    for (const course of COURSES) {
      cleanup()
      await draw({ url: `/learn?course=${course.key}`, user: null })
      const rows = writtenRows()
      expect(rows).toHaveLength(course.lessons.length)
      for (const row of rows) {
        expect(row.className).not.toContain('is-locked')
        expect(row.getAttribute('href')).not.toBe('/login')
      }
    }
    for (const id of ALL) expect(isLessonFree(id)).toBe(true)
  }, SWEEP_TIMEOUT)

  it('badges each lesson with the level it is filed under', async () => {
    await draw({ url: '/learn?course=fourier' })
    const badges = [...document.querySelectorAll('.learn-lesson-level')].map((b) => b.textContent)
    // A course spans levels (qft is level 2, shors_algorithm level 4), and
    // each row wears its own.
    const part = { beginner: 1, intermediate: 2, hardware: 3, advance: 4, research: 5 }
    expect(badges).toEqual(courseLessons(FOURIER).map((l) => `Level ${part[l.level]}`))
    expect(new Set(badges).size).toBeGreaterThan(1)
  })

  it('ends a course on its capstone project', async () => {
    await draw({ url: '/learn?course=foundations' })
    const foot = document.querySelector('.learn-panel-foot a')
    expect(foot.getAttribute('href')).toBe(`/projects/${FOUNDATIONS.capstone}`)
  })

  it('resolves every lesson in every course to a real row', async () => {
    for (const course of COURSES) {
      cleanup()
      await draw({ url: `/learn?course=${course.key}` })
      const rows = writtenRows().map((row) => row.querySelector('.learn-lesson-title'))
      expect(rows.length).toBe(course.lessons.length)
      courseLessons(course).forEach((lesson, i) => {
        expect(rows[i].textContent).toContain(lesson.label)
      })
    }
  }, SWEEP_TIMEOUT)

  it('draws a figure on every course card', async () => {
    // Adding a course means drawing its figure in components/CourseArt.jsx.
    const { container } = await draw()
    for (const card of container.querySelectorAll('.learn-course-card')) {
      expect(card.querySelector('svg.course-art')).toBeTruthy()
    }
  })

  it('has one h1 and no em dash in what it renders', async () => {
    await draw({ user: null, url: '/learn?course=foundations' })
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    expect(document.body.textContent).not.toMatch(/[—–]/)
  })
})
