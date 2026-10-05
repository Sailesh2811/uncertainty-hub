/**
 * @vitest-environment jsdom
 *
 * The course page — what it tells the reader to do. `curriculum.test.js` pins
 * the resume rule itself and `courses.test.js` pins the course table; this
 * pins that the page leads with the resume rule, that the open course follows
 * the reader's progress unless a link names one, and that each lesson row says
 * its own state and its own level.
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

const panelTitle = (c) => c.querySelector('.learn-panel-title').textContent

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
    const { container } = await draw({ completed: [COURSES[0].lessons[0]], user: null })
    expect(next(container).href).toBe(`/lesson/${COURSES[0].lessons[1]}`)
    expect(container.textContent).toContain('free to read')
  })

  it('sends a reader who finished everything to the projects', async () => {
    const { container } = await draw({ completed: ALL })
    expect(next(container).href).toBe('/projects')
  })

  it('opens the course holding the next lesson, unless the link names one', async () => {
    const upTo = COURSES[0].lessons
    expect(panelTitle((await draw({ completed: upTo })).container)).toBe(COURSES[1].title)
    cleanup()
    expect(panelTitle((await draw({ url: '/learn?course=fourier' })).container)).toBe('Fourier, Phase and Shor')
  })

  // /learn?level= was the old picker's URL and is still linked from outside.
  it('opens the first course teaching a level named by a stale link', async () => {
    expect(panelTitle((await draw({ url: '/learn?level=research' })).container)).toBe(
      'Multi-Qubit Systems and Protocols'
    )
  })

  it('switches course from the picker', async () => {
    const { container } = await draw()
    fireEvent.click(container.querySelectorAll('.learn-course-tab')[5])
    expect(panelTitle(container)).toBe(COURSES[5].title)
  })

  it('offers every course, and each one states its level span', async () => {
    const { container } = await draw()
    expect(container.querySelectorAll('.learn-course-tab')).toHaveLength(COURSES.length)
    expect(container.querySelector('.learn-panel-num').textContent).toBe(
      'Course 1 · 5 lessons · Level 1'
    )
    cleanup()
    // A subject course crosses levels, and the panel says so rather than
    // picking one difficulty.
    const { container: fourier } = await draw({ url: '/learn?course=fourier' })
    expect(fourier.querySelector('.learn-panel-num').textContent).toBe(
      'Course 4 · 3 lessons · Level 2 to 4'
    )
  })

  it('marks each lesson row as complete or up next', async () => {
    const { container } = await draw({ completed: [COURSES[0].lessons[0]], user: null })
    const rows = [...container.querySelectorAll('.learn-lesson')]
    expect(rows).toHaveLength(COURSES[0].lessons.length)
    expect(rows[0].className).toContain('is-done')
    expect(rows[1].className).toContain('is-next')
  })

  it('draws no padlock and sends no lesson row to the login page', async () => {
    // The gating mirror is real (lib/access.js), so this fails the moment a
    // lesson is gated on one side only.
    for (const course of COURSES) {
      cleanup()
      const { container } = await draw({ url: `/learn?course=${course.key}`, user: null })
      const rows = [...container.querySelectorAll('.learn-lesson')]
      expect(rows).toHaveLength(course.lessons.length)
      for (const row of rows) {
        expect(row.className).not.toContain('is-locked')
        expect(row.getAttribute('href')).not.toBe('/login')
      }
    }
    for (const id of ALL) expect(isLessonFree(id)).toBe(true)
  })

  it('badges each lesson with the level it is filed under', async () => {
    const { container } = await draw({ url: '/learn?course=fourier' })
    const badges = [...container.querySelectorAll('.learn-lesson-level')].map((b) => b.textContent)
    // qft and phase_estimation are level 2, shors_algorithm is level 4.
    expect(badges).toEqual(['Level 2', 'Level 2', 'Level 4'])
  })

  it('ends a course on its capstone project', async () => {
    const { container } = await draw()
    const foot = container.querySelector('.learn-panel-foot a')
    expect(foot.getAttribute('href')).toBe(`/projects/${COURSES[0].capstone}`)
  })

  it('resolves every lesson in every course to a real row', async () => {
    for (const course of COURSES) {
      cleanup()
      const { container } = await draw({ url: `/learn?course=${course.key}` })
      const rows = [...container.querySelectorAll('.learn-lesson-title')]
      expect(rows.length).toBe(course.lessons.length)
      courseLessons(course).forEach((lesson, i) => {
        expect(rows[i].textContent).toContain(lesson.label)
      })
    }
  })

  it('has one h1 and no em dash in what it renders', async () => {
    const { container } = await draw({ user: null })
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(container.textContent).not.toMatch(/—/)
  })
})
