/**
 * @vitest-environment jsdom
 *
 * The knowledge check's contract with a keyboard and screen reader user:
 * each question is a radio group, the pass rule is stated before submitting,
 * the result is announced through a live region that was already mounted,
 * a wrong answer names the learner's pick and the correct one, a failed save
 * is not shown as a pass, and Try again starts a fresh attempt.
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const state = vi.hoisted(() => ({ user: { id: 'u1' }, result: { passed: true, completed: true, offline: false } }))

vi.mock('../lib/auth.js', () => ({ getUser: () => state.user }))
vi.mock('../lib/reviewDue.js', () => ({ loadDueCount: () => {} }))
vi.mock('../lib/progress.js', () => ({
  PASS_MARK: 0.7,
  markCompletedLocal: () => {},
  submitQuizDB: () => Promise.resolve(state.result),
}))

const { default: QuizSection } = await import('./QuizSection.jsx')

const QUIZ = [
  { question: 'Two plus two?', options: ['3', '4'], answer: '4', explanation: 'Four is two pairs.' },
  { question: 'Red or blue sky?', options: ['red', 'blue'], answer: 'blue', explanation: 'Rayleigh scattering.' },
  { question: 'Ice is?', options: ['solid', 'gas'], answer: 'solid', explanation: 'Frozen water.' },
]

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

describe('QuizSection', () => {
  beforeEach(() => {
    cleanup()
    state.user = { id: 'u1' }
    state.result = { passed: true, completed: true, offline: false }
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

  it('announces the result and explains a wrong answer', async () => {
    state.result = { passed: false, completed: false, offline: false }
    const { container } = draw()
    pick(container, 0, '3')
    pick(container, 1, 'blue')
    pick(container, 2, 'solid')
    await act(async () => { fireEvent.click(container.querySelector('.quiz-submit')) })
    const live = container.querySelector('[role="status"][aria-live="polite"]').textContent
    expect(live).toContain('2 of 3 correct')
    expect(live).toContain('You need 3 of 3')
    const first = container.querySelectorAll('.quiz-question')[0]
    expect(first.textContent).toContain('Not correct')
    expect(first.querySelector('.quiz-explanation').textContent).toMatch(/You chose 3\..*correct answer\s+is 4/s)
    expect(first.textContent).toContain('Four is two pairs.')
  })

  it('does not report a pass as complete when saving to the account failed', async () => {
    state.result = { passed: true, completed: false, offline: true }
    const { container } = draw()
    QUIZ.forEach((q, i) => pick(container, i, q.answer))
    await act(async () => { fireEvent.click(container.querySelector('.quiz-submit')) })
    const live = container.querySelector('[role="status"]').textContent
    expect(live).toContain('not marked complete')
    expect(container.querySelector('.quiz-result-banner--success')).toBeNull()
    expect([...container.querySelectorAll('button')].some((b) => /save my result again/i.test(b.textContent))).toBe(true)
  })

  it('starts a fresh attempt on Try again', async () => {
    state.result = { passed: false, completed: false, offline: false }
    const { container } = draw()
    QUIZ.forEach((q, i) => pick(container, i, q.options[0] === q.answer ? q.options[1] : q.options[0]))
    await act(async () => { fireEvent.click(container.querySelector('.quiz-submit')) })
    const retry = [...container.querySelectorAll('button')].find((b) => /try again/i.test(b.textContent))
    await act(async () => { fireEvent.click(retry) })
    expect(container.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0)
    expect(container.querySelector('.quiz-submit')).toBeTruthy()
  })
})
