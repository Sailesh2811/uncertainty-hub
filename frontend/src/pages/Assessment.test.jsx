/**
 * @vitest-environment jsdom
 *
 * The Assessment page's left panel: the directories the ticket asked for, in
 * its order (practice first, proctored exams and project submissions below),
 * and the one server list of contests split by the proctored flag.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const api = vi.hoisted(() => ({ fetchMyContests: vi.fn() }))
vi.mock('../lib/contests.js', async (importOriginal) => ({ ...(await importOriginal()), ...api }))
vi.mock('../lib/assessment/attempts.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchAssessmentAttempts: vi.fn().mockResolvedValue([]),
  fetchChallengeAttempts: vi.fn().mockResolvedValue([]),
}))
vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => ({ id: 'u-1' }) }))
// The uploads half owns this component and its own tests; here it only has
// to be what ?mode=projects mounts, whichever version of it is in the tree.
vi.mock('../components/assessment/ProjectSubmissions.jsx', () => ({
  default: () => <div data-testid="project-submissions" />,
}))

const { default: Assessment } = await import('./Assessment.jsx')
const { SECTIONS } = await import('../lib/assessment/sections.js')

const soon = new Date(Date.now() + 3_600_000).toISOString()
const past = new Date(Date.now() - 60_000).toISOString()
const contest = (id, title, proctored) => ({
  id, slug: id, title, proctored, visibility: 'invite', status: 'live', phase: 'open',
  started_at: past, ends_at: soon, duration_minutes: 30, session: { status: 'none' },
})

function mount(path) {
  return render(<MemoryRouter initialEntries={[path]}><Assessment /></MemoryRouter>)
}

beforeEach(() => {
  api.fetchMyContests.mockResolvedValue({
    contests: [contest('cup', 'Spring Cup', false), contest('midterm', 'Midterm exam', true)],
  })
})
afterEach(cleanup)

describe('Assessment left panel', () => {
  it('lists the directories in order, practice first', () => {
    expect(SECTIONS.map(s => s.title)).toEqual(['Practice', 'Proctored', 'Projects'])
    mount('/assessment')
    const nav = screen.getByRole('navigation', { name: /assessment sections/i })
    const links = within(nav).getAllByRole('link').map(a => a.textContent.replace(/\d+( live)?$/, '').trim())
    expect(links).toEqual(['Tests', 'Challenges', 'Contests', 'Proctored exams', 'Project submissions'])
    expect(within(nav).getByRole('link', { name: /^tests/i }).getAttribute('aria-current')).toBe('page')
  })

  it('shows proctored exams only under Proctored exams, and contests only under Contests', async () => {
    mount('/assessment?mode=exams')
    expect(await screen.findByText('Midterm exam')).toBeTruthy()
    expect(screen.queryByText('Spring Cup')).toBeNull()
    cleanup()

    mount('/assessment?mode=contests')
    expect(await screen.findByText('Spring Cup')).toBeTruthy()
    expect(screen.queryByText('Midterm exam')).toBeNull()
  })

  it('mounts the project submissions section under Projects', async () => {
    mount('/assessment?mode=projects')
    expect(await screen.findByTestId('project-submissions')).toBeTruthy()
    const nav = screen.getByRole('navigation', { name: /assessment sections/i })
    expect(within(nav).getByRole('link', { name: /project submissions/i }).getAttribute('aria-current')).toBe('page')
  })
})
