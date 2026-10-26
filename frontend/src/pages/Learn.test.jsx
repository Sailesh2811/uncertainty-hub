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

// Course 1. COURSES[0] is the toolkit (Course 0), which is read on demand.
const FOUNDATIONS = COURSES.find((c) => c.key === 'foundations')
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
      'Course 1: Quantum Foundations · Lesson 2 of 5'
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
    expect(cards[1].className).toContain('is-current')
    expect(cards.filter((c) => c.className.includes('is-current'))).toHaveLength(1)
    expect(cards[0].className).toContain('is-complete')
  })

  it('opens the course a link names', async () => {
    await draw({ url: '/learn?course=fourier' })
    expect(panelTitle()).toBe('Fourier, Phase and Shor')
  })

  // /learn?level= was the old picker's URL and is still linked from outside.
  it('opens the first course teaching a level named by a stale link', async () => {
    await draw({ url: '/learn?level=research' })
    expect(panelTitle()).toBe('Multi-Qubit Systems and Protocols')
  })

  it('opens a course dialog from its card, and closes it on Escape', async () => {
    const { container } = await draw()
    fireEvent.click(container.querySelectorAll('.learn-course-card')[5])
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

  it('offers every course as a card, and each one states its level span', async () => {
    const { container } = await draw({ url: '/learn?course=foundations' })
    const cards = container.querySelectorAll('.learn-course-card')
    expect(cards).toHaveLength(COURSES.length)
    // One strip segment per lesson, so the card's infographic covers the course.
    expect(cards[0].querySelectorAll('.learn-card-seg')).toHaveLength(COURSES[0].lessons.length)
    expect(document.querySelector('.learn-panel-num').textContent).toBe(
      'Course 1 · 5 lessons · Level 1'
    )
    cleanup()
    // A subject course crosses levels, and the panel says so rather than
    // picking one difficulty.
    await draw({ url: '/learn?course=fourier' })
    expect(document.querySelector('.learn-panel-num').textContent).toBe(
      'Course 4 · 3 lessons · Level 2 to 4'
    )
  })

  it('marks each lesson row as complete or up next', async () => {
    await draw({ completed: [FOUNDATIONS.lessons[0]], user: null, url: '/learn?course=foundations' })
    const rows = [...document.querySelectorAll('.learn-lesson')]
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
      const rows = [...document.querySelectorAll('.learn-lesson')]
      expect(rows).toHaveLength(course.lessons.length)
      for (const row of rows) {
        expect(row.className).not.toContain('is-locked')
        expect(row.getAttribute('href')).not.toBe('/login')
      }
    }
    for (const id of ALL) expect(isLessonFree(id)).toBe(true)
  })

  it('badges each lesson with the level it is filed under', async () => {
    await draw({ url: '/learn?course=fourier' })
    const badges = [...document.querySelectorAll('.learn-lesson-level')].map((b) => b.textContent)
    // qft and phase_estimation are level 2, shors_algorithm is level 4.
    expect(badges).toEqual(['Level 2', 'Level 2', 'Level 4'])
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
      const rows = [...document.querySelectorAll('.learn-lesson-title')]
      expect(rows.length).toBe(course.lessons.length)
      courseLessons(course).forEach((lesson, i) => {
        expect(rows[i].textContent).toContain(lesson.label)
      })
    }
  })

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
