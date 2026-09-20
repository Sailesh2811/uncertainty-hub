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

  it('hides the answer until the reader commits and then checks', () => {
    render(<PredictPrompt predict={predict} />)
    expect(screen.queryByText(/Check my prediction/)).toBeNull()
    expect(screen.queryByText(/Because\./)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Everything' }))
    expect(screen.getByText(/Prediction noted/)).toBeTruthy()
    expect(screen.queryByText(/Because\./)).toBeNull()

    fireEvent.click(screen.getByText(/Check my prediction/))
    expect(screen.getByText(/Not what the lab shows/)).toBeTruthy()
    expect(screen.getByText(/Because\./)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Nothing' }).className).toContain('is-correct')
    expect(screen.getByRole('button', { name: 'Everything' }).className).toContain('is-wrong')
  })

  it('says so when the prediction was right', () => {
    render(<PredictPrompt predict={predict} />)
    fireEvent.click(screen.getByRole('button', { name: 'Nothing' }))
    fireEvent.click(screen.getByText(/Check my prediction/))
    expect(screen.getByText(/You had it/)).toBeTruthy()
  })
})
