/**
 * @vitest-environment jsdom
 *
 * The phonon lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import PhononLab from './PhononLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'phonons.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label rather than getByRole: KaTeX in
// the guided text puts <math> elements in jsdom, which have no style object
// and crash the accessible-name walk.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })

describe('PhononLab', () => {
  it('experiment 1: the monatomic band, then the diatomic gap and the two branches', () => {
    render(<PhononLab lesson={lesson} />)
    expect(fact('omega')).toBe('1.414')
    expect(fact('vg')).toBe('0.707')
    slide('k', 1)
    expect(fact('omega')).toBe('2.000')
    expect(fact('vg')).toBe('0.000')
    press('Chain', 'Diatomic')
    expect(fact('gap')).toBe('1.000 to 1.414')
    press('Branch', 'Optical')
    slide('k', 0)
    expect(fact('omega')).toBe('1.732')
    expect(fact('motion')).toBe('2.00 times as far, 180° apart')
    press('Branch', 'Acoustic')
    expect(fact('motion')).toBe('1.00 times as far, 0° apart')
    slide('M1/M2', 1)
    expect(fact('gap')).toBe('closed')
    for (const s of ['ω = 1.414', 'group velocity of 0.707', 'ω = 2.000', 'group velocity of 0.000', '1.000 to 1.414', 'ω = 1.732',
      '2.00 times as far, 180° apart', '1.00 times as far, 0° apart', 'gap: closed']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: N modes per branch, checked against the matrix', () => {
    render(<PhononLab lesson={lesson} />)
    press('Bench', 'Ring')
    expect(fact('perbranch')).toBe('8')
    expect(fact('modes')).toBe('8')
    expect(fact('lowest')).toBe('0.765')
    expect(fact('check')).toBe('agree to below 10⁻⁶')
    press('Ring size', 'N = 16')
    expect(fact('modes')).toBe('16')
    expect(fact('lowest')).toBe('0.390')
    press('Ring size', 'N = 8')
    press('Chain', 'Diatomic')
    expect(fact('perbranch')).toBe('8')
    expect(fact('modes')).toBe('16')
    expect(fact('check')).toBe('agree to below 10⁻⁶')
    for (const s of ['8 modes', '0.765', 'agree to below 10⁻⁶', '16 modes', '0.390']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: copper, the T³ law, Einstein, diamond and lead', () => {
    render(<PhononLab lesson={lesson} />)
    press('Bench', 'Heat capacity')
    expect(fact('ratio')).toBe('0.875')
    expect(fact('fraction')).toBe('0.9376')
    expect(fact('molar')).toBe('23.4 J/(mol K)')
    expect(fact('dp')).toBe('24.94 J/(mol K)')
    press('Temperature', '20 K')
    expect(fact('fraction')).toBe('0.0154')
    expect(fact('molar')).toBe('0.385 J/(mol K)')
    expect(fact('t3')).toBe('0.385 J/(mol K)')
    press('Model', 'Einstein')
    expect(fact('molar')).toBe('2.6 × 10⁻⁴ J/(mol K)')
    press('Model', 'Debye')
    press('Material', 'Diamond')
    press('Temperature', '300 K')
    expect(fact('ratio')).toBe('0.135')
    expect(fact('fraction')).toBe('0.1657')
    expect(fact('molar')).toBe('4.133 J/(mol K)')
    press('Material', 'Lead')
    expect(fact('fraction')).toBe('0.9939')
    for (const s of ['T/θ = 0.875', 'C/3R = 0.9376', '23.4 J/(mol K)', '24.94 J/(mol K)', 'C/3R = 0.0154', '0.385 J/(mol K)',
      '2.6 × 10⁻⁴ J/(mol K)', 'T/θ = 0.135', 'C/3R = 0.1657', '4.133 J/(mol K)', 'C/3R = 0.9939']) expect(steps(2)).toContain(s)
  })
})
