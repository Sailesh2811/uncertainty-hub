/**
 * @vitest-environment jsdom
 *
 * The distance measures lab plays the chapter's guessing game. It must mount,
 * the numbers the guided experiments ask the reader to read must say what
 * the experiments claim, and a thousand played rounds must land near the
 * predicted win rate.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import DistinguishLab from './DistinguishLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'distance_measures.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const inGroup = (group, label) => within(document.querySelector(`[aria-label="${group}"]`)).getByText(label)
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)

describe('DistinguishLab', () => {
  afterEach(cleanup)

  it('experiment 1: the Z axis wins 0.750, the best axis 0.854, and play lands near each', () => {
    render(<DistinguishLab lesson={lesson} />)
    expect(read("This rule's win rate")).toBe('0.750')
    fireEvent.click(screen.getByText('Play 1,000 rounds'))
    expect(Math.abs(Number(read('Wins in 1,000 rounds')) - 750)).toBeLessThan(60)
    fireEvent.click(inGroup('Guessing rule', 'Best axis'))
    expect(read("This rule's win rate")).toBe('0.854')
    expect(read('Trace distance D')).toBe('0.707')
    expect(read('Wins in 1,000 rounds')).toBe('not yet')
    fireEvent.click(screen.getByText('Play 1,000 rounds'))
    expect(Math.abs(Number(read('Wins in 1,000 rounds')) - 854)).toBeLessThan(60)
  })

  it('experiment 2: depolarizing at 0.30 takes |0⟩ against |1⟩ from D = 1 to 0.7', () => {
    render(<DistinguishLab lesson={lesson} />)
    fireEvent.click(inGroup('State σ', '|1⟩'))
    fireEvent.click(inGroup('Guessing rule', 'Best axis'))
    expect(read('Trace distance D')).toBe('1.000')
    fireEvent.click(inGroup('Noise on both states', 'Depolarizing'))
    fireEvent.change(slider('Noise strength p'), { target: { value: '0.3' } })
    expect(read('Trace distance D')).toBe('0.700')
    expect(read('Best win rate')).toBe('0.850')
    // Step 4: the other three channels at the same strength.
    const D = (name) => { fireEvent.click(inGroup('Noise on both states', name)); return read('Trace distance D') }
    expect(D('Amplitude damping')).toBe('0.700')
    expect(D('Bit flip')).toBe('0.400')
    expect(D('Phase flip')).toBe('1.000')
  })

  it('experiment 3: |0⟩ with |+⟩ and |0⟩ with I/2 share F = 0.500 but not D', () => {
    render(<DistinguishLab lesson={lesson} />)
    expect(read('Fidelity F')).toBe('0.500')
    expect(read('Trace distance D')).toBe('0.707')
    fireEvent.click(inGroup('State σ', 'I/2'))
    expect(read('Fidelity F')).toBe('0.500')
    expect(read('Trace distance D')).toBe('0.500')
    expect(read('Best win rate')).toBe('0.750')
  })
})
