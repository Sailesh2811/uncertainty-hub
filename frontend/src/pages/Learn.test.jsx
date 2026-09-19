/**
 * @vitest-environment jsdom
 *
 * The course page — what it tells the reader to do. `curriculum.test.js` pins
 * the resume rule itself; this pins that the page leads with it, that the open
 * level follows the reader's progress unless a link names one, and that each
 * lesson row says its own state.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TRACKS } from '../lib/lessons.js'
import { isLessonFree } from '../lib/access.js'

const state = vi.hoisted(() => ({ user: { id: 'u1' }, completed: new Set() }))

vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => state.user }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  getCompletedLessons: () => state.completed,
  getProgressDB: () => Promise.resolve(state.completed),
}))

const { default: Learn } = await import('./Learn.jsx')

const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))

function draw({ completed = [], user = { id: 'u1' }, url = '/learn' } = {}) {
  state.user = user
  state.completed = new Set(completed)
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Learn />
    </MemoryRouter>
  )
}

const next = (c) => ({
  cap: c.querySelector('.learn-next-cap').textContent,
  title: c.querySelector('.learn-next-title').textContent,
  href: c.querySelector('.learn-next-actions a').getAttribute('href'),
})

const panelTitle = (c) => c.querySelector('.learn-panel-title').textContent

describe('Learn', () => {
  beforeEach(() => {
    cleanup()
    state.user = { id: 'u1' }
    state.completed = new Set()
  })

  it('tells a new reader to start the first lesson', () => {
    const { container } = draw()
    expect(next(container)).toEqual({
      cap: 'Start here',
      title: TRACKS[0].lessons[0].label,
      href: `/lesson/${TRACKS[0].lessons[0].id}`,
    })
  })

  it('tells a returning reader which lesson to continue', () => {
    const { container } = draw({ completed: [TRACKS[0].lessons[0].id] })
    expect(next(container)).toMatchObject({
      cap: 'Your next lesson',
      title: TRACKS[0].lessons[1].label,
    })
    expect(container.querySelector('.learn-next-count').textContent).toBe(`1 of ${ALL.length} lessons complete`)
  })

  it('keeps the research query string on the next-lesson link', () => {
    const research = TRACKS.findIndex((t) => t.key === 'research')
    const upTo = TRACKS.slice(0, research).flatMap((t) => t.lessons.map((l) => l.id))
    const { container } = draw({ completed: upTo })
    expect(next(container).href).toBe(`/lesson/${TRACKS[research].lessons[0].id}?level=research`)
  })

  it('sends a signed-out reader who used every free lesson to sign in', () => {
    const { container } = draw({ completed: ALL.filter(isLessonFree), user: null })
    expect(next(container)).toMatchObject({ title: 'Sign in to keep going', href: '/login' })
  })

  it('sends a reader who finished everything to the projects', () => {
    const { container } = draw({ completed: ALL })
    expect(next(container).href).toBe('/projects')
  })

  it('opens the level holding the next lesson, unless the link names one', () => {
    const upTo = TRACKS[0].lessons.map((l) => l.id)
    expect(panelTitle(draw({ completed: upTo }).container)).toBe('Algorithms and protocols')
    cleanup()
    expect(panelTitle(draw({ url: '/learn?level=research' }).container)).toBe('Research frontiers')
  })

  it('switches level from the picker', () => {
    const { container } = draw()
    const advance = TRACKS.findIndex((t) => t.key === 'advance')
    fireEvent.click(container.querySelectorAll('.learn-level-tab')[advance])
    expect(panelTitle(container)).toBe('Scaling and error correction')
  })

  it('marks each lesson row as complete, up next or locked', () => {
    const { container } = draw({ completed: [TRACKS[0].lessons[0].id], user: null })
    const rows = [...container.querySelectorAll('.learn-lesson')]
    expect(rows).toHaveLength(TRACKS[0].lessons.length)
    expect(rows[0].className).toContain('is-done')
    expect(rows[1].className).toContain('is-next')
    const locked = TRACKS[0].lessons.findIndex((l) => !isLessonFree(l.id))
    expect(rows[locked].className).toContain('is-locked')
    expect(rows[locked].getAttribute('href')).toBe('/login')
  })

  it('has one h1 and no em dash in what it renders', () => {
    const { container } = draw({ user: null })
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(container.textContent).not.toMatch(/—/)
  })
})
