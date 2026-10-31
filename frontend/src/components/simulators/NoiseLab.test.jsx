/**
 * @vitest-environment jsdom
 *
 * The noise lab must mount, and the numbers the guided experiments ask the
 * reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import NoiseLab from './NoiseLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', 'statistics_and_noise.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (name) => within(document.querySelector(`[role="group"][aria-label="${name}"]`))
const pick = (groupName, text) => fireEvent.click(group(groupName).getByText(text))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('NoiseLab', () => {
  afterEach(cleanup)

  it('experiment 1: exponential sums lose their skew', () => {
    render(<NoiseLab lesson={lesson} />)
    pick('Mode', 'Central limit')
    pick('Base', 'Exponential')
    pick('Terms n', '1')
    expect(read('Inside ±1')).toBe('0.869')
    expect(read('Skewness')).toBe('2.03')
    pick('Terms n', '5')
    expect(read('Inside ±1')).toBe('0.703')
    expect(read('Skewness')).toBe('0.93')
    pick('Terms n', '30')
    expect(read('Inside ±1')).toBe('0.692')
    expect(read('Skewness')).toBe('0.36')
    expect(read('σ of the sums')).toBe('5.446')
    expect(read('Exact σ√n')).toBe('5.477')
    for (const v of ['0.869', '2.03', '0.703', '0.93', '0.692', '0.36', '5.446', '5.477']) expect(steps(0)).toContain(v)
  })

  it('experiment 2: a 5 GHz qubit at 20 mK, 100 mK and 300 K, and at 10 GHz', () => {
    render(<NoiseLab lesson={lesson} />)
    pick('Mode', 'Thermal')
    const f = document.querySelector('input[aria-label="Frequency in gigahertz"]')
    fireEvent.change(f, { target: { value: '5' } })
    pick('Temperature', '20 mK')
    expect(read('hf/k')).toBe('240 mK')
    expect(read('hf/kT')).toBe('12.00')
    expect(read('Qubit p(excited)')).toBe('6.2 × 10⁻⁶')
    pick('Temperature', '100 mK')
    expect(read('hf/kT')).toBe('2.40')
    expect(read('Qubit p(excited)')).toBe('0.0832')
    expect(read('Resonator ⟨n⟩')).toBe('0.0998')
    fireEvent.change(f, { target: { value: '10' } })
    expect(read('hf/kT')).toBe('4.80')
    expect(read('Qubit p(excited)')).toBe('0.0082')
    fireEvent.change(f, { target: { value: '5' } })
    pick('Temperature', '300 K')
    expect(read('Qubit p(excited)')).toBe('0.4998')
    expect(read('Resonator ⟨n⟩')).toBe('1,250')
    expect(read('Johnson noise, 50 Ω, 1 MHz')).toBe('0.91 µV')
    for (const v of ['240 mK', '12.00', '6.2 × 10⁻⁶', '2.40', '0.0832', '0.0998', '4.80', '0.0082', '0.4998', '1,250', '0.91 µV']) {
      expect(steps(1)).toContain(v)
    }
  })

  it('experiment 3: the slopes of three noises, and the drifting qubit', () => {
    render(<NoiseLab lesson={lesson} />)
    pick('Mode', 'Noise')
    const want = {
      White: ['−0.04', '−0.53'],
      'Flicker (1/f)': ['−1.11', '−0.06'],
      'Random walk': ['−1.99', '0.44'],
    }
    const minus = (s) => s.replace('-', '−')
    for (const [kind, [s, a]] of Object.entries(want)) {
      pick('Noise', kind)
      expect(minus(read('Spectrum slope'))).toBe(s)
      expect(minus(read('Allan slope, 4 to 256 s'))).toBe(a)
      expect(steps(2)).toContain(`Spectrum slope: ${s}`)
      expect(steps(2)).toContain(`Allan slope: ${a}`)
    }
    pick('Noise', 'Qubit drift')
    expect(read('Allan deviation at 1 s')).toBe('2.006 kHz')
    expect(read('Lowest Allan deviation')).toBe('0.232 kHz at 128 s')
    expect(steps(2)).toContain('2.006 kHz')
    expect(steps(2)).toContain('0.232 kHz at 128 s')
  })
})
