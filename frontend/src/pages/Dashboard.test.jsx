/**
 * @vitest-environment jsdom
 *
 * The record page reads seven independent sources, each with its own fallback,
 * and renders whatever came back. That is exactly the shape a unit test cannot
 * reach and a mount test can: the failure mode is not a wrong number, it is a
 * panel that throws because one source answered null while another answered a
 * row, and no page in the suite mounts this one otherwise.
 *
 * Sources land one by one (only completions gate the page), so every test
 * waits for the record to settle before reading a figure; one test holds a
 * source open to pin that Continue does not wait for it.
 *
 * Two states are pinned here because they are the two that break: a fresh
 * account, where every source is empty and the page must still say what to
 * open, and a working account with the stats view unreachable, where every
 * derived figure has to fall back to what the page can count for itself.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, within, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { AuthUserContext } from '../lib/authContext.js'
import { TRACKS } from '../lib/lessons.js'

// The roster grows; the assertion should not have to be edited when it does.
const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0)

const profileState = { fail: false, plan: 'free', planUntil: null }
vi.mock('../lib/auth.js', () => ({
  getProfile: vi.fn(async () => {
    if (profileState.fail) throw new Error('Network Error')
    return {
      full_name: 'Ada Lovelace', created_at: '2026-01-04T00:00:00Z', bio: 'Stored bio',
      plan: profileState.plan, plan_until: profileState.planUntil,
    }
  }),
  updateProfile: vi.fn(),
  MAX_INTERESTS: 6,
  MAX_INTEREST_LENGTH: 30,
  normalizeInterests: (xs) => xs,
}))

const creditState = { fail: false }
vi.mock('../lib/credits.js', () => ({
  getCredits: vi.fn(async () => {
    if (creditState.fail) throw new Error('Network Error')
    return { balance: 120, perks: [], ledger: [] }
  }),
}))

// The paywall's answer for Continue. Null is "still loading", which opens
// everything, as the page does before the plan arrives.
const entState = { ent: null }
vi.mock('../lib/entitlements.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useEntitlements: () => ({ ent: entState.ent, error: null }),
}))

const dueState = { count: null }
vi.mock('../lib/reviewDue.js', () => ({
  getDueCount: () => dueState.count,
  loadDueCount: vi.fn(async () => dueState.count),
  subscribeDueCount: () => () => {},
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

const engagement = { stats: null, badges: [], projects: [], statsHang: false, awarded: [], afterSync: null }
vi.mock('../lib/engagement.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getStats: vi.fn(() => (engagement.statsHang ? new Promise(() => {}) : Promise.resolve(engagement.stats))),
  getAchievements: vi.fn(async () => engagement.badges),
  loadProjectProgress: vi.fn(async () => engagement.projects),
  // A sync that awards something swaps in the post-award list, as the server would.
  syncAchievements: vi.fn(async () => {
    if (engagement.afterSync) engagement.badges = engagement.afterSync
    return engagement.awarded
  }),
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

/** Wait until the name is drawn and no section is still loading. */
async function settled(name = 'Ada Lovelace') {
  await screen.findByText(name)
  await waitFor(() => expect(screen.queryAllByText(/^(Loading|Working out)/)).toHaveLength(0))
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
  engagement.statsHang = false
  engagement.awarded = []
  engagement.afterSync = null
  profileState.fail = false
  profileState.plan = 'free'
  profileState.planUntil = null
  creditState.fail = false
  entState.ent = null
  dueState.count = null
})

describe('Dashboard', () => {
  it('renders a fresh account without a single source of data', async () => {
    mount()

    await settled()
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
    await settled()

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

    await settled()
    // 2 of every lesson in the roster, and 100 XP a lesson is the one term of the formula the
    // page can see for itself.
    expect(document.querySelector('.record-rank-xp').textContent).toMatch(/^200 XP/)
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

    await settled()
    expect(document.querySelector('.record-rank-xp').textContent).toMatch(/^1,850 XP/) // not 100
    expect(screen.getByText('Engineer')).toBeTruthy()
    expect(screen.getByText('9 day streak')).toBeTruthy()    // streak, from the view
    const figures = document.querySelector('.record-figures')
    expect(within(figures).getByText('7')).toBeTruthy()      // notes
    expect(within(figures).getByText('3')).toBeTruthy()      // projects done
    expect(document.querySelectorAll('.record-badge.is-earned')).toHaveLength(1)
    expect(screen.queryByText(/did not load/)).toBeNull()
  })

  it('never states a zero for a source that failed to load', async () => {
    // Every failable source fails: the page must say so, not look like a
    // brand new account.
    progress.scores = null
    engagement.stats = null
    engagement.badges = null
    engagement.projects = null
    creditState.fail = true
    mount()

    await settled()
    expect(screen.getByText(/Some of your record did not load/)).toBeTruthy()

    const figures = document.querySelector('.record-figures')
    expect(within(figures).getAllByText('Could not load')).toHaveLength(3)
    expect(within(figures).queryByText('0')).toBeNull()
    expect(within(figures).queryByText('Notebook is empty')).toBeNull()

    expect(screen.queryByText(/0 of \d+ earned/)).toBeNull()
    expect(screen.getByText(/Your badges did not load/)).toBeTruthy()
    // The checks section stays, with an error, instead of vanishing.
    expect(screen.getByText(/knowledge check scores did not load/)).toBeTruthy()
  })

  it('does not offer to edit a profile that failed to load', async () => {
    // An editor opened on an empty bio would overwrite the stored one on Save.
    profileState.fail = true
    mount()

    await settled('Ada')
    expect(screen.getByText(/Your profile did not load/)).toBeTruthy()
    const profile = document.querySelector('.record-profile')
    expect(within(profile).queryByRole('button', { name: /Edit|Add/ })).toBeNull()
    expect(within(profile).getByRole('button', { name: /Try again/ })).toBeTruthy()
  })

  it('offers the stored bio when the profile loaded', async () => {
    mount()
    await settled()
    expect(screen.getByText('Stored bio')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Edit your bio/ })).toBeTruthy()
  })

  it('names the plan the profile carries, and offers Pro only when the paywall is on', async () => {
    mount()
    await settled()
    expect(screen.getByText('Free plan')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'See Pro' })).toBeNull()
    cleanup()

    entState.ent = { paywall: true, pro: false, all_access: false, unlocks: {} }
    mount()
    await settled()
    expect(screen.getByText('Free plan')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'See Pro' }).getAttribute('href')).toBe('/pricing')
  })

  it('shows Pro with the end of the paid period, and a lapsed period as free', async () => {
    profileState.plan = 'pro'
    profileState.planUntil = new Date(Date.now() + 20 * 86400e3).toISOString()
    mount()
    await settled()
    expect(screen.getByText('Pro')).toBeTruthy()
    expect(screen.getByText(/^until /)).toBeTruthy()
    expect(screen.queryByText('Free plan')).toBeNull()
    cleanup()

    // The column still says 'pro' after the period ends (there is no timer
    // in the database), so the page applies the lapse rule itself.
    profileState.planUntil = new Date(Date.now() - 86400e3).toISOString()
    mount()
    await settled()
    expect(screen.getByText('Free plan')).toBeTruthy()
    expect(screen.queryByText('Pro')).toBeNull()
  })

  it('draws no plan at all when the profile failed to load', async () => {
    profileState.fail = true
    mount()
    await settled('Ada')
    expect(screen.queryByText('Free plan')).toBeNull()
    expect(screen.queryByText('Pro')).toBeNull()
  })

  it('does not send Continue into the paywall once the free lessons are done', async () => {
    progress.completions = [
      { lesson_id: 'qubits_states', completed_at: '2026-02-01T10:00:00Z' },
      { lesson_id: 'single_gates', completed_at: '2026-02-02T10:00:00Z' },
    ]
    entState.ent = { paywall: true, all_access: false, unlocks: {} }
    mount()

    await settled()
    const resume = document.querySelector('.record-resume')
    expect(within(resume).getByText('You have finished the free lessons')).toBeTruthy()
    // To Learn, whose next step opens the locked course where Unlock is.
    expect(within(resume).getByRole('link').getAttribute('href')).toBe('/learn')
  })

  it('shows today\'s review under the band only when something is due', async () => {
    dueState.count = 3
    mount()
    await settled()
    expect(screen.getByText('3 review questions due today.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start review' })).toBeTruthy()
  })

  it('renders knowledge checks and offers a retry only below the pass mark', async () => {
    progress.scores = [
      { lesson_id: 'qubits_states', score: 5, total: 5, submitted_at: '2026-02-02T10:00:00Z' },
      { lesson_id: 'single_gates', score: 1, total: 5, submitted_at: '2026-02-03T10:00:00Z' },
    ]
    mount()

    await settled()
    expect(screen.getByText('5/5 · 100%')).toBeTruthy()
    expect(screen.getByText('1/5 · 20%')).toBeTruthy()
    const retries = screen.getAllByRole('link', { name: /Retry/ })
    expect(retries).toHaveLength(1)
    expect(retries[0].getAttribute('href')).toBe('/lesson/single_gates')
  })

  it('draws Continue before a slow source answers', async () => {
    engagement.statsHang = true
    mount()
    await screen.findByText('Ada Lovelace')
    const resume = document.querySelector('.record-resume')
    expect(within(resume).getByRole('link').getAttribute('href')).toBe('/lesson/qubits_states')
    expect(screen.getByText('Working out your rank.')).toBeTruthy()
    const figures = document.querySelector('.record-figures')
    expect(within(figures).getAllByText('Loading').length).toBeGreaterThan(0)
    expect(within(figures).queryByText('Could not load')).toBeNull()
  })

  it('re-reads the badges when the sync awards one, and keeps the hint beside the date', async () => {
    engagement.awarded = ['first-lesson']
    engagement.afterSync = [{ achievement_key: 'first-lesson', earned_at: '2026-02-01T10:00:00Z' }]
    mount()
    await settled()
    await waitFor(() => expect(document.querySelectorAll('.record-badge.is-earned')).toHaveLength(1))
    const earned = document.querySelector('.record-badge.is-earned')
    expect(within(earned).getByText(/Complete one lesson\./)).toBeTruthy()
    expect(within(earned).getByText(/^Earned /)).toBeTruthy()
  })

  it('calls the review Daily Five in the rail', async () => {
    mount()
    await settled()
    expect(screen.getByRole('button', { name: 'Daily Five' })).toBeTruthy()
  })
})
