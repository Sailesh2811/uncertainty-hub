/**
 * @vitest-environment jsdom
 *
 * The Josephson lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import JosephsonLab from './JosephsonLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'superconductivity.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: guided
// experiment text may be typeset by KaTeX, and jsdom's <math> elements break
// the accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('JosephsonLab', () => {
  it('experiment 1: the gap against temperature', () => {
    render(<JosephsonLab lesson={lesson} />)
    press('Material', 'Aluminium')
    slide('T/Tc', 0)
    expect([fact('gap'), fact('ratio'), fact('freq')]).toEqual(['179.4', '1.000', '86.7'])
    slide('T/Tc', 0.5)
    expect([fact('temp'), fact('ratio'), fact('gap')]).toEqual(['0.59', '0.957', '171.6'])
    slide('T/Tc', 0.9)
    expect([fact('ratio'), fact('gap')]).toEqual(['0.526', '94.4'])
    slide('T/Tc', 1)
    expect(fact('gap')).toBe('0.0')
    press('Material', 'Niobium')
    slide('T/Tc', 0)
    expect([fact('gap'), fact('freq')]).toEqual(['1406.0', '679.9'])
    for (const s of ['Δ(T) = 179.4 µeV, Δ/Δ(0) = 1.000 and 2Δ/h = 86.7 GHz', 'T = 0.59 K, Δ/Δ(0) = 0.957 and Δ(T) = 171.6 µeV',
      'Δ/Δ(0) = 0.526 and Δ(T) = 94.4 µeV', 'Δ(T) = 0.0 µeV', 'Δ(T) = 1406.0 µeV and 2Δ/h = 679.9 GHz']) expect(steps(0)).toContain(s)
  }, 30000)

  it('experiment 2: the junction curve, Shapiro steps and hysteresis', () => {
    render(<JosephsonLab lesson={lesson} />)
    press('Bench', 'Junction')
    press('Junction', 'No drive')
    slide('Bias I/Ic', 0.5)
    expect(fact('v-up')).toBe('0.000')
    slide('Bias I/Ic', 1.5)
    expect(fact('v-up')).toBe('1.118')
    slide('Bias I/Ic', 2)
    expect(fact('v-up')).toBe('1.732')
    press('Junction', 'Microwaves, iac = 1')
    slide('Bias I/Ic', 1.2)
    expect([fact('v-up'), fact('step')]).toEqual(['1.000', 'on step 1'])
    slide('Bias I/Ic', 1.6)
    expect([fact('v-up'), fact('step')]).toEqual(['1.000', 'on step 1'])
    slide('Bias I/Ic', 1.8)
    expect([fact('v-up'), fact('step')]).toEqual(['1.417', 'between steps'])
    press('Junction', 'Underdamped, βc = 4')
    slide('Bias I/Ic', 0.8)
    expect([fact('v-up'), fact('v-down')]).toEqual(['0.000', '0.737'])
    for (const s of ['V (sweep up) = 0.000', 'Read 1.118 and 1.732', 'V (sweep up) = 1.000 both times', 'on step 1',
      'Read 1.417', 'V (sweep up) = 0.000 and V (sweep down) = 0.737']) expect(steps(1)).toContain(s)
    expect(lesson.guided_experiments[1].observation).toContain('from a bias of 1.00 to 1.65')
  }, 30000)

  it('experiment 3: tuning a transmon with flux', () => {
    render(<JosephsonLab lesson={lesson} />)
    press('Bench', 'SQUID')
    press('Asymmetry', 'd = 0')
    slide('Flux Φ/Φ0', 0)
    expect([fact('ic'), fact('ej'), fact('f01')]).toEqual(['1.000', '20.00', '6.075'])
    slide('Flux Φ/Φ0', 0.25)
    expect([fact('ic'), fact('ej'), fact('f01')]).toEqual(['0.707', '14.14', '5.068'])
    slide('Flux Φ/Φ0', 0.5)
    expect([fact('ic'), fact('f01')]).toEqual(['0.000', 'not a transmon'])
    press('Asymmetry', 'd = 0.2')
    expect([fact('ic'), fact('ratio'), fact('f01')]).toEqual(['0.200', '16.0', '2.578'])
    press('Asymmetry', 'd = 0.5')
    expect([fact('ic'), fact('ratio'), fact('f01')]).toEqual(['0.500', '40.0', '4.222'])
    for (const s of ['Ic/2Ic0 = 1.000, EJ = 20.00 GHz and f01 = 6.075 GHz', 'Ic/2Ic0 = 0.707, EJ = 14.14 GHz and f01 = 5.068 GHz',
      'Ic/2Ic0 = 0.000 and f01 not a transmon', 'Ic/2Ic0 = 0.200, EJ/EC = 16.0 and f01 = 2.578 GHz',
      'Ic/2Ic0 = 0.500, EJ/EC = 40.0 and f01 = 4.222 GHz']) expect(steps(2)).toContain(s)
  })
})
