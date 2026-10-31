/**
 * @vitest-environment jsdom
 *
 * The band structure lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import BandStructureLab from './BandStructureLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'band_theory.json',
), 'utf8'))

afterEach(cleanup)

// Groups and sliders are found by aria-label, as in BandLab.test.jsx: KaTeX
// in the guided steps breaks jsdom's accessible-name walk.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const slide = (label, value) => fireEvent.change(document.querySelector(`input[type="range"][aria-label="${label}"]`), { target: { value: String(value) } })
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('BandStructureLab', () => {
  it('experiment 1: the gap sets the intrinsic carriers', () => {
    render(<BandStructureLab lesson={lesson} />)
    press('Donors per cm³', 'None')
    press('Temperature', '300 K')
    press('Material', 'Silicon')
    expect([fact('eg'), fact('ni')]).toEqual(['1.1245', '8.14 × 10⁹'])
    press('Material', 'Germanium')
    expect(fact('ni')).toBe('1.72 × 10¹³')
    press('Material', 'Gallium arsenide')
    expect(fact('ni')).toBe('2.11 × 10⁶')
    press('Material', 'Silicon')
    press('Temperature', '400 K')
    expect([fact('eg'), fact('ni')]).toEqual(['1.0969', '4.29 × 10¹²'])
    press('Temperature', '77 K')
    expect(fact('ni')).toBe('below 1')
    const s = steps(0)
    for (const v of ['1.1245 eV', '8.14 × 10⁹', '1.72 × 10¹³', '2.11 × 10⁶', '1.0969 eV', '4.29 × 10¹²', 'below 1 per cm³']) expect(s).toContain(v)
  })

  it('experiment 2: donors and freeze-out', () => {
    render(<BandStructureLab lesson={lesson} />)
    press('Material', 'Silicon')
    press('Temperature', '300 K')
    press('Donors per cm³', '10¹⁶')
    expect([fact('n'), fact('p'), fact('ecef'), fact('ion')]).toEqual(['9.96 × 10¹⁵', '6648', '0.205', '99.6%'])
    press('Temperature', '77 K')
    expect([fact('n'), fact('ion')]).toEqual(['3.64 × 10¹⁵', '36.4%'])
    press('Temperature', '4 K')
    expect([fact('n'), fact('ion')]).toEqual(['below 1', '0.0%'])
    press('Temperature', '400 K')
    expect([fact('n'), fact('ion')]).toEqual(['9.98 × 10¹⁵', '99.8%'])
    const s = steps(1)
    for (const v of ['9.96 × 10¹⁵', 'p = 6648', '0.205 eV', '99.6%', '3.64 × 10¹⁵', '36.4%', 'below 1 per cm³', '0.0%', '99.8%', '9.98 × 10¹⁵']) expect(s).toContain(v)
  })

  it('experiment 3: squeezing a quantum well', () => {
    render(<BandStructureLab lesson={lesson} />)
    press('Bench', 'Quantum well')
    press('Barrier alloy', 'x = 0.3')
    expect(fact('depth')).toBe('243.2')
    slide('Well width', 20)
    expect([fact('count'), fact('e1')]).toEqual(['5', '10.5'])
    slide('Well width', 10)
    expect([fact('count'), fact('e1'), fact('e2'), fact('inf')]).toEqual(['3', '32.5', '124.8', '56.1'])
    slide('Well width', 5)
    expect([fact('count'), fact('e1')]).toEqual(['2', '82.2'])
    slide('Well width', 2)
    expect([fact('count'), fact('e1'), fact('e2')]).toEqual(['1', '175.5', 'none'])
    slide('Well width', 10)
    press('Barrier alloy', 'x = 0.1')
    expect([fact('depth'), fact('e1')]).toEqual(['81.1', '23.1'])
    const s = steps(2)
    for (const v of ['243.2 meV', '5 bound levels', 'E1 = 10.5', '3 levels', 'E1 = 32.5', 'E2 = 124.8', 'E1 = 56.1', '2 levels', 'E1 = 82.2', '1 level at E1 = 175.5', '81.1 meV', 'E1 = 23.1']) expect(s).toContain(v)
  })

  it('the junction bench matches the chapter', () => {
    render(<BandStructureLab lesson={lesson} />)
    press('Bench', 'Junction')
    expect([fact('vbi'), fact('w'), fact('xn'), fact('xp'), fact('emax')]).toEqual(['0.785', '0.337', '0.306', '0.031', '46.6'])
    slide('Bias V', -2)
    expect([fact('w'), fact('emax')]).toEqual(['0.635', '87.7'])
  })
})
