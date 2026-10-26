/**
 * @vitest-environment jsdom
 *
 * The cluster-state lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import ClusterStateLab from './ClusterStateLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'measurement_based_computing.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const choose = (group, text) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(text))
const usedColumn = () => [...document.querySelectorAll('table[aria-label="Measurements so far"] tbody tr')]
  .map((tr) => tr.querySelectorAll('td')[1].textContent)
const outcomes = () => [...document.querySelectorAll('table[aria-label="Measurements so far"] tbody tr')]
  .map((tr) => tr.querySelectorAll('td')[2].textContent)

describe('ClusterStateLab', () => {
  afterEach(cleanup)

  it('has three guided experiments, each with a prediction', () => {
    expect(lesson.guided_experiments).toHaveLength(3)
    for (const e of lesson.guided_experiments) expect(e.predict.options).toContain(e.predict.answer)
  })

  it('experiment 1: two qubits, |+⟩ at 0°, seed 1 gives outcome 1, P 0.500, X, raw z −1 and corrected z +1', () => {
    render(<ClusterStateLab lesson={lesson} />)
    choose('Cluster length', '2')
    choose('Input state', '|+⟩')
    set('Angle theta 1', 0)
    expect(screen.getByText('Seed 1')).toBeTruthy()
    fireEvent.click(screen.getByText('Measure next qubit'))
    expect(outcomes()).toEqual(['1'])
    const cells = document.querySelectorAll('table[aria-label="Measurements so far"] tbody td')
    expect(cells[3].textContent).toBe('0.500')
    expect(read('Byproduct on output')).toBe('X')
    expect(read('Raw output')).toBe('(0.00, 0.00, −1.00)')
    expect(read('Corrected output')).toBe('(0.00, 0.00, 1.00)')
    expect(read('Fidelity')).toBe('1.000')
  })

  it('experiment 2: |0⟩ with 0°, 90°, 0° at seed 1; adaptation flips θ2 and keeps fidelity 1, without it 0', () => {
    render(<ClusterStateLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Measure next qubit'))
    expect(outcomes()).toEqual(['1'])
    expect(read('Next angle')).toBe('−90°')
    fireEvent.click(screen.getByText('Measure all'))
    expect(outcomes()).toEqual(['1', '0', '1'])
    expect(usedColumn()).toEqual(['0°', '−90°', '0°'])
    expect(read('Corrected output')).toBe('(0.00, 1.00, 0.00)')
    expect(read('Fidelity')).toBe('1.000')
    expect(read('Worst of 8 patterns')).toBe('1.000')

    fireEvent.click(screen.getByLabelText('Adapt angles to earlier outcomes'))
    fireEvent.click(screen.getByText('Measure all'))
    expect(usedColumn()).toEqual(['0°', '90°', '0°'])
    expect(read('Fidelity')).toBe('0.000')
    expect(read('Average of 8 patterns')).toBe('0.500')
    expect(read('Worst of 8 patterns')).toBe('0.000')
  })

  it('experiment 3: five qubits at 90°, 90°, 90°, 0° make a Hadamard', () => {
    render(<ClusterStateLab lesson={lesson} />)
    choose('Cluster length', '5')
    choose('Input state', '|+⟩')
    set('Angle theta 1', 90)
    set('Angle theta 2', 90)
    set('Angle theta 3', 90)
    set('Angle theta 4', 0)
    fireEvent.click(screen.getByText('Measure all'))
    expect(outcomes()).toEqual(['1', '0', '1', '1'])
    expect(usedColumn()).toEqual(['90°', '−90°', '90°', '0°'])
    expect(read('Byproduct on output')).toBe('X')
    expect(read('Corrected output')).toBe('(0.00, 0.00, 1.00)')
    expect(read('Fidelity')).toBe('1.000')
    expect(read('Worst of 16 patterns')).toBe('1.000')

    choose('Input state', '|0⟩')
    fireEvent.click(screen.getByText('Measure all'))
    expect(read('Corrected output')).toBe('(1.00, 0.00, 0.00)')
    expect(read('Fidelity')).toBe('1.000')
  })
})
