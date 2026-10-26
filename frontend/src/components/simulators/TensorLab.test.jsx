/**
 * @vitest-environment jsdom
 *
 * The tensor product lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers it shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import TensorLab from './TensorLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'tensor_products.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (label) => within(document.querySelector(`[aria-label="${label}"]`))
const press = (groupLabel, text) => fireEvent.click(group(groupLabel).getByText(text))
const matrix = () => [...document.querySelectorAll('table[aria-label="Gate matrix"] tbody tr')]
  .map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent))

describe('TensorLab', () => {
  afterEach(cleanup)

  it('experiment 1: |+⟩ ⊗ |0⟩ sits on 00 and 10 in the textbook order, on 00 and 01 in Qiskit\'s', () => {
    render(<TensorLab lesson={lesson} />)
    press('Order', 'Textbook (q0 left)')
    press('q0', '|+⟩')
    press('q1', '|0⟩')
    expect(read('Amplitude 00')).toBe('0.707')
    expect(read('Amplitude 10')).toBe('0.707')
    expect(read('Amplitude 01')).toBe('0.000')
    expect(read('Amplitude 11')).toBe('0.000')
    press('Order', 'Qiskit (q0 right)')
    expect(read('Amplitude 00')).toBe('0.707')
    expect(read('Amplitude 01')).toBe('0.707')
    expect(read('Amplitude 10')).toBe('0.000')
    expect(read('Product test')).toBe('0.000')
  })

  it('experiment 2: Bell gives 0.500, the product preset 0 with factors (0.600, 0.800), −0.64 gives −0.461', () => {
    render(<TensorLab lesson={lesson} />)
    press('Presets', 'Bell Φ+')
    expect(read('α00 α11 − α01 α10')).toBe('0.500')
    expect(read('Verdict')).toBe('Does not factor')
    press('Presets', '0.36, 0.48, 0.48, 0.64')
    expect(read('α00 α11 − α01 α10')).toBe('0.000')
    expect(read('Verdict')).toBe('Factors')
    expect(read('First factor')).toBe('(0.600, 0.800)')
    expect(read('Second factor')).toBe('(0.600, 0.800)')
    fireEvent.change(screen.getByLabelText('Enter amplitude 11'), { target: { value: '-0.64' } })
    expect(read('α00 α11 − α01 α10')).toBe('−0.461')
    expect(read('Verdict')).toBe('Does not factor')
  })

  it('experiment 3: X on q0 is X ⊗ I in the textbook order and I ⊗ X in Qiskit\'s', () => {
    render(<TensorLab lesson={lesson} />)
    press('Order', 'Textbook (q0 left)')
    press('Gate', 'X')
    press('On qubit', 'q0')
    expect(read('Matrix')).toBe('X ⊗ I')
    expect(matrix()[0]).toEqual(['0', '0', '1', '0'])
    press('Order', 'Qiskit (q0 right)')
    expect(read('Matrix')).toBe('I ⊗ X')
    expect(matrix()[0]).toEqual(['0', '1', '0', '0'])
    press('On qubit', 'q1')
    expect(read('Matrix')).toBe('X ⊗ I')
    press('Gate', 'H')
    const m = matrix()
    expect(m[0]).toEqual(['0.707', '0', '0.707', '0'])
    expect(m[2]).toEqual(['0.707', '0', '−0.707', '0'])
    expect(m[3]).toEqual(['0', '0.707', '0', '−0.707'])
    expect(m.flat().filter((x) => x === '−0.707')).toHaveLength(2)
  })

  it('normalises entered amplitudes and refuses all zeros', () => {
    render(<TensorLab lesson={lesson} />)
    for (const l of ['00', '01', '10', '11']) fireEvent.change(screen.getByLabelText(`Enter amplitude ${l}`), { target: { value: '1' } })
    expect(read('α00 α11 − α01 α10')).toBe('0.000')
    expect(read('First factor')).toBe('(0.707, 0.707)')
    for (const l of ['00', '01', '10', '11']) fireEvent.change(screen.getByLabelText(`Enter amplitude ${l}`), { target: { value: '0' } })
    expect(read('Verdict')).toBe('Enter a nonzero amplitude')
  })
})
