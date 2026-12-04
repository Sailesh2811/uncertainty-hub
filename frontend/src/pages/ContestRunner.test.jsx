/**
 * @vitest-environment jsdom
 *
 * Mounts the contest runner against a stubbed API, once per screen. Nothing
 * else in the suite renders it, so this is what catches a bad import or a
 * question component that assumes a practice-only field (an answer key) is
 * present. A contest question arrives with every answer field stripped, and a
 * component that reads `item.expectedOutput.trim()` would crash only here.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value }) => <textarea data-testid="editor" defaultValue={value} />,
}))

// The circuit composer and state dock draw SVG/canvas that jsdom cannot lay
// out. They are covered by their own suites; here they only need to mount.
vi.mock('../components/circuit/VizDock.jsx', () => ({ default: () => <div data-testid="vizdock" /> }))
vi.mock('../components/assessment/questions/CircuitQuestion.jsx', () => ({
  default: () => <div data-testid="circuit-question" />,
}))

const api = vi.hoisted(() => ({
  fetchContest: vi.fn(),
  resumeContest: vi.fn(),
  startContest: vi.fn(),
  saveContestAnswers: vi.fn(),
  submitContest: vi.fn(),
  fetchLeaderboard: vi.fn(),
  reportProctorEvent: vi.fn(),
}))

vi.mock('../lib/contests.js', async (importOriginal) => ({
  ...(await importOriginal()),
  ...api,
}))

const { default: ContestRunner } = await import('./ContestRunner.jsx')

const CONTEST = {
  id: 'c-1',
  slug: 'spring-cup',
  title: 'Spring Cup',
  description: 'Round one.',
  duration_minutes: 30,
  question_count: null,
  pass_mark: 0.7,
  status: 'live',
  phase: 'open',
  started_at: new Date(Date.now() - 60_000).toISOString(),
  ends_at: new Date(Date.now() + 3_600_000).toISOString(),
  results_released_at: null,
}

// Exactly what the server sends: no correctOptionId, expectedOutput, target,
// explanation or option `state`.
const QUESTIONS = [
  { type: 'mcq', id: 'q1', prompt: 'Pick one', options: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] },
  { type: 'code', id: 'q2', prompt: 'Print it', starterCode: 'print()\n' },
  { type: 'circuit', id: 'q3', prompt: 'Build it', numQubits: 2, par: 2 },
]

function mount() {
  return render(
    <MemoryRouter initialEntries={['/assessment/contest/spring-cup']}>
      <Routes>
        <Route path="/assessment/contest/:slug" element={<ContestRunner />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  Object.values(api).forEach(fn => fn.mockReset())
  sessionStorage.clear()
  window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(cleanup)

describe('ContestRunner', () => {
  it('shows the briefing and a Start button while the contest is open', async () => {
    api.fetchContest.mockResolvedValue({ ...CONTEST, session: { status: 'none' } })
    mount()
    expect(await screen.findByText('Spring Cup')).toBeTruthy()
    expect(screen.getByRole('button', { name: /start the contest/i })).toBeTruthy()
  })

  it('refuses entry with a plain sentence when the server says not invited', async () => {
    api.fetchContest.mockRejectedValue(Object.assign(
      new Error('No contest here, or you are not on its list.'), { status: 404 },
    ))
    mount()
    expect(await screen.findByText(/not open to you/i)).toBeTruthy()
    expect(screen.getByText(/not on its list/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /try again/i })).toBeNull()
  })

  it('tells a network failure apart from a refusal, and offers a retry', async () => {
    api.fetchContest.mockRejectedValueOnce(new Error('You are offline. Reconnect and try again.'))
    api.fetchContest.mockResolvedValueOnce({ ...CONTEST, session: { status: 'none' } })
    mount()
    expect(await screen.findByText(/could not load the contest/i)).toBeTruthy()
    expect(screen.queryByText(/not open to you/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('button', { name: /start the contest/i })).toBeTruthy()
  })

  it('renders every question type from a stripped paper without an answer key', async () => {
    api.fetchContest.mockResolvedValue({ ...CONTEST, session: { status: 'none' } })
    api.startContest.mockResolvedValue({
      contest: CONTEST,
      session: { status: 'active' },
      questions: QUESTIONS,
      answers: {},
      seconds_remaining: 1800,
    })
    mount()
    fireEvent.click(await screen.findByRole('button', { name: /start the contest/i }))

    expect(await screen.findByRole('timer')).toBeTruthy()
    expect(screen.getByText('Alpha')).toBeTruthy()

    // jsdom drops the space inside the sr-only "Question " span; a browser
    // reads "Question 2, Code (not answered)".
    fireEvent.click(screen.getByRole('button', { name: /^question\s*2,/i }))
    expect(await screen.findByTestId('editor')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^question\s*3,/i }))
    expect(await screen.findByTestId('circuit-question')).toBeTruthy()
    expect(screen.getByTestId('vizdock')).toBeTruthy()
  })

  it('asks before submitting, and submits the answers on screen', async () => {
    api.fetchContest.mockResolvedValue({ ...CONTEST, session: { status: 'none' } })
    api.startContest.mockResolvedValue({
      contest: CONTEST, session: { status: 'active' }, questions: QUESTIONS, answers: {}, seconds_remaining: 1800,
    })
    api.submitContest.mockResolvedValue({ status: 'submitted', score: null, total: 3, results_released: false })
    mount()
    fireEvent.click(await screen.findByRole('button', { name: /start the contest/i }))
    fireEvent.click(await screen.findByText('Beta'))

    fireEvent.click(screen.getAllByRole('button', { name: /^submit$/i })[0])
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText(/2 unanswered/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /submit and lock/i }))
    await waitFor(() => expect(api.submitContest).toHaveBeenCalledWith('spring-cup', { q1: 'b' }))
    expect(await screen.findByText(/your answers are in/i)).toBeTruthy()
  })

  it('resumes straight into the paper on reload mid-contest', async () => {
    api.fetchContest.mockResolvedValue({
      ...CONTEST,
      session: { status: 'active', expires_at: new Date(Date.now() + 600_000).toISOString() },
    })
    api.resumeContest.mockResolvedValue({
      contest: CONTEST, session: { status: 'active' }, questions: QUESTIONS, answers: { q1: 'a' }, seconds_remaining: 600,
    })
    mount()
    expect(await screen.findByRole('timer')).toBeTruthy()
    expect(screen.getByText(/1 of 3 answered/)).toBeTruthy()
  })

  it('submits by itself when the clock reaches zero', async () => {
    api.fetchContest.mockResolvedValue({
      ...CONTEST,
      session: { status: 'active', expires_at: new Date(Date.now() + 1000).toISOString() },
    })
    api.resumeContest.mockResolvedValue({
      contest: CONTEST, session: { status: 'active' }, questions: QUESTIONS, answers: { q1: 'a' }, seconds_remaining: 0,
    })
    api.submitContest.mockResolvedValue({ status: 'submitted', total: 3, results_released: false })
    mount()
    await waitFor(() => expect(api.submitContest).toHaveBeenCalledTimes(1))
    expect(api.submitContest).toHaveBeenCalledWith('spring-cup', { q1: 'a' })
  })

  it('returns to the question and flags left before a reload', async () => {
    sessionStorage.setItem('qcb:contest-place:spring-cup', JSON.stringify({ index: 2, flagged: ['q1'] }))
    api.fetchContest.mockResolvedValue({
      ...CONTEST,
      session: { status: 'active', expires_at: new Date(Date.now() + 600_000).toISOString() },
    })
    api.resumeContest.mockResolvedValue({
      contest: CONTEST, session: { status: 'active' }, questions: QUESTIONS, answers: {}, seconds_remaining: 600,
    })
    mount()
    expect(await screen.findByRole('heading', { name: /question 3 of 3/i })).toBeTruthy()
    expect(screen.getByText(/0 answered, 1 flagged/)).toBeTruthy()
  })

  it('says so when closing an attempt that ran out while away fails', async () => {
    const expired = {
      ...CONTEST,
      session: { status: 'active', expires_at: new Date(Date.now() - 60_000).toISOString() },
    }
    api.fetchContest.mockResolvedValue(expired)
    api.resumeContest.mockResolvedValue({ answers: { q1: 'a' } })
    api.submitContest.mockRejectedValue(Object.assign(new Error('Network down.'), { status: undefined }))
    mount()
    expect(await screen.findByText(/could not be submitted yet: network down/i)).toBeTruthy()
    expect(screen.queryByText(/submitted for you/i)).toBeNull()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
  })
})

describe('ContestRunner, proctored (0024)', () => {
  const PROCTORED = { ...CONTEST, proctored: true }
  const running = { ...PROCTORED, session: { status: 'active', expires_at: new Date(Date.now() + 600_000).toISOString() } }

  afterEach(() => {
    delete document.fullscreenEnabled
    delete document.documentElement.requestFullscreen
  })

  it('says what is recorded, and what is not, before Start', async () => {
    api.fetchContest.mockResolvedValue({ ...PROCTORED, session: { status: 'none' } })
    mount()
    expect(await screen.findByText(/this contest is proctored/i)).toBeTruthy()
    expect(screen.getByText(/no camera, no microphone/i)).toBeTruthy()
  })

  it('leads back to Proctored exams, where the exam is listed, not to Contests', async () => {
    api.fetchContest.mockResolvedValue({ ...PROCTORED, session: { status: 'none' } })
    mount()
    const back = await screen.findByRole('link', { name: /assessment/i })
    expect(back.getAttribute('href')).toBe('/assessment?mode=exams')
  })

  it('blocks a paste, reports it, and shows the count the server answers with', async () => {
    api.fetchContest.mockResolvedValue(running)
    api.resumeContest.mockResolvedValue({
      contest: PROCTORED, session: { status: 'active' }, questions: QUESTIONS, answers: {}, seconds_remaining: 600,
      proctor_events: 2,
    })
    api.reportProctorEvent.mockResolvedValue({ recorded: true, count: 3 })
    mount()
    expect(await screen.findByText(/2 events recorded/i)).toBeTruthy()

    // The listeners attach in an effect after the paper paints, so under load a
    // paste sent the moment the count appears can beat them. Wait until one is
    // actually caught; an uncaught paste reports nothing, so retries add no calls.
    await waitFor(() => {
      const paste = new Event('paste', { cancelable: true, bubbles: true })
      document.body.dispatchEvent(paste)
      expect(paste.defaultPrevented).toBe(true)
    })
    expect(api.reportProctorEvent).toHaveBeenCalledTimes(1)
    expect(api.reportProctorEvent).toHaveBeenCalledWith('spring-cup', 'paste')
    expect(await screen.findByText(/3 events recorded/i)).toBeTruthy()
  })

  it('covers the paper outside fullscreen until the participant goes back', async () => {
    document.fullscreenEnabled = true
    const request = vi.fn().mockResolvedValue(undefined)
    document.documentElement.requestFullscreen = request
    api.fetchContest.mockResolvedValue(running)
    api.resumeContest.mockResolvedValue({
      contest: PROCTORED, session: { status: 'active' }, questions: QUESTIONS, answers: {}, seconds_remaining: 600,
    })
    mount()
    expect(await screen.findByRole('alertdialog', { name: /return to fullscreen/i })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /go fullscreen and continue/i }))
    expect(request).toHaveBeenCalled()
  })

  it('an unproctored contest never reports', async () => {
    api.fetchContest.mockResolvedValue({ ...CONTEST, session: running.session })
    api.resumeContest.mockResolvedValue({
      contest: CONTEST, session: { status: 'active' }, questions: QUESTIONS, answers: {}, seconds_remaining: 600,
    })
    mount()
    await screen.findByRole('timer')
    const paste = new Event('paste', { cancelable: true, bubbles: true })
    document.body.dispatchEvent(paste)
    expect(paste.defaultPrevented).toBe(false)
    expect(api.reportProctorEvent).not.toHaveBeenCalled()
    expect(screen.queryByText(/proctored/i)).toBeNull()
  })
})
