/**
 * @vitest-environment jsdom
 *
 * The knowledge check's contract with a keyboard and screen reader user:
 * each question is a radio group, the pass rule is stated before submitting,
 * the result is announced through a live region that was already mounted,
 * a wrong answer names the learner's pick, the correct option is shown only
 * on a pass, a failed request is not shown as a pass, Try again starts a
 * fresh attempt, picks survive a remount, and a past completion is shown.
 *
 * And its contract with the server: the quiz arrives without answers, so the
 * component sends the chosen options and shows only what the server graded.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const state = vi.hoisted(() => ({ result: null, sent: [], completions: [], scores: [] }))

vi.mock('../lib/reviewDue.js', () => ({ loadDueCount: () => {} }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  getCompletionsDB: () => Promise.resolve(state.completions),
  getQuizScoresDB: () => Promise.resolve(state.scores),
  submitQuizDB: (lessonId, answers) => {
    state.sent.push({ lessonId, answers })
    return Promise.resolve(state.result)
  },
}))

const { default: QuizSection } = await import('./QuizSection.jsx')

// As the lesson route sends it: questions and options, no answers.
const QUIZ = [
  { question: 'Two plus two?', options: ['3', '4'] },
  { question: 'Red or blue sky?', options: ['red', 'blue'] },
  { question: 'Ice is?', options: ['solid', 'gas'] },
]
const KEY = [
  { answer: '4', explanation: 'Four is two pairs.' },
  { answer: 'blue', explanation: 'Rayleigh scattering.' },
  { answer: 'solid', explanation: 'Frozen water.' },
]

function graded(picks) {
  const results = KEY.map((k, i) => ({ ...k, correct: picks[i] === k.answer }))
  const score = results.filter((r) => r.correct).length
  const passed = score / KEY.length >= 0.7
  return { graded: true, offline: false, passed, completed: passed, score, total: KEY.length, results }
}

function draw() {
  return render(
    <MemoryRouter>
      <QuizSection quiz={QUIZ} lessonId="qubits_states" />
    </MemoryRouter>
  )
}

const pick = (c, qi, value) => {
  const input = c.querySelectorAll('[role="radiogroup"]')[qi].querySelector(`input[value="${value}"]`)
  fireEvent.click(input)
}

async function answerAndSubmit(container, picks) {
  picks.forEach((v, i) => pick(container, i, v))
  await act(async () => { fireEvent.click(container.querySelector('.quiz-submit')) })
}

describe('QuizSection', () => {
  beforeEach(() => {
    cleanup()
    state.sent = []
    state.result = null
    state.completions = []
    state.scores = []
    sessionStorage.clear()
  })

  it('renders each question as a named radio group and states the pass mark', () => {
    const { container } = draw()
    const groups = container.querySelectorAll('[role="radiogroup"]')
    expect(groups).toHaveLength(3)
    for (const g of groups) {
      const label = document.getElementById(g.getAttribute('aria-labelledby'))
      expect(label?.textContent).toBeTruthy()
      expect(g.querySelectorAll('input[type="radio"]').length).toBeGreaterThan(1)
    }
    expect(container.textContent).toContain('Pass mark: 3 of 3 correct')
    // The live region exists before anything is submitted.
    expect(container.querySelector('[role="status"][aria-live="polite"]')).toBeTruthy()
  })

  it('sends the chosen options, not a score', async () => {
    const picks = ['3', 'blue', 'solid']
    state.result = graded(picks)
    const { container } = draw()
    await answerAndSubmit(container, picks)
    expect(state.sent).toEqual([{ lessonId: 'qubits_states', answers: picks }])
  })

  it('on a fail says right or wrong and explains, but does not reveal the key', async () => {
    const picks = ['3', 'blue', 'solid']
    state.result = graded(picks)
    const { container } = draw()
    await answerAndSubmit(container, picks)
    const live = container.querySelector('[role="status"][aria-live="polite"]').textContent
    expect(live).toContain('2 of 3 correct')
    expect(live).toContain('You need 3 of 3')
    const first = container.querySelectorAll('.quiz-question')[0]
    expect(first.textContent).toContain('Not correct')
    expect(first.querySelector('.quiz-explanation').textContent).toContain('You chose 3.')
    expect(first.textContent).toContain('Four is two pairs.')
    expect(container.textContent).not.toContain('Correct answer')
    expect(container.textContent).not.toMatch(/correct answer is/i)
    expect(first.querySelector('.quiz-option.is-correct')).toBeNull()
  })

  it('reveals the correct options on a pass', async () => {
    const picks = KEY.map((k) => k.answer)
    state.result = { ...graded(picks), results: KEY.map((k, i) => ({ ...k, correct: i !== 0 })), score: 2, passed: true }
    const { container } = draw()
    await answerAndSubmit(container, ['3', 'blue', 'solid'])
    const first = container.querySelectorAll('.quiz-question')[0]
    expect(first.textContent).toMatch(/correct answer\s*is 4/i)
  })

  it('keeps picks across a remount and clears them on a pass', async () => {
    const first = draw()
    pick(first.container, 0, '4')
    cleanup()
    const second = draw()
    expect(second.container.querySelectorAll('input[type="radio"]:checked')).toHaveLength(1)
    pick(second.container, 1, 'blue')
    pick(second.container, 2, 'solid')
    state.result = graded(['4', 'blue', 'solid'])
    await act(async () => { fireEvent.click(second.container.querySelector('.quiz-submit')) })
    expect(sessionStorage.getItem('qcb-quiz-qubits_states')).toBeNull()
  })

  it('shows a past completion with its best score', async () => {
    state.completions = [{ lesson_id: 'qubits_states', completed_at: '2026-10-01T10:00:00Z' }]
    state.scores = [
      { lesson_id: 'qubits_states', score: 2, total: 3 },
      { lesson_id: 'qubits_states', score: 3, total: 3 },
    ]
    let view
    await act(async () => { view = draw() })
    const line = view.container.querySelector('.quiz-record')
    expect(line?.textContent).toContain('Completed on')
    expect(line?.textContent).toContain('best score 3 of 3')
  })

  it('marks nothing right or wrong when the request failed, and offers to send again', async () => {
    state.result = { graded: false, offline: true, passed: false, completed: false, error: null }
    const { container } = draw()
    await answerAndSubmit(container, KEY.map((k) => k.answer))
    const live = container.querySelector('[role="status"]').textContent
    expect(live).toContain('could not check your answers')
    expect(container.querySelector('.quiz-result-banner--success')).toBeNull()
    expect(container.querySelector('.quiz-explanation')).toBeNull()
    expect(container.textContent).not.toContain('Correct answer')
    const again = [...container.querySelectorAll('button')].find((b) => /send my answers again/i.test(b.textContent))
    expect(again).toBeTruthy()

    state.result = graded(KEY.map((k) => k.answer))
    await act(async () => { fireEvent.click(again) })
    expect(state.sent).toHaveLength(2)
    expect(container.querySelector('[role="status"]').textContent).toContain('Passed')
  })

  it('starts a fresh attempt on Try again, still sending option text', async () => {
    const picks = ['3', 'red', 'gas']
    state.result = graded(picks)
    const { container } = draw()
    await answerAndSubmit(container, picks)
    const retry = [...container.querySelectorAll('button')].find((b) => /try again/i.test(b.textContent))
    await act(async () => { fireEvent.click(retry) })
    expect(container.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0)
    expect(container.querySelector('.quiz-submit')).toBeTruthy()
    // The order may be shuffled; what is sent is still the option itself.
    state.result = graded(['4', 'blue', 'solid'])
    await answerAndSubmit(container, ['4', 'blue', 'solid'])
    expect(state.sent[1].answers).toEqual(['4', 'blue', 'solid'])
  })
})
