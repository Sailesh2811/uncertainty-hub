/**
 * @vitest-environment jsdom
 *
 * The quantum oscillator lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import QuantumOscillatorLab from './QuantumOscillatorLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'quantum_harmonic_oscillator.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const mode = (name) => fireEvent.click(within(document.querySelector('[aria-label="Mode"]')).getByText(name))

describe('QuantumOscillatorLab', () => {
  afterEach(cleanup)

  it('experiment 1: number states and the forbidden region', () => {
    render(<QuantumOscillatorLab lesson={lesson} />)
    mode('Number state')
    set('Level n', 0)
    expect(read('Energy (ħω)')).toBe('0.5')
    expect(read('Δx Δp (ħ)')).toBe('0.500')
    expect(read('Chance beyond them')).toBe('0.157')
    set('Level n', 1)
    expect(read('Energy (ħω)')).toBe('1.5')
    expect(read('Δx Δp (ħ)')).toBe('1.500')
    expect(read('Nodes')).toBe('1')
    expect(read('Chance beyond them')).toBe('0.112')
    set('Level n', 10)
    expect(read('Nodes')).toBe('10')
    expect(read('Turning points')).toBe('±4.583')
    expect(read('Chance beyond them')).toBe('0.060')
  })

  it('experiment 2: coherent photon numbers', () => {
    render(<QuantumOscillatorLab lesson={lesson} />)
    mode('Coherent state')
    set('Size of alpha', 2)
    expect(read('Mean n')).toBe('4.00')
    expect(read('Variance')).toBe('4.00')
    expect(read('p(0)')).toBe('0.018')
    expect(read('Relative spread Δn/n̄')).toBe('0.50')
    set('Size of alpha', 4)
    expect(read('Mean n')).toBe('16.00')
    expect(read('Variance')).toBe('16.00')
    expect(read('Relative spread Δn/n̄')).toBe('0.25')
    set('Time omega t in degrees', 90)
    expect(read('Centre ⟨ξ⟩')).toBe('0.00')
    expect(read('Centre ⟨p⟩')).toBe('−5.66')
  })

  it('experiment 3: anharmonicity', () => {
    render(<QuantumOscillatorLab lesson={lesson} />)
    mode('Transmon')
    set('Anharmonicity alpha in megahertz', 0)
    expect(read('f01 (GHz)')).toBe('5.00')
    expect(read('f12 (GHz)')).toBe('5.00')
    expect(read('f23 (GHz)')).toBe('5.00')
    expect(read('Drive at f01 misses f12 by (MHz)')).toBe('0')
    set('Anharmonicity alpha in megahertz', -250)
    expect(read('f12 (GHz)')).toBe('4.75')
    expect(read('f23 (GHz)')).toBe('4.50')
    expect(read('Drive at f01 misses f12 by (MHz)')).toBe('250')
  })

  it('the ladder mode shows the factors and what the cut does at the top', () => {
    render(<QuantumOscillatorLab lesson={lesson} />)
    mode('Ladder')
    fireEvent.click(within(document.querySelector('[aria-label="Basis state"]')).getByText('2'))
    expect(read('a†|k⟩')).toBe('√3 |3⟩')
    expect(read('a|k⟩')).toBe('√2 |1⟩')
    fireEvent.click(within(document.querySelector('[aria-label="Basis state"]')).getByText('4'))
    expect(read('a†|k⟩')).toBe('leaves the kept levels')
    expect(read('[a, a†] diagonal')).toBe('1, 1, 1, 1, −4')
  })

  it('every experiment step names a mode the lab has', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const m of ['Number state', 'Coherent state', 'Transmon']) expect(steps).toContain(m)
  })
})
