/**
 * @vitest-environment jsdom
 *
 * The projects catalogue: each card names the paper it reproduces, says when
 * it caps a course on /learn, and, signed in, shows how far the reader got.
 * The roster itself is held to the backend by check:schema and to the search
 * copy by seo.test.js; this pins what the cards say.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, cleanup, act, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { COURSES } from '../lib/courses.js'

const state = vi.hoisted(() => ({ user: null, rows: [] }))

vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => state.user }))
vi.mock('../lib/engagement.js', () => ({ getProjectProgress: () => Promise.resolve(state.rows) }))

const { default: Projects } = await import('./Projects.jsx')

async function draw({ user = null, rows = [] } = {}) {
  state.user = user
  state.rows = rows
  const view = render(
    <MemoryRouter>
      <Projects />
    </MemoryRouter>
  )
  await act(async () => {})
  return view
}

const card = (c, slug) => c.querySelector(`a.practical-card[href="/projects/${slug}"]`)

describe('Projects', () => {
  beforeEach(() => cleanup())

  it('lists 29 projects in four levels, with one h1', async () => {
    const { container } = await draw()
    expect(container.querySelectorAll('.practical-card')).toHaveLength(29)
    expect(container.querySelectorAll('.practicals-part')).toHaveLength(4)
    expect(container.querySelectorAll('h1')).toHaveLength(1)
  })

  it('filters to one level or the tools, and All brings everything back', async () => {
    const { container, getByRole } = await draw()
    const parts = () => container.querySelectorAll('.practicals-part').length
    const tools = () => container.querySelector('.shelf')
    expect(tools()).not.toBeNull()

    fireEvent.click(getByRole('button', { name: /^Beginner/ }))
    expect(parts()).toBe(1)
    expect(tools()).toBeNull()

    fireEvent.click(getByRole('button', { name: /^Tools/ }))
    expect(parts()).toBe(0)
    expect(tools()).not.toBeNull()

    fireEvent.click(getByRole('button', { name: 'All' }))
    expect(parts()).toBe(4)
    expect(container.querySelectorAll('.practical-card')).toHaveLength(29)
  })

  it('names the paper each project reproduces by authors and year', async () => {
    const { container } = await draw()
    const grover = card(container, 'grovers-search-unstructured-database')
    expect(grover.querySelector('.practical-paper-who').textContent).toBe('Grover, 1996')
    const vqe = card(container, 'vqe-ground-state-chemistry')
    expect(vqe.querySelector('.practical-paper-who').textContent).toBe('Peruzzo et al., 2014')
    expect(vqe.querySelector('.practical-paper-more').textContent).toBe(' and 1 more')
    // A paper title can itself contain "by"; it must not leak into the authors.
    for (const who of container.querySelectorAll('.practical-paper-who')) {
      expect(who.textContent).not.toMatch(/\bby\b/)
    }
  })

  it('marks the project that caps each course', async () => {
    const { container } = await draw()
    for (const course of COURSES.filter((c) => c.capstone)) {
      const bar = card(container, course.capstone).querySelector('.practical-bar')
      expect(bar.textContent).toContain(`Capstone of ${course.short}`)
    }
  })

  it('draws no progress for a signed-out reader', async () => {
    const { container } = await draw({ rows: [{ project_slug: 'bb84-quantum-key-distribution', status: 'completed' }] })
    expect(container.querySelector('.practical-card.is-done, .practical-card.is-started')).toBeNull()
  })

  it('shows a signed-in reader which projects are started and finished', async () => {
    const { container } = await draw({
      user: { id: 'u1' },
      rows: [
        { project_slug: 'bb84-quantum-key-distribution', status: 'completed', completed_steps: ['a', 'b'] },
        { project_slug: 'quantum-teleportation-protocol', status: 'in_progress', completed_steps: ['a', 'b', 'c'] },
      ],
    })
    const done = card(container, 'bb84-quantum-key-distribution')
    expect(done.className).toContain('is-done')
    expect(done.textContent).toContain('(complete)')
    expect(done.querySelector('.practical-open').textContent).toBe('Revisit ')
    const started = card(container, 'quantum-teleportation-protocol')
    expect(started.className).toContain('is-started')
    expect(started.querySelector('.practical-state').textContent).toBe('In progress · 3 steps')
    expect(container.querySelector('#level-beginner .practicals-part-number').textContent).toContain('1 complete')
  })

  it('bills one next project: the one in progress, else the first not finished', async () => {
    let { container } = await draw({
      user: { id: 'u1' },
      rows: [
        { project_slug: 'quantum-teleportation-protocol', status: 'in_progress', completed_steps: ['guide-0'] },
        { project_slug: 'quantum-random-number-generator', status: 'completed', completed_steps: [] },
      ],
    })
    let go = container.querySelectorAll('.practicals-next-go')
    expect(go).toHaveLength(1)
    expect(go[0].getAttribute('href')).toBe('/projects/quantum-teleportation-protocol')
    expect(go[0].textContent).toContain('Continue')

    cleanup()
    ;({ container } = await draw({
      user: { id: 'u1' },
      rows: [{ project_slug: 'quantum-random-number-generator', status: 'completed', completed_steps: [] }],
    }))
    go = container.querySelector('.practicals-next-go')
    expect(go.getAttribute('href')).toBe('/projects/bell-state-entanglement-chsh')
    expect(go.textContent).toContain('Start')
  })

  it('renders no em or en dash', async () => {
    const { container } = await draw()
    expect(container.textContent).not.toMatch(/[—–]/)
  })
})
