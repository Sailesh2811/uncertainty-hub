/**
 * @vitest-environment jsdom
 *
 * The decomposition lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the ones the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import DecompositionLab from './DecompositionLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'gate_decomposition.json',
), 'utf8'))

const read = (label) => screen.getByText(label, { selector: 'dt' }).nextElementSibling.textContent
const slider = (label) => document.querySelector(`input[aria-label="${label}"]`)
const set = (label, value) => fireEvent.change(slider(label), { target: { value: String(value) } })
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))

describe('DecompositionLab', () => {
  afterEach(cleanup)

  it('experiment 1: H is one pulse with phase 45°, T none, the (3, 4, 5) gate two, and the axis-angle H one', () => {
    render(<DecompositionLab lesson={lesson} />)
    pick('One-qubit gate', 'H')
    expect(read('γ')).toBe('90.0°')
    expect(read('Shortest IBM form')).toBe('rz(90.0°) sx rz(90.0°)')
    expect(read('Pulses')).toBe('1')
    expect(read('Global phase of the IBM form')).toBe('45.0°')
    expect(read('Matches up to phase')).toBe('yes')
    pick('One-qubit gate', 'T')
    expect(read('γ')).toBe('0.0°')
    expect(read('Shortest IBM form')).toBe('rz(45.0°)')
    expect(read('Pulses')).toBe('0')
    pick('One-qubit gate', '(3, 4, 5) gate')
    expect(read('γ')).toBe('106.3°')
    expect(read('Pulses')).toBe('2')
    pick('One-qubit gate', 'Axis and angle')
    set('Rotation angle', 180)
    set('Axis polar angle', 45)
    set('Axis azimuth', 0)
    expect(read('γ')).toBe('90.0°')
    expect(read('Pulses')).toBe('1')
    expect(read('Matches up to phase')).toBe('yes')
  })

  it('experiment 2: CZ 1, SWAP 3, controlled-S 2 with 4 one-qubit gates, controlled-H 1, Toffoli 6 and 7', () => {
    render(<DecompositionLab lesson={lesson} />)
    pick('Bench', 'CNOT circuits')
    pick('Target gate', 'CZ')
    expect(read('CNOTs')).toBe('1')
    expect(read('Fewest CNOTs possible')).toBe('1')
    pick('Target gate', 'SWAP')
    expect(read('CNOTs')).toBe('3')
    expect(read('Fewest CNOTs possible')).toBe('3')
    pick('Target gate', 'Controlled-S (ABC)')
    expect(read('CNOTs')).toBe('2')
    expect(read('Fewest CNOTs possible')).toBe('2')
    expect(read('One-qubit gates')).toBe('4')
    pick('Target gate', 'Controlled-H')
    expect(read('CNOTs')).toBe('1')
    pick('Target gate', 'Toffoli')
    expect(read('CNOTs')).toBe('6')
    expect(read('T and T† gates')).toBe('7')
    expect(read('Equals the target')).toBe('yes')
  })

  it('experiment 3: Rz(22.5°) by brute force gives 0.196, 0.158 with 6 T, 0.056 with 11 T; Rz(45°) is T', () => {
    render(<DecompositionLab lesson={lesson} />)
    pick('Bench', 'H and T search')
    set('Target angle', 22.5)
    set('Longest word', 10)
    fireEvent.click(screen.getByText('Search'))
    expect(read('Best error')).toBe('0.196')
    expect(read('Best word')).toBe('empty (do nothing)')
    set('Longest word', 11)
    fireEvent.click(screen.getByText('Search'))
    expect(read('Best error')).toBe('0.158')
    expect(read('T gates in it')).toBe('6')
    set('Longest word', 19)
    fireEvent.click(screen.getByText('Search'))
    expect(read('Best error')).toBe('0.056')
    expect(read('T gates in it')).toBe('11')
    set('Target angle', 45)
    set('Longest word', 5)
    fireEvent.click(screen.getByText('Search'))
    expect(read('Best error')).toBe('0.000')
    expect(read('Best word')).toBe('T')
  })

  it('every guided experiment step quotes a number the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const s of ['γ = 90.0°', 'rz(90.0°) sx rz(90.0°)', '45.0°', 'γ = 106.3°', 'CNOTs = 6', 'T and T† gates = 7', '0.196', '0.158', '0.056']) {
      expect(steps).toContain(s)
    }
  })
})
