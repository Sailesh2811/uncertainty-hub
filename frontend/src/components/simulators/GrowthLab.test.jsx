/**
 * @vitest-environment jsdom
 *
 * The growth lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import GrowthLab from './GrowthLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'material_growth.json',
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

describe('GrowthLab', () => {
  it('experiment 1: the pressure ladder', () => {
    render(<GrowthLab lesson={lesson} />)
    press('Pressure', 'Atmosphere')
    expect([fact('mfp'), fact('tau')]).toEqual(['68.1 nm', '3.48 ns'])
    press('Pressure', 'Rough vacuum')
    expect([fact('mfp'), fact('tau'), fact('beam')]).toEqual(['6.81 mm', '348 µs', 'No'])
    press('Pressure', 'High vacuum')
    expect([fact('mfp'), fact('flux'), fact('tau'), fact('beam')]).toEqual(['68.1 m', '2.87 × 10¹⁸', '3.48 s', 'Yes'])
    press('Pressure', 'Ultra-high vacuum')
    expect([fact('mfp'), fact('tau')]).toEqual(['681 km', '9.66 h'])
    for (const s of ['mean free path 68.1 nm and the monolayer time 3.48 ns', 'mean free path 6.81 mm and the monolayer time 348 µs',
      'mean free path 68.1 m, arrivals 2.87 × 10¹⁸ per m² per s and the monolayer time 3.48 s', 'mean free path 681 km and the monolayer time 9.66 h']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: the gallium cell, RHEED and strain', () => {
    render(<GrowthLab lesson={lesson} />)
    press('Bench', 'MBE')
    press('Gallium cell', '1200 K')
    press('Growth mode', 'Layer by layer')
    expect([fact('vp'), fact('gaflux'), fact('rate'), fact('umh'), fact('period'), fact('impurity')])
      .toEqual(['0.109', '2.49 × 10¹⁸', '0.397', '0.404', '2.52 s', '1.16 × 10⁻⁴'])
    press('Gallium cell', '1250 K')
    expect([fact('rate'), fact('period')]).toEqual(['1.12', '0.894 s'])
    press('Growth mode', 'Random deposition')
    expect(fact('period')).toBe('no oscillation')
    press('Bench', 'Strain')
    press('Indium fraction', 'x = 0.2')
    expect([fact('a'), fact('f'), fact('hc')]).toEqual(['0.5734', '1.43%', '34.1'])
    press('Indium fraction', 'x = 0.3')
    expect([fact('f'), fact('hc')]).toEqual(['2.15%', '20.6'])
    for (const s of ['vapour pressure 0.109 Pa, the gallium flux 2.49 × 10¹⁸ per m² per s, the growth rate 0.397 ML/s, 0.404 µm/h and the RHEED period 2.52 s',
      'at 10⁻⁸ Pa: 1.16 × 10⁻⁴', 'growth rate 1.12 ML/s and the RHEED period 0.894 s', 'RHEED period reads no oscillation',
      'lattice constant 0.5734 nm, the mismatch 1.43% and the critical thickness 34.1 nm', 'mismatch 2.15% and the critical thickness 20.6 nm']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: CVD regimes and the Czochralski boule', () => {
    render(<GrowthLab lesson={lesson} />)
    press('Bench', 'CVD')
    slide('Temperature', 800)
    expect([fact('g'), fact('regime'), fact('sens'), fact('double')]).toEqual(['1.27', 'Reaction limited', '2.69%', '25.5'])
    slide('Temperature', 1000)
    expect([fact('g'), fact('regime')]).toEqual(['50.0', 'Crossover'])
    slide('Temperature', 1200)
    expect([fact('g'), fact('regime'), fact('sens')]).toEqual(['94.8', 'Transport limited', '0.0630%'])
    press('Bench', 'Czochralski')
    press('Dopant', 'Boron')
    slide('Fraction solidified', 0.9)
    expect([fact('cs'), fact('ratio')]).toEqual(['1.27', '1.58'])
    press('Dopant', 'Phosphorus')
    expect([fact('cs'), fact('ratio')]).toEqual(['1.56', '4.47'])
    for (const s of ['rate 1.27 nm/min, the regime Reaction limited and the change per kelvin 2.69%', 'rise that doubles a pure reaction rate: 25.5 K',
      'rate 50.0 nm/min and the regime Crossover', 'rate 94.8 nm/min, the regime Transport limited and the change per kelvin 0.0630%',
      'Cs/C0 here 1.27 and here over seed 1.58', 'Cs/C0 here 1.56 and here over seed 4.47']) expect(steps(2)).toContain(s)
  })
})
