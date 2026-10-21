// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ getDailyReview: vi.fn(), answerReview: vi.fn() }))
vi.mock('../lib/review.js', async (importOriginal) => ({ ...(await importOriginal()), ...api }))
vi.mock('../lib/reviewDue.js', () => ({ setDueCount: () => {} }))

import DailyFive from './DailyFive.jsx'

// The circuit canvas measures itself; jsdom has no layout to report.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

const numeric = { lesson_id: 'qubits_states', q_index: 1, kind: 'numeric', prompt: 'Probability of 1?' }
const order = {
  lesson_id: 'measurement', q_index: 0, kind: 'order', prompt: 'Put it in order.',
  steps: [{ id: 'b', text: 'Second' }, { id: 'a', text: 'First' }],
}
const mcq = { lesson_id: 'qubits_states', q_index: 6, kind: 'mcq', question: 'What is one bit?', options: ['A bit', 'Two bits'] }
const queue = questions => ({ questions, due: questions.length, total: 30, next_due_at: null, limit: 5, today: {} })
const later = new Date(Date.now() + 3 * 86400000).toISOString()

function mount() {
  return render(<MemoryRouter><DailyFive /></MemoryRouter>)
}

beforeEach(() => {
  api.getDailyReview.mockReset()
  api.answerReview.mockReset()
})
afterEach(cleanup)

describe('DailyFive multiple choice', () => {
  it('selects on a click and grades only on Check', async () => {
    api.getDailyReview.mockResolvedValue(queue([mcq]))
    api.answerReview.mockResolvedValue({
      correct: true, answer: 'A bit', explanation: 'One binary digit.', next_due_at: later, reward: null,
    })
    mount()
    const check = await screen.findByRole('button', { name: /Check/ })
    expect(check.disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Two bits/ }))
    expect(api.answerReview).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /A bit/ }))
    expect(screen.getByRole('button', { name: /A bit/ }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(check)
    expect(api.answerReview).toHaveBeenCalledTimes(1)
    expect(api.answerReview).toHaveBeenCalledWith(mcq, 'A bit')

    // The verdict is read from the status line, not from the whole panel.
    expect(await screen.findByText('One binary digit.')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Right.')
    expect(document.querySelector('.review[aria-live]')).toBeNull()
  })

  it('offers a next step once the day is done', async () => {
    api.getDailyReview.mockResolvedValue(queue([mcq]))
    api.answerReview.mockResolvedValue({
      correct: true, answer: 'A bit', explanation: '', next_due_at: later, reward: null,
    })
    mount()
    fireEvent.click(await screen.findByRole('button', { name: /A bit/ }))
    fireEvent.click(screen.getByRole('button', { name: /Check/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Finish/ }))
    expect(await screen.findByText(/Done for today/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Continue learning/ }).getAttribute('href')).toBe('/learn')
  })
})

describe('DailyFive drills', () => {
  it('says what kind of exercise it is and checks a number only once one is typed', async () => {
    api.getDailyReview.mockResolvedValue(queue([numeric, mcq]))
    api.answerReview.mockResolvedValue({
      correct: false, solution: 0.36, explanation: 'Square it.', next_due_at: later, reward: null,
    })
    mount()
    expect(await screen.findByText('Work it out')).toBeTruthy()
    const check = await screen.findByRole('button', { name: /Check/ })
    expect(check.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '0.6' } })
    expect(check.disabled).toBe(false)
    fireEvent.click(check)

    expect(api.answerReview).toHaveBeenCalledWith(numeric, '0.6')
    expect(await screen.findByText(/This one comes back/)).toBeTruthy()
    expect(screen.getByText('0.36')).toBeTruthy()
    expect(screen.getByText('Square it.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Check/ })).toBeNull()

    // The next item is multiple choice.
    fireEvent.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('Recall')).toBeTruthy()
    expect(screen.getByText('A bit')).toBeTruthy()
  })

  it('keeps a refused answer on the drill instead of blanking the panel', async () => {
    api.getDailyReview.mockResolvedValue(queue([numeric]))
    api.answerReview.mockRejectedValue({ response: { status: 422, data: { detail: 'A number drill is answered with a number.' } } })
    mount()
    fireEvent.change(await screen.findByLabelText('Your answer'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: /Check/ }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByText('A number drill is answered with a number.')).toBeTruthy()
    expect(screen.getByLabelText('Your answer')).toBeTruthy()
  })

  it('sends the arrangement on screen and marks each step from the reveal', async () => {
    api.getDailyReview.mockResolvedValue(queue([order]))
    api.answerReview.mockResolvedValue({
      correct: false, solution: ['a', 'b'], explanation: 'First comes first.', next_due_at: later, reward: null,
    })
    mount()
    expect(await screen.findByText('Put in order')).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: /Check/ }))
    expect(api.answerReview).toHaveBeenCalledWith(order, ['b', 'a'])
    expect(await screen.findAllByText(/Should be step/)).toHaveLength(2)
  })

  it('offers only the gates a circuit drill names and fixes every wire at |0>', async () => {
    const circuit = { lesson_id: 'qubits_states', q_index: 2, kind: 'circuit', prompt: 'Make |1>.', numQubits: 1, gates: ['H', 'Z'] }
    api.getDailyReview.mockResolvedValue(queue([circuit]))
    mount()
    expect(await screen.findByText('Build it')).toBeTruthy()
    const tiles = (await screen.findAllByRole('button', { name: /Add at the end of the circuit/ }))
      .map(b => b.textContent)
    expect(tiles).toEqual(['H', 'Z'])
    // The starting state is a label, not the button that cycles it.
    expect(screen.queryByRole('button', { name: /initial state of qubit 0/ })).toBeNull()
    expect(screen.getByTitle('Qubit 0 starts in |0>')).toBeTruthy()
    // An empty circuit is not an attempt.
    expect(screen.getByRole('button', { name: /Check/ }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /^H,/ }))
    expect(screen.getByRole('button', { name: /Check/ }).disabled).toBe(false)
  })
})
