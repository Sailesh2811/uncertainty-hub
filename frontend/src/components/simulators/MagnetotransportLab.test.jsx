/**
 * @vitest-environment jsdom
 *
 * The magnetotransport lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import MagnetotransportLab from './MagnetotransportLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'correlated_systems_and_magnetism.json',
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

describe('MagnetotransportLab', () => {
  it('experiment 1: free spins, then four ferromagnets', () => {
    render(<MagnetotransportLab lesson={lesson} />)
    press('Magnet', 'Paramagnet')
    slide('Field B', 1)
    press('Temperature', '300 K')
    expect([fact('x'), fact('m')]).toEqual(['0.0022', '0.0022'])
    press('Temperature', '1 K')
    expect([fact('x'), fact('m')]).toEqual(['0.6717', '0.5861'])
    slide('Field B', 5)
    press('Temperature', '2 K')
    expect(fact('m')).toBe('0.9328')
    press('Magnet', 'Ferromagnet')
    press('Material', 'Iron')
    press('Temperature', '300 K')
    expect([fact('tc'), fact('ratio'), fact('mf')]).toEqual(['1,043', '0.288', '0.9981'])
    press('Material', 'Gadolinium')
    expect([fact('ratio'), fact('mf')]).toEqual(['1.027', '0.0000'])
    press('Material', 'Nickel')
    press('Temperature', '600 K')
    expect([fact('ratio'), fact('mf')]).toEqual(['0.957', '0.3532'])
    for (const s of ['μB B / kT = 0.0022 and M/Ms = 0.0022', 'μB B / kT = 0.6717 and M/Ms = 0.5861', 'M/Ms = 0.9328',
      'Curie temperature 1,043 K, T/Tc = 0.288 and spontaneous m = 0.9981', 'T/Tc = 1.027 and spontaneous m = 0.0000',
      'T/Tc = 0.957 and spontaneous m = 0.3532']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: Hall voltages and magnetoresistance', () => {
    render(<MagnetotransportLab lesson={lesson} />)
    press('Bench', 'Hall bar')
    press('Sample', 'Copper film')
    press('Carriers', 'Electrons')
    slide('Field B', 1)
    expect([fact('vh'), fact('rh')]).toEqual(['−0.737 µV', '−7.37 × 10⁻¹¹'])
    press('Sample', 'Silicon plate')
    slide('Field B', 0.1)
    expect(fact('vh')).toBe('−62.4 mV')
    press('Carriers', 'Holes')
    expect(fact('vh')).toBe('62.4 mV')
    press('Bench', 'Magnetoresistance')
    press('Carriers', 'One band')
    slide('Field B', 1)
    expect(fact('mr')).toBe('0.0%')
    press('Carriers', 'Compensated')
    expect(fact('mr')).toBe('100.0%')
    slide('Field B', 2)
    expect(fact('mr')).toBe('400.0%')
    press('Carriers', 'Half as many holes')
    slide('Field B', 1)
    expect(fact('mr')).toBe('80.0%')
    for (const s of ['Hall voltage −0.737 µV and the Hall coefficient −7.37 × 10⁻¹¹ m³/C', 'Hall voltage −62.4 mV',
      'Hall voltage 62.4 mV', 'One band at 1 T and read 0.0%', 'At 1 T read 100.0%; at 2 T read 400.0%',
      'Half as many holes at 1 T and read 80.0%']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: the Hubbard dimer', () => {
    render(<MagnetotransportLab lesson={lesson} />)
    press('Bench', 'Hubbard dimer')
    slide('U / t', 0)
    expect([fact('singlet'), fact('j'), fact('double')]).toEqual(['−2.000', '2.000', '0.500'])
    slide('U / t', 4)
    expect([fact('j'), fact('jlimit')]).toEqual(['0.828', '1.000'])
    slide('U / t', 10)
    expect([fact('j'), fact('jlimit'), fact('double')]).toEqual(['0.385', '0.400', '0.036'])
    slide('U / t', 20)
    expect([fact('j'), fact('jlimit'), fact('double')]).toEqual(['0.198', '0.200', '0.010'])
    for (const s of ['lowest singlet −2.000 eV, J = 2.000 eV and both on one site 0.500', 'J = 0.828 eV and 4t²/U = 1.000 eV',
      'J = 0.385 eV against 4t²/U = 0.400 eV, and both on one site 0.036', 'J = 0.198 eV against 0.200 eV, and both on one site 0.010']) expect(steps(2)).toContain(s)
  })

  it('the Faraday bench the try-this list points at', () => {
    render(<MagnetotransportLab lesson={lesson} />)
    press('Bench', 'Faraday isolator')
    press('Rotator', 'TGG at 1064 nm')
    press('Field', '1 T')
    slide('Error δ', 0)
    expect([fact('length'), fact('isolation')]).toEqual(['19.6', 'unlimited'])
    slide('Error δ', 1)
    expect(fact('isolation')).toBe('29.1 dB')
    slide('Error δ', 5)
    expect(fact('isolation')).toBe('15.2 dB')
  })
})
