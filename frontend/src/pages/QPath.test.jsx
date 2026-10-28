/**
 * @vitest-environment jsdom
 *
 * Q-Path, the page. `qpath.test.js` pins the chain itself and the rule that
 * decides each node's state; this pins that the page draws that rule: one
 * node billed with the only button on the screen, finished work struck,
 * everything further down dimmed but still a link, and a read that failed
 * said out loud rather than passed off as "not attempted".
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CHECKPOINTS, PATH_LENGTH, PATH_NODES, REQUIRED_LENGTH } from '../lib/qpath.js'

const state = vi.hoisted(() => ({
  user: { id: 'u1' },
  completed: new Set(),
  tests: [],
  challenges: [],
  attemptsFail: null,
  projects: [],
  ent: { all_access: true },
  entError: null,
  opens: () => true,
}))

vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => state.user }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  getCompletedLessons: () => state.completed,
  getProgressDB: () => Promise.resolve(state.completed),
}))
vi.mock('../lib/entitlements.js', () => ({
  useEntitlements: () => ({ ent: state.ent, error: state.entError, retry: () => {} }),
  opensLesson: (_ent, key) => state.opens('lesson', key),
  opensProject: (_ent, key) => state.opens('project', key),
  opensLab: (_ent, key) => state.opens('lab', key),
}))
vi.mock('../lib/assessment/attempts.js', async (orig) => ({
  ...(await orig()),
  fetchAssessmentAttempts: () =>
    (state.attemptsFail ? Promise.reject(new Error(state.attemptsFail)) : Promise.resolve(state.tests)),
  fetchChallengeAttempts: () =>
    (state.attemptsFail ? Promise.reject(new Error(state.attemptsFail)) : Promise.resolve(state.challenges)),
}))
vi.mock('../lib/engagement.js', () => ({ getProjectProgress: () => Promise.resolve(state.projects) }))
vi.mock('../lib/smoothScroll.js', () => ({ getLenis: () => null }))

const { default: QPath } = await import('./QPath.jsx')

async function draw(over = {}) {
  Object.assign(state, {
    user: { id: 'u1' },
    completed: new Set(),
    tests: [],
    challenges: [],
    attemptsFail: null,
    projects: [],
    ent: { all_access: true },
    entError: null,
    opens: () => true,
    ...over,
  })
  if (Array.isArray(state.completed)) state.completed = new Set(state.completed)
  const view = render(
    <MemoryRouter initialEntries={['/path']}>
      <QPath />
    </MemoryRouter>,
  )
  await act(async () => {})
  return view
}

const nodes = (c) => [...c.querySelectorAll('.qp-node')]
const current = (c) => c.querySelector('.qp-node.is-current')
const text = (el) => el?.textContent.replace(/\s+/g, ' ').trim() ?? null

/** Every lesson of the first checkpoint, so the second one can be reached. */
const FIRST = CHECKPOINTS[0]
const firstLessons = FIRST.nodes.filter((n) => n.kind === 'lesson').map((n) => n.key)

/**
 * Records in which every required node *before* `node` is finished, so `node`
 * is the one the page bills.
 *
 * Derived from the chain rather than written out, because which checkpoint a
 * given kind first appears in is not this page's business and does move: when
 * Course 0 (the maths toolkit) was added in front of Foundations, a fixture
 * that assumed "finish checkpoint one and the first practice test is next"
 * started pointing at a capstone instead.
 *
 * These are the API's own row shapes, not the summarised maps, because that
 * is what the mocked reads hand back and what the page reduces itself.
 */
function upTo(node) {
  const before = PATH_NODES.slice(0, node.index).filter((n) => !n.optional)
  const of = (kind) => before.filter((n) => n.kind === kind)
  return {
    completed: of('lesson').map((n) => n.key),
    tests: of('test').map((n) => ({ test_id: n.key, score: 9, total: 9, passed: true })),
    challenges: of('challenge').map((n) => ({
      challenge_type: n.key.split(':')[0], challenge_id: n.key.split(':')[1], passed: true,
    })),
    projects: of('project').map((n) => ({ project_slug: n.key, status: 'completed' })),
  }
}

beforeEach(cleanup)

describe('Q-Path', () => {
  it('waits for the server before drawing a path', () => {
    state.user = { id: 'u1' }
    state.completed = new Set()
    const { container } = render(
      <MemoryRouter initialEntries={['/path']}>
        <QPath />
      </MemoryRouter>,
    )
    // Drawing from an empty set would bill lesson one at someone on lesson 20.
    expect(container.querySelector('.qp-chain')).toBeNull()
    expect(container.querySelector('.status-message.is-loading')).toBeTruthy()
  })

  it('draws every node of the chain, once', async () => {
    const { container } = await draw()
    expect(nodes(container)).toHaveLength(PATH_LENGTH)
    expect(container.querySelectorAll('.qp-cp')).toHaveLength(CHECKPOINTS.length)
  })

  it('bills the first node on a fresh account, with the only button on the page', async () => {
    const { container } = await draw()
    const here = current(container)
    expect(text(here)).toContain('You are here')
    expect(text(here)).toContain(PATH_NODES[0].label)
    expect(container.querySelectorAll('.qp-node.is-current')).toHaveLength(1)
    const go = container.querySelectorAll('.qp-go')
    expect(go).toHaveLength(1)
    expect(go[0].getAttribute('href')).toBe(PATH_NODES[0].href)
    expect(text(go[0])).toBe('Read the lesson')
  })

  it('strikes finished work and says so to a screen reader', async () => {
    const { container } = await draw({ completed: [PATH_NODES[0].key] })
    const first = nodes(container)[0]
    expect(first.className).toContain('is-done')
    expect(first.querySelector('.sr-only').textContent).toContain('completed')
    // And the billing has moved on.
    expect(text(current(container))).toContain(PATH_NODES[1].label)
  })

  it('counts what is done against what can be finished', async () => {
    const { container } = await draw({ completed: firstLessons.slice(0, 2) })
    expect(text(container.querySelector('.qp-stand-count')))
      .toContain(`2 of ${REQUIRED_LENGTH} done`)
  })

  it('dims what is further down the path and still links to it', async () => {
    const { container } = await draw()
    const ahead = nodes(container)[4]
    expect(ahead.className).toContain('is-ahead')
    const link = ahead.querySelector('.qp-node-link')
    expect(link.getAttribute('href')).toBe(PATH_NODES[4].href)
    expect(text(ahead)).toContain('Further down the path')
  })

  it('reads a pass, not an attempt, as a check cleared', async () => {
    const test = PATH_NODES.find((n) => n.kind === 'test')
    const reached = upTo(test)
    const attempt = (p) => [...reached.tests, { test_id: test.key, score: 2, total: 9, passed: p }]

    // Attempted and failed is not finished: it is still the billed node.
    const tried = await draw({ ...reached, tests: attempt(false) })
    expect(text(current(tried.container))).toContain(test.label)

    cleanup()
    const passed = await draw({ ...reached, tests: attempt(true) })
    const node = nodes(passed.container).find((n) => text(n).includes(test.label))
    expect(node.className).toContain('is-done')
    expect(node.querySelector('.sr-only').textContent).toContain('passed')
  })

  it('says a practice read failed rather than drawing every check unattempted', async () => {
    const { container } = await draw({ attemptsFail: 'Could not load your test results.' })
    const alert = container.querySelector('.status-message.is-error')
    expect(text(alert)).toContain('could not read your practice results')
    // The path still draws: a derived record that failed loses nothing.
    expect(nodes(container)).toHaveLength(PATH_LENGTH)
  })

  it('marks a node the plan does not open, and still lets it be opened', async () => {
    const locked = PATH_NODES[2]
    const { container } = await draw({
      opens: (kind, key) => !(kind === locked.kind && key === locked.key),
    })
    const node = nodes(container)[2]
    expect(node.className).toContain('is-locked')
    expect(text(node)).toContain('Locked on your plan')
    expect(node.querySelector('.qp-node-link').getAttribute('href')).toBe(locked.href)
  })

  it('still bills the next step when it is the one thing the plan does not open', async () => {
    // The failure this pins: locked used to overrule current, so a reader
    // whose next lesson was behind the paywall got a dimmed row, no button
    // and no sentence. The path looked like it had simply ended.
    const first = PATH_NODES[0]
    const { container } = await draw({
      opens: (kind, key) => !(kind === first.kind && key === first.key),
    })
    const here = container.querySelector('.qp-node.is-here')
    expect(here).toBeTruthy()
    expect(here.className).toContain('is-locked')
    expect(text(here)).toContain('locked on your plan')
    const go = container.querySelector('.qp-go')
    expect(text(go)).toBe('See what unlocks it')
    expect(go.getAttribute('href')).toBe(first.href)
  })

  it('locks nothing while the plan has not answered', async () => {
    const { container } = await draw({ ent: null })
    expect(container.querySelector('.qp-node.is-locked')).toBeNull()
    expect(current(container)).toBeTruthy()
  })

  it('offers the course certificate only once a checkpoint is clear', async () => {
    const { container } = await draw()
    expect(container.querySelector('.qp-cert')).toBeNull()

    cleanup()
    const required = FIRST.nodes.filter((n) => !n.optional)
    const done = await draw({
      completed: required.filter((n) => n.kind === 'lesson').map((n) => n.key),
      tests: required.filter((n) => n.kind === 'test').map((n) => ({ test_id: n.key, passed: true })),
      challenges: required.filter((n) => n.kind === 'challenge').map((n) => ({
        challenge_id: n.key.split(':')[1], challenge_type: n.key.split(':')[0], passed: true,
      })),
      projects: required.filter((n) => n.kind === 'project').map((n) => ({
        project_slug: n.key, status: 'completed',
      })),
    })
    const cert = done.container.querySelector('.qp-cert')
    expect(cert.getAttribute('href')).toBe(FIRST.certificateHref)
    expect(done.container.querySelector('.qp-cp').className).toContain('is-complete')
  })

  it('says which checkpoint has no practice test rather than leaving a hole', async () => {
    const { container } = await draw()
    const gaps = [...container.querySelectorAll('.qp-cp-gap')]
    const without = CHECKPOINTS.filter((c) => !c.nodes.some((n) => n.kind === 'test'))
    expect(gaps).toHaveLength(without.length)
    for (const gap of gaps) expect(text(gap)).toContain('No practice test')
  })

  it('tells the reader they have finished once nothing is left', async () => {
    const all = PATH_NODES.filter((n) => !n.optional)
    const { container } = await draw({
      completed: all.filter((n) => n.kind === 'lesson').map((n) => n.key),
      tests: all.filter((n) => n.kind === 'test').map((n) => ({ test_id: n.key, passed: true })),
      challenges: all.filter((n) => n.kind === 'challenge').map((n) => ({
        challenge_id: n.key.split(':')[1], challenge_type: n.key.split(':')[0], passed: true,
      })),
      projects: all.filter((n) => n.kind === 'project').map((n) => ({
        project_slug: n.key, status: 'completed',
      })),
    })
    expect(current(container)).toBeNull()
    expect(text(container.querySelector('.qp-stand-count'))).toContain('You have finished the path')
    expect(container.querySelector('.qp-stand a').getAttribute('href')).toBe('/certificate')
  })
})
