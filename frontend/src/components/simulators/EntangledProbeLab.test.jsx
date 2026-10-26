/**
 * @vitest-environment jsdom
 *
 * The entangled probe lab must mount in both modes, and the numbers the
 * guided experiments ask the reader to read must say what the experiments
 * claim.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import EntangledProbeLab from './EntangledProbeLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'entangled_probes.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })

describe('EntangledProbeLab', () => {
  afterEach(cleanup)

  it('experiment 1: N = 1 reads 0.980 and period 6.283; N = 4 reads 0.697 and 1.571; 200 shots land near it', () => {
    render(<EntangledProbeLab lesson={lesson} />)
    set('Dephasing rate gamma', 0)
    set('Phase per qubit phi', 0.2)
    set('Qubits N', 1)
    expect(read('Mean parity')).toBe('0.980')
    expect(read('Fringe period')).toBe('6.283')
    set('Qubits N', 4)
    expect(read('Mean parity')).toBe('0.697')
    expect(read('Fringe period')).toBe('1.571')
    expect(read('Parity from 200 shots')).toBe('not yet')
    fireEvent.click(screen.getByText('Take 200 shots'))
    const s = Number(read('Parity from 200 shots'))
    expect(s).toBe(0.66)
    expect(Math.abs(s - 0.697)).toBeLessThan(0.1)
  })

  it('experiment 2: N = 8, γ = 0.10: GHZ wins at 1 ms, separate qubits win at 3 ms', () => {
    render(<EntangledProbeLab lesson={lesson} />)
    set('Qubits N', 8)
    set('Dephasing rate gamma', 0.1)
    set('Run time t', 1)
    expect(read('Visibility')).toBe('0.449')
    expect(read('GHZ δφ per shot')).toBe('0.278')
    expect(read('Separate δφ per shot')).toBe('0.391')
    expect(read('Better per shot')).toBe('GHZ')
    set('Run time t', 3)
    expect(read('Visibility')).toBe('0.091')
    expect(read('GHZ δφ per shot')).toBe('1.378')
    expect(read('Separate δφ per shot')).toBe('0.477')
    expect(read('Better per shot')).toBe('Separate')
  })

  it('experiment 3: N = 100 twisted by 0.100 gives 1.281 along Jz, −11.97 dB at −12°, and over-twisting loses the gain', () => {
    render(<EntangledProbeLab lesson={lesson} />)
    fireEvent.click(screen.getByText('Spin squeezing'))
    set('Spins N', 100)
    set('Twisting strength mu', 0)
    set('Readout angle theta', 0)
    expect(read('ξ² at θ')).toBe('1.000')
    expect(read('ξ² at θ in dB')).toBe('0.00')
    set('Twisting strength mu', 0.1)
    expect(read('ξ² at θ')).toBe('1.281')
    expect(read('ξ² at θ in dB')).toBe('1.08')
    expect(read('Verdict')).toBe('No gain at this angle')
    fireEvent.click(screen.getByText('Turn to the best angle'))
    expect(slider('Readout angle theta').value).toBe('-12')
    expect(read('ξ² at θ')).toBe('0.063')
    expect(read('ξ² at θ in dB')).toBe('−11.97')
    expect(read('Best ξ² in dB')).toBe('−12.01')
    expect(read('Best angle')).toBe('−12.3°')
    expect(read('Verdict')).toBe('Squeezed: entangled')
    set('Twisting strength mu', 0.3)
    expect(read('Best ξ²')).toBe('4.825')
    expect(read('Best ξ² in dB')).toBe('6.84')
    expect(read('⟨Jx⟩')).toBe('16.35')
  })
})
