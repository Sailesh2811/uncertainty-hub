/**
 * @vitest-environment jsdom
 *
 * The entanglement measure lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import EntanglementMeasureLab from './EntanglementMeasureLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'entanglement_measures.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))

describe('EntanglementMeasureLab', () => {
  afterEach(cleanup)

  it('experiment 1: Φ+ against the classical coins', () => {
    render(<EntanglementMeasureLab lesson={lesson} />)
    expect(read('S(A), bits')).toBe('1.000')
    expect(read('Partial transpose eigenvalues')).toBe('−0.500, 0.500, 0.500, 0.500')
    expect(read('Negativity N')).toBe('0.500')
    expect(read('Concurrence C')).toBe('1.000')
    fireEvent.click(group('Two-qubit state').getByText('Classical coins'))
    expect(read('S(A), bits')).toBe('1.000')
    expect(read('Partial transpose eigenvalues')).toBe('0.000, 0.000, 0.500, 0.500')
    expect(read('Negativity N')).toBe('0.000')
    expect(read('Concurrence C')).toBe('0.000')
    expect(read('Verdict')).toBe('Separable')
    expect(read('Largest CHSH S')).toBe('2.000')
  })

  it('experiment 2: the Werner thresholds', () => {
    render(<EntanglementMeasureLab lesson={lesson} />)
    fireEvent.click(group('Two-qubit state').getByText('Werner'))
    set('Werner visibility', 0.3)
    expect(read('Concurrence C')).toBe('0.000')
    expect(read('Fidelity to Φ+')).toBe('0.475')
    expect(read('Verdict')).toBe('Separable')
    set('Werner visibility', 0.5)
    expect(read('Negativity N')).toBe('0.125')
    expect(read('Concurrence C')).toBe('0.250')
    expect(read('Verdict')).toBe('Entangled')
    expect(read('Largest CHSH S')).toBe('1.414')
    expect(read('CHSH violation')).toBe('No')
    expect(read('Fidelity to Φ+')).toBe('0.625')
    set('Werner visibility', 0.75)
    expect(read('Largest CHSH S')).toBe('2.121')
    expect(read('CHSH violation')).toBe('Yes')
  })

  it('a damped half has concurrence √(1 − p)', () => {
    render(<EntanglementMeasureLab lesson={lesson} />)
    fireEvent.click(group('Two-qubit state').getByText('Damped half'))
    expect(read('Concurrence C')).toBe('0.800')
    expect(read('Entanglement of formation')).toBe('0.722')
    set('Noise strength on qubit A', 0.75)
    expect(read('Concurrence C')).toBe('0.500')
  })

  it('experiment 3: distillation', () => {
    render(<EntanglementMeasureLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Distillation'))
    expect(read('F after 1 round')).toBe('0.788')
    expect(read('Kept per pair after 1 round')).toBe('0.361')
    expect(read('F after 5 rounds')).toBe('0.923')
    expect(read('Kept per pair after 5 rounds')).toBe('0.0099')
    set('Starting fidelity', 0.5)
    expect(read('F after 5 rounds')).toBe('0.500')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of [
      '−0.500, 0.500, 0.500, 0.500', '0.000, 0.000, 0.500, 0.500', '1.000', '0.500', '2.000',
      '0.475', '0.125', '0.250', '1.414', '2.121', '0.625', '0.788', '0.361', '0.923', '0.0099',
    ]) {
      expect(steps).toContain(v)
    }
  })
})
