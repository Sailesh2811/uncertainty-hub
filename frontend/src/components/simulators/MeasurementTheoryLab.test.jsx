/**
 * @vitest-environment jsdom
 *
 * The measurement theory lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import MeasurementTheoryLab from './MeasurementTheoryLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_measurement_theory.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('MeasurementTheoryLab', () => {
  afterEach(cleanup)

  it('experiment 1: three ways to tell two states apart', () => {
    render(<MeasurementTheoryLab lesson={lesson} />)
    expect(read('Overlap |⟨ψ1|ψ2⟩|')).toBe('0.707')
    expect(read('Z guess right')).toBe('0.750')
    expect(read('Best guess right')).toBe('0.854')
    expect(read('Never wrong: right')).toBe('0.293')
    expect(read('Never wrong: unsure')).toBe('0.707')
    expect(read('Never wrong: wrong')).toBe('0.000')
    set('Angle theta between the two states in degrees', 150)
    expect(read('Overlap |⟨ψ1|ψ2⟩|')).toBe('0.259')
    expect(read('Z guess right')).toBe('0.967')
    expect(read('Best guess right')).toBe('0.983')
    expect(read('Never wrong: right')).toBe('0.741')
  })

  it('experiment 2: trajectories end with the Born frequencies', () => {
    render(<MeasurementTheoryLab lesson={lesson} />)
    fireEvent.click(group('Bench').getByText('Trajectories'))
    expect(read('Born P(0)')).toBe('0.500')
    expect(read('End above zero')).toBe('0.495')
    expect(read('Average coherence at t')).toBe('0.194')
    expect(read('Predicted coherence at t')).toBe('0.184')
    expect(read('Readings right by t')).toBe('0.921')
    set('Starting Bloch angle in degrees', 60)
    expect(read('Born P(0)')).toBe('0.750')
    expect(read('End above zero')).toBe('0.785')
    expect(read('Mean ⟨σz⟩ at t')).toBe('0.520')
    fireEvent.click(group('Measurement rate').getByText('2 per µs'))
    expect(read('Readings right by t')).toBe('0.977')
  })

  it('experiment 3: the total rises either side of the SQL', () => {
    render(<MeasurementTheoryLab lesson={lesson} />)
    fireEvent.click(group('Bench').getByText('SQL'))
    expect(read('SQL √(ħτ/m)')).toBe('1.62 × 10⁻¹⁹ m')
    expect(read('Total / SQL')).toBe('1.00')
    expect(read('Imprecision Δx')).toBe('1.15 × 10⁻¹⁹ m')
    expect(read('Back-action ħτ/2mΔx')).toBe('1.15 × 10⁻¹⁹ m')
    set('Imprecision in quarter decades from the optimum', 4)
    expect(read('Total / SQL')).toBe('7.07')
    set('Imprecision in quarter decades from the optimum', -4)
    expect(read('Total / SQL')).toBe('7.07')
    fireEvent.click(group('Mass').getByText('1 ng membrane'))
    expect(read('SQL √(ħτ/m)')).toBe('3.25 × 10⁻¹³ m')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['0.707', '0.750', '0.854', '0.293', '0.000', '0.259', '0.967', '0.983', '0.741', '0.500', '0.495',
      '0.194', '0.184', '0.921', '0.785', '0.520', '0.977', '1.62 × 10⁻¹⁹ m', '1.00', '1.15 × 10⁻¹⁹ m', '7.07', '3.25 × 10⁻¹³ m']) {
      expect(steps).toContain(v)
    }
  })
})
