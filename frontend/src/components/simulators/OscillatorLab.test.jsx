/**
 * @vitest-environment jsdom
 *
 * The oscillator lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import OscillatorLab from './OscillatorLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'differential_equations.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('OscillatorLab', () => {
  afterEach(cleanup)

  it('experiment 1: Euler grows a free oscillation, RK4 does not', () => {
    render(<OscillatorLab lesson={lesson} />)
    expect(read('Exact swing at t = 10')).toBe('1.000')
    expect(read('Euler swing at t = 10')).toBe('1.645')
    fireEvent.click(group('Step size').getByText('0.01'))
    expect(read('Euler swing at t = 10')).toBe('1.051')
    fireEvent.click(group('Step size').getByText('0.1'))
    fireEvent.click(group('Method').getByText('RK4'))
    expect(read('RK4 swing at t = 10')).toBe('1.000')
    expect(Number(read('Error at t = 10').replace('−', '-'))).toBeLessThan(0.001)
  })

  it('experiment 2: the three regimes at ω0 = 10', () => {
    render(<OscillatorLab lesson={lesson} />)
    fireEvent.click(group('Method').getByText('RK4'))
    set('Natural frequency omega 0', 10)
    set('Damping rate gamma', 1)
    expect(read('Regime')).toBe('Underdamped')
    expect(read('Roots')).toBe('−0.50 + 9.99i, −0.50 − 9.99i')
    expect(read('Q')).toBe('10.00')
    set('Damping rate gamma', 20)
    expect(read('Regime')).toBe('Critically damped')
    expect(read('Roots')).toBe('−10.00, −10.00')
    set('Damping rate gamma', 25)
    expect(read('Regime')).toBe('Overdamped')
    expect(read('Roots')).toBe('−5.00, −20.00')
  })

  it('experiment 3: resonance at Q = 10', () => {
    render(<OscillatorLab lesson={lesson} />)
    expect(screen.getByText(/The drive is off/)).toBeTruthy()
    fireEvent.click(group('Method').getByText('RK4'))
    set('Natural frequency omega 0', 10)
    set('Damping rate gamma', 1)
    set('Drive strength f', 1)
    set('Starting position', 0)
    set('Drive frequency omega', 0)
    expect(read('A / static')).toBe('1.00')
    set('Drive frequency omega', 5)
    expect(read('Steady amplitude A')).toBe('0.0133')
    expect(read('Lag δ')).toBe('3.8°')
    set('Drive frequency omega', 10)
    expect(read('Steady amplitude A')).toBe('0.1000')
    expect(read('A / static')).toBe('10.00')
    expect(read('Lag δ')).toBe('90.0°')
    set('Drive frequency omega', 12)
    expect(read('Steady amplitude A')).toBe('0.0219')
    expect(read('Lag δ')).toBe('164.7°')
  })

  it('the guided experiments name the controls and the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['1.645', '1.051', '−0.50 ± 9.99i', '−10.00', '−5.00 and −20.00', '0.0133', '3.8°', '0.1000', '90.0°', '0.0219', '164.7°']) {
      expect(steps).toContain(v)
    }
  })
})
