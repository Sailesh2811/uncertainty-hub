/**
 * @vitest-environment jsdom
 *
 * The benchmark lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import BenchmarkLab from './BenchmarkLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'benchmarking.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, text) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(text))

describe('BenchmarkLab', () => {
  afterEach(cleanup)

  it('experiment 1: SPAM moves A, not r; short lengths bias r low', () => {
    render(<BenchmarkLab lesson={lesson} />)
    expect(read('Fitted r')).toBe('0.00205')
    expect(read('True r')).toBe('0.00200')
    expect(read('A')).toBe('0.499')
    set('SPAM error ε', 0.03)
    expect(read('Fitted r')).toBe('0.00201')
    expect(read('A')).toBe('0.445')
    pick('Lengths', 'Short (to 200)')
    expect(read('Fitted r')).toBe('0.00130')
  })

  it('a pure over-rotation twirls into r = 0.00167', () => {
    render(<BenchmarkLab lesson={lesson} />)
    set('Depolarising error r', 0)
    set('Over-rotation θ (rad)', 0.1)
    expect(read('True r')).toBe('0.00167')
    expect(read('Fitted r')).toBe('0.00170')
  })

  it('experiment 2: F_XEB against the product of gate fidelities', () => {
    render(<BenchmarkLab lesson={lesson} />)
    pick('Mode', 'Cross-entropy')
    expect(read('XEB fidelity')).toBe('0.808')
    expect(read('Standard error')).toBe('0.030')
    expect(read('Predicted ∏(1 − e)')).toBe('0.775')
    expect(read('CZ gates')).toBe('20')
    expect(read('One-qubit gates')).toBe('54')
    set('CZ error e2', 0.02)
    expect(read('XEB fidelity')).toBe('0.682')
    expect(read('Predicted ∏(1 − e)')).toBe('0.632')
  })

  it('experiment 3: width 5 passes, width 6 fails, QV 32; at 2% QV 8', () => {
    render(<BenchmarkLab lesson={lesson} />)
    pick('Mode', 'Quantum volume')
    pick('Width n', '5')
    expect(read('Heavy-output h')).toBe('0.758')
    expect(read('h − 2σ')).toBe('0.672')
    expect(read('Verdict')).toBe('Pass')
    pick('Width n', '6')
    expect(read('h − 2σ')).toBe('0.611')
    expect(read('Verdict')).toBe('Fail')
    expect(read('Quantum volume (QV)')).toBe('32')
    set('CNOT error e2', 0.02)
    expect(read('Largest passing width')).toBe('3')
    expect(read('Quantum volume (QV)')).toBe('8')
  })

  it('the guided experiments quote what the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['0.00205', '0.00201', '0.445', '0.00130', '0.808', '0.775', '0.682', '0.632', '0.758', '0.672', '0.611', '32']) {
      expect(steps).toContain(n)
    }
  })
})
