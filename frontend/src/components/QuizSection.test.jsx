/**
 * @vitest-environment jsdom
 *
 * The knowledge check's contract with a keyboard and screen reader user:
 * each question is a radio group, the pass rule is stated before submitting,
 * the result is announced through a live region that was already mounted,
 * a wrong answer names the learner's pick and the correct one, a failed
 * request is not shown as a pass, and Try again starts a fresh attempt.
 *
 * And its contract with the server: the quiz arrives without answers, so the
 * component sends the chosen options and shows only what the server graded.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const state = vi.hoisted(() => ({ result: null, sent: [] }))

vi.mock('../lib/reviewDue.js', () => ({ loadDueCount: () => {} }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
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

  it('announces the server grading and explains a wrong answer', async () => {
    const picks = ['3', 'blue', 'solid']
    state.result = graded(picks)
    const { container } = draw()
    await answerAndSubmit(container, picks)
    const live = container.querySelector('[role="status"][aria-live="polite"]').textContent
    expect(live).toContain('2 of 3 correct')
    expect(live).toContain('You need 3 of 3')
    const first = container.querySelectorAll('.quiz-question')[0]
    expect(first.textContent).toContain('Not correct')
    expect(first.querySelector('.quiz-explanation').textContent).toMatch(/You chose 3\..*correct answer\s+is 4/s)
    expect(first.textContent).toContain('Four is two pairs.')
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

  it('starts a fresh attempt on Try again', async () => {
    const picks = ['3', 'red', 'gas']
    state.result = graded(picks)
    const { container } = draw()
    await answerAndSubmit(container, picks)
    const retry = [...container.querySelectorAll('button')].find((b) => /try again/i.test(b.textContent))
    await act(async () => { fireEvent.click(retry) })
    expect(container.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0)
    expect(container.querySelector('.quiz-submit')).toBeTruthy()
  })
})
