/**
 * @vitest-environment jsdom
 *
 * The record page reads seven independent sources, each with its own fallback,
 * and renders whatever came back. That is exactly the shape a unit test cannot
 * reach and a mount test can: the failure mode is not a wrong number, it is a
 * panel that throws because one source answered null while another answered a
 * row, and no page in the suite mounts this one otherwise.
 *
 * Two states are pinned here because they are the two that break: a fresh
 * account, where every source is empty and the page must still say what to
 * open, and a working account with the stats view unreachable, where every
 * derived figure has to fall back to what the page can count for itself.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { AuthUserContext } from '../lib/authContext.js'
import { TRACKS } from '../lib/lessons.js'

// The roster grows; the assertion should not have to be edited when it does.
const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0)

vi.mock('../lib/auth.js', () => ({
  getProfile: vi.fn(async () => ({ full_name: 'Ada Lovelace', created_at: '2026-01-04T00:00:00Z' })),
  updateProfile: vi.fn(),
  MAX_INTERESTS: 6,
  MAX_INTEREST_LENGTH: 30,
  normalizeInterests: (xs) => xs,
}))

const progress = { completions: [], scores: [] }
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  getCompletionsDB: vi.fn(async () => progress.completions),
  getQuizScoresDB: vi.fn(async () => progress.scores),
}))

const activity = { days: [] }
vi.mock('../lib/activity.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getActivityDays: vi.fn(async () => activity.days),
}))

const engagement = { stats: null, badges: [], projects: [] }
vi.mock('../lib/engagement.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getStats: vi.fn(async () => engagement.stats),
  getAchievements: vi.fn(async () => engagement.badges),
  getProjectProgress: vi.fn(async () => engagement.projects),
  syncAchievements: vi.fn(async () => []),
}))

const { default: Dashboard } = await import('./Dashboard.jsx')

const USER = { name: 'Ada', email: 'ada@example.com', initials: 'AL', avatar: null }

function mount() {
  return render(
    <MemoryRouter>
      <AuthUserContext.Provider value={USER}>
        <Dashboard />
      </AuthUserContext.Provider>
    </MemoryRouter>,
  )
}

// The suite does not configure a global cleanup, so without this the second
// mount finds the first one still in the document and every query is ambiguous.
afterEach(cleanup)

beforeEach(() => {
  progress.completions = []
  progress.scores = []
  activity.days = []
  engagement.stats = null
  engagement.badges = []
  engagement.projects = []
})

describe('Dashboard', () => {
  it('renders a fresh account without a single source of data', async () => {
    mount()

    expect(await screen.findByText('Ada Lovelace')).toBeTruthy()
    // Rank 1 with no XP: the ladder has to start somewhere, and a blank rank
    // block reads as a failed load.
    expect(screen.getByText('Observer')).toBeTruthy()
    // The point of the page for a new account: one thing to open. The title
    // also appears as a chip in the track below, so the resume bar is the
    // scope, not the page.
    const resume = document.querySelector('.record-resume')
    expect(within(resume).getByText('Start here')).toBeTruthy()
    expect(within(resume).getByText('Qubits and Quantum States')).toBeTruthy()
    expect(within(resume).getByRole('link').getAttribute('href'))
      .toBe('/lesson/qubits_states')
  })

  it('shows every badge in the catalogue, locked, before any is earned', async () => {
    mount()
    await screen.findByText('Ada Lovelace')

    const wall = document.querySelector('.record-badges')
    expect(within(wall).getByText('First light')).toBeTruthy()
    expect(within(wall).getByText('Complete one lesson.')).toBeTruthy()
    expect(wall.querySelectorAll('.record-badge.is-earned')).toHaveLength(0)
  })

  it('falls back to its own counts when the stats view is unreachable', async () => {
    progress.completions = [
      { lesson_id: 'qubits_states', completed_at: '2026-02-01T10:00:00Z' },
      { lesson_id: 'single_gates', completed_at: '2026-02-02T10:00:00Z' },
    ]
    activity.days = ['2026-02-01', '2026-02-02']
    mount()

    await screen.findByText('Ada Lovelace')
    // 2 of every lesson in the roster, and 100 XP a lesson is the one term of the formula the
    // page can see for itself.
    const figures = document.querySelector('.record-figures')
    expect(within(figures).getByText('200')).toBeTruthy()
    expect(screen.getByText(new RegExp(`2 of ${TOTAL_LESSONS} lessons complete`))).toBeTruthy()
    // The next unread lesson, not the first in the roster.
    const resume = document.querySelector('.record-resume')
    expect(within(resume).getByText('Superposition')).toBeTruthy()
    expect(within(resume).getByText('Pick up where you left off')).toBeTruthy()
  })

  it('prefers the stats view over what it can count itself', async () => {
    progress.completions = [{ lesson_id: 'qubits_states', completed_at: '2026-02-01T10:00:00Z' }]
    engagement.stats = {
      xp: 1850, current_streak: 9, longest_streak: 12,
      projects_completed: 3, projects_in_progress: 2, notes_count: 7,
    }
    engagement.badges = [{ achievement_key: 'first-lesson', earned_at: '2026-02-01T10:00:00Z' }]
    mount()

    await screen.findByText('Ada Lovelace')
    const figures = document.querySelector('.record-figures')
    expect(within(figures).getByText('1,850')).toBeTruthy()  // not 100
    expect(screen.getByText('Engineer')).toBeTruthy()
    expect(within(figures).getByText('9')).toBeTruthy()      // streak, from the view
    expect(within(figures).getByText('7')).toBeTruthy()      // notes
    expect(document.querySelectorAll('.record-badge.is-earned')).toHaveLength(1)
  })

  it('renders knowledge checks and offers a retry only below the pass mark', async () => {
    progress.scores = [
      { lesson_id: 'qubits_states', score: 5, total: 5, submitted_at: '2026-02-02T10:00:00Z' },
      { lesson_id: 'single_gates', score: 1, total: 5, submitted_at: '2026-02-03T10:00:00Z' },
    ]
    mount()

    await screen.findByText('Ada Lovelace')
    expect(screen.getByText('5/5 · 100%')).toBeTruthy()
    expect(screen.getByText('1/5 · 20%')).toBeTruthy()
    const retries = screen.getAllByRole('link', { name: /Retry/ })
    expect(retries).toHaveLength(1)
    expect(retries[0].getAttribute('href')).toBe('/lesson/single_gates')
  })
})
