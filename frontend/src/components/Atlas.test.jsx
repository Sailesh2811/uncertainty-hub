/**
 * @vitest-environment jsdom
 *
 * The atlas — the two things the figure says about the reader, not about the
 * curriculum: how far they are, and what to open next.
 *
 * `atlasLayout.test.js` pins the geometry and `curriculum.test.js` pins the
 * resume rule. This file pins the half that only exists in the component: the
 * verb each level footer chooses from its own state, and that the meters and
 * the rail agree with each other about the same completion set. They read the
 * same data by different routes (a per-track filter, a whole-roster scan), so
 * "signed out" or "half read" is exactly where they could disagree.
 */

import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Atlas from './Atlas.jsx'
import { TRACKS } from '../lib/lessons.js'
import { isLessonFree } from '../lib/access.js'

const USER = { id: 'u1' }
const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))

const draw = (completed, user = USER) =>
  render(
    <MemoryRouter>
      <Atlas completed={new Set(completed)} user={user} focusLevel={null} />
    </MemoryRouter>
  )

/** Every level footer, as { verb, next, count }. */
const footers = (container) =>
  [...container.querySelectorAll('.cmap-foot')].map((el) => ({
    verb: el.querySelector('.cmap-foot-verb').textContent,
    next: el.querySelector('.cmap-foot-next').textContent,
    count: el.querySelector('.cmap-foot-count').textContent,
  }))

describe('Atlas', () => {
  it('offers to start every level on a fresh account', () => {
    const { container } = draw([])
    const feet = footers(container)
    expect(feet).toHaveLength(TRACKS.length)
    for (const [i, foot] of feet.entries()) {
      expect(foot.verb).toBe('Start')
      expect(foot.next).toBe(TRACKS[i].lessons[0].label)
      expect(foot.count).toBe(`0 of ${TRACKS[i].lessons.length} read`)
    }
  })

  it('switches a level to Continue, on its first unread lesson', () => {
    const { container } = draw([TRACKS[0].lessons[0].id])
    const [first, second] = footers(container)
    expect(first.verb).toBe('Continue')
    expect(first.next).toBe(TRACKS[0].lessons[1].label)
    expect(first.count).toBe(`1 of ${TRACKS[0].lessons.length} read`)
    // Untouched levels are unaffected.
    expect(second.verb).toBe('Start')
  })

  it('sends a finished level to the practicals rather than to a lesson', () => {
    const { container } = draw(TRACKS[0].lessons.map((l) => l.id))
    const [first] = footers(container)
    expect(first.verb).toBe('Level read')
    const link = container.querySelector('.cmap-foot').closest('a')
      ?? container.querySelector('.cmap-foot a')
    expect(link.getAttribute('href')).toBe('/projects')
  })

  it('counts only reachable lessons when signed out, and says what is locked', () => {
    const { container } = draw([], null)
    for (const [i, foot] of footers(container).entries()) {
      const free = TRACKS[i].lessons.filter((l) => isLessonFree(l.id)).length
      const locked = TRACKS[i].lessons.length - free
      expect(foot.count).toBe(`0 of ${free} read · ${locked} locked`)
    }
  })

  it('offers sign-in once a signed-out reader has read all they can reach', () => {
    const free = ALL.filter(isLessonFree)
    const { container } = draw(free, null)
    for (const foot of footers(container)) expect(foot.verb).toBe('Sign in')
    expect(container.querySelector('.cmap-foot a').getAttribute('href')).toBe('/login')
  })

  it('names one lesson to resume on, above the map', () => {
    const { container } = draw([TRACKS[0].lessons[0].id])
    const resume = container.querySelector('.cmap-resume')
    expect(within(resume).getByText('Continue')).toBeTruthy()
    expect(within(resume).getByText(TRACKS[0].lessons[1].label)).toBeTruthy()
    expect(within(resume).getByText(`1 of ${ALL.length} read`)).toBeTruthy()
    expect(resume.querySelector('a').getAttribute('href')).toBe(
      `/lesson/${TRACKS[0].lessons[1].id}`
    )
  })

  it('keeps the research track query string on the resume link', () => {
    // The research track opens through `?level=research`; a bare /lesson/ link
    // drops it and the lesson renders as though it were a quiz track.
    const upTo = TRACKS.slice(0, 3).flatMap((t) => t.lessons.map((l) => l.id))
    const { container } = draw(upTo)
    const href = container.querySelector('.cmap-resume a').getAttribute('href')
    expect(href).toBe(`/lesson/${TRACKS[3].lessons[0].id}?level=research`)
  })

  it('reports the same progress in the rail as in the meters', () => {
    const half = ALL.slice(0, 7)
    const { container } = draw(half)
    const meters = [...container.querySelectorAll('[role="progressbar"]')]
    const summed = meters.reduce((n, m) => n + Number(m.getAttribute('aria-valuenow')), 0)
    expect(summed).toBe(half.length)
    expect(screen.getByText(`${half.length} of ${ALL.length} read`)).toBeTruthy()
  })
})
