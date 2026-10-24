/**
 * @vitest-environment jsdom
 *
 * The density matrices lab offers the two settings the chapter teaches. Each
 * must mount, and the numbers the guided experiments ask the reader to read
 * must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import DensityMatrixLab from './DensityMatrixLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'density_matrices.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
// Queried by attribute and text rather than by role and name: computing an
// accessible name next to the Bloch sphere SVG trips a jsdom getComputedStyle bug.
const pick = (n, label) => within(document.querySelector(`[aria-label="State ${n}"]`)).getByText(label)
const weight = (n) => document.querySelector(`input[aria-label="Weight of state ${n}"]`)

describe('DensityMatrixLab', () => {
  afterEach(cleanup)

  it('opens on the chapter\'s worked mixture: 3/4 |0⟩ and 1/4 |+⟩', () => {
    render(<DensityMatrixLab lesson={lesson} />)
    expect(read('Bloch vector')).toBe('(0.25, 0.00, 0.75)')
    expect(read('Predicted P(|+⟩)')).toBe('0.625')
  })

  it('experiment 1: half |0⟩ and half |1⟩ is I/2, and so is half |+⟩ and half |−⟩', () => {
    render(<DensityMatrixLab lesson={lesson} />)
    fireEvent.click(pick(2, '|1⟩'))
    fireEvent.change(weight(1), { target: { value: '0.5' } })
    fireEvent.change(weight(2), { target: { value: '0.5' } })
    expect(read('Purity')).toBe('0.500')
    fireEvent.click(pick(1, '|+⟩'))
    fireEvent.click(pick(2, '|−⟩'))
    expect(read('Purity')).toBe('0.500')
    expect(read('Predicted P(|+⟩)')).toBe('0.500')
    fireEvent.click(screen.getByText('Measure 1,000 shots'))
    const n = Number(read('Measured |+⟩').match(/\d+/)[0])
    expect(Math.abs(n - 500)).toBeLessThan(80)
  })

  it('experiment 2: equal weights of |+⟩ and |−⟩ leave purity 0.500', () => {
    render(<DensityMatrixLab lesson={lesson} />)
    fireEvent.click(pick(1, '|+⟩'))
    fireEvent.click(pick(2, '|−⟩'))
    fireEvent.change(weight(1), { target: { value: '1' } })
    fireEvent.change(weight(2), { target: { value: '0' } })
    expect(read('Purity')).toBe('1.000')
    fireEvent.change(weight(2), { target: { value: '1' } })
    expect(read('Purity')).toBe('0.500')
  })

  it('experiment 3: at θ = 90° the pair stays pure and qubit A has purity 0.500', () => {
    render(<DensityMatrixLab lesson={lesson} />)
    fireEvent.click(screen.getByRole('button', { name: 'Two qubits: split a pair' }))
    expect(read('Purity of the pair')).toBe('1.000')
    expect(read('Purity of A')).toBe('0.500')
    fireEvent.change(screen.getByRole('slider', { name: 'Entangling angle theta' }), { target: { value: '0' } })
    expect(read('Purity of A')).toBe('1.000')
    fireEvent.click(screen.getByRole('button', { name: '|1⟩|+⟩' }))
    expect(read('Purity of A')).toBe('1.000')
    expect(read('Purity of B')).toBe('1.000')
  })
})
