// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import PredictPrompt from './PredictPrompt.jsx'

const predict = {
  question: 'What happens?',
  options: ['Nothing', 'Everything'],
  answer: 'Nothing',
  explanation: 'Because.',
}

afterEach(cleanup)

describe('PredictPrompt', () => {
  it('renders nothing without a usable block', () => {
    const { container } = render(<PredictPrompt predict={{ question: 'x', options: ['one'] }} />)
    expect(container.innerHTML).toBe('')
  })

  it('is a radio group named by its question', () => {
    render(<PredictPrompt predict={predict} />)
    expect(screen.getByRole('group', { name: /What happens\?/ })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(2)
  })

  it('hides the answer until the reader commits and then checks', () => {
    render(<PredictPrompt predict={predict} />)
    expect(screen.queryByText(/Check my prediction/)).toBeNull()
    expect(screen.queryByText(/Because\./)).toBeNull()
    expect(screen.queryByText('Answer')).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: 'Everything' }))
    expect(screen.getByRole('radio', { name: 'Everything' }).checked).toBe(true)
    expect(screen.getByRole('status').textContent).toMatch(/Prediction noted/)
    expect(screen.queryByText(/Because\./)).toBeNull()
    expect(screen.queryByText('Answer')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Check my prediction/ }))
    expect(screen.getByRole('status').textContent).toMatch(/Not what the lab shows/)
    expect(screen.getByText(/Because\./)).toBeTruthy()
    // Right and wrong are named in words, not only in colour.
    const answer = screen.getByRole('radio', { name: /Nothing/ }).closest('label')
    const wrong = screen.getByRole('radio', { name: /Everything/ }).closest('label')
    expect(answer.className).toContain('is-correct')
    expect(answer.textContent).toMatch(/Answer/)
    expect(wrong.className).toContain('is-wrong')
    expect(wrong.textContent).toMatch(/Your pick/)
    // The choice is locked once the answer is out.
    expect(screen.getByRole('radio', { name: /Nothing/ }).disabled).toBe(true)
  })

  it('says so when the prediction was right', () => {
    render(<PredictPrompt predict={predict} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Nothing' }))
    fireEvent.click(screen.getByRole('button', { name: /Check my prediction/ }))
    expect(screen.getByText(/You had it/)).toBeTruthy()
  })
})
