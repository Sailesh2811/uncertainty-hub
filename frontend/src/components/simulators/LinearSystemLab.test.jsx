/**
 * @vitest-environment jsdom
 *
 * The linear system lab must mount, and the numbers the guided experiments
 * ask the reader to read must say what the experiments claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import LinearSystemLab from './LinearSystemLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'hhl_algorithm.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })

function setup({ l1 = 1, l2 = 3, deg = 0, n = 2, C = 1 } = {}) {
  render(<LinearSystemLab lesson={lesson} />)
  set('Eigenvalue lambda 1', l1)
  set('Eigenvalue lambda 2', l2)
  set('Angle of b', deg)
  set('Register qubits n', n)
  set('Constant C', C)
}

describe('LinearSystemLab', () => {
  afterEach(cleanup)

  it('experiment 1: the worked system is exact; C = 0.5 costs runs; C = 2 bends the answer', () => {
    setup()
    expect(read('κ')).toBe('3.000')
    expect(read('P(ancilla 1)')).toBe('0.556')
    expect(read('Output state')).toBe('(0.894, −0.447)')
    expect(read('Classical |x⟩')).toBe('(0.894, −0.447)')
    expect(read('Fidelity')).toBe('1.000')
    expect(read('A')).toBe('[[2.000, 1.000], [1.000, 2.000]]')
    set('Constant C', 0.5)
    expect(read('P(ancilla 1)')).toBe('0.139')
    expect(read('Fidelity')).toBe('1.000')
    set('Constant C', 2)
    expect(read('P(ancilla 1)')).toBe('0.722')
    expect(read('Fidelity')).toBe('0.931')
    expect(screen.getByText(/clipped at amplitude 1/)).toBeTruthy()
  })

  it('experiment 2: λ₂ = 2.5 with two register qubits gives 0.969; three give 1.000', () => {
    setup({ l2: 2.5 })
    expect(read('P(ancilla 1)')).toBe('0.614')
    expect(read('Fidelity')).toBe('0.969')
    set('Register qubits n', 3)
    expect(screen.getByText(/grid of step 0\.500/)).toBeTruthy()
    expect(read('P(ancilla 1)')).toBe('0.580')
    expect(read('Fidelity')).toBe('1.000')
  })

  it('experiment 3: b on the large eigenvalue gives 1/κ²: 0.111 at κ = 3, 0.028 at κ = 6', () => {
    setup({ n: 3, deg: 45 })
    expect(read('β on smaller λ')).toBe('0.000')
    expect(read('β on larger λ')).toBe('1.000')
    expect(read('κ')).toBe('3.000')
    expect(read('P(ancilla 1)')).toBe('0.111')
    expect(read('Runs per success')).toBe('9.0')
    set('Eigenvalue lambda 1', 0.5)
    fireEvent.click(screen.getByText('Set C to the smallest eigenvalue'))
    expect(read('κ')).toBe('6.000')
    expect(read('P(ancilla 1)')).toBe('0.028')
    expect(read('Runs per success')).toBe('36.0')
    expect(read('Fidelity')).toBe('1.000')
  })

  it('the experiments quote the numbers this test pins', () => {
    const text = JSON.stringify(lesson.guided_experiments)
    for (const s of ['0.556', '(0.894, −0.447)', '0.139', '0.722', '0.931', '0.614', '0.969', '0.580', '0.111', '9.0', '0.028', '36.0', '6.000']) {
      expect(text).toContain(s)
    }
  })
})
