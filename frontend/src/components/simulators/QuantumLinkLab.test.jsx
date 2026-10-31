/**
 * @vitest-environment jsdom
 *
 * The quantum link lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import QuantumLinkLab from './QuantumLinkLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_links.json',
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

describe('QuantumLinkLab', () => {
  it('experiment 1: fibre against the repeaterless bound', () => {
    render(<QuantumLinkLab lesson={lesson} />)
    slide('Fibre length', 200)
    expect([fact('eta'), fact('plob'), fact('decoy'), fact('mu'), fact('share'), fact('tf')])
      .toEqual(['1.00 × 10⁻⁴', '1.44 × 10⁻⁴', '1.02 × 10⁻⁵', '0.78', '7.07%', '6.39 × 10⁻⁵'])
    slide('Fibre length', 300)
    expect([fact('decoy'), fact('share'), fact('tf'), fact('tfratio')]).toEqual(['8.04 × 10⁻⁸', '5.57%', '6.39 × 10⁻⁶', '4.43'])
    slide('Fibre length', 350)
    expect([fact('decoy'), fact('tf')]).toEqual(['none', '2.02 × 10⁻⁶'])
    slide('Fibre length', 675)
    expect(fact('tf')).toBe('2.35 × 10⁻¹¹')
    slide('Fibre length', 700)
    expect(fact('tf')).toBe('none')
    for (const s of ['transmittance η 1.00 × 10⁻⁴, the PLOB bound 1.44 × 10⁻⁴, decoy BB84 1.02 × 10⁻⁵ at a best μ of 0.78, its share of PLOB 7.07% and the twin field 6.39 × 10⁻⁵',
      'decoy BB84 8.04 × 10⁻⁸, its share 5.57%, the twin field 6.39 × 10⁻⁶ and twin field over PLOB 4.43',
      'Read decoy BB84 none', 'twin field 2.02 × 10⁻⁶', 'twin field 2.35 × 10⁻¹¹', 'read the twin field none']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: a beam through the air, and the sky behind it', () => {
    render(<QuantumLinkLab lesson={lesson} />)
    press('Bench', 'Free space')
    press('Range', '10 km')
    press('Turbulence', 'Still air')
    expect([fact('w'), fact('geo')]).toEqual(['11.1 cm', '0.9 dB'])
    press('Turbulence', 'r0 = 5 cm')
    expect([fact('w'), fact('geo')]).toEqual(['22.6 cm', '4.9 dB'])
    press('Range', '144 km')
    press('Turbulence', 'r0 = 2 cm')
    expect([fact('w'), fact('geo'), fact('total')]).toEqual(['7.25 m', '34.2 dB', '48.6 dB'])
    press('Sky', 'Night')
    press('Wavelength', '850 nm')
    press('Filtering', 'Wide')
    slide('Link loss', 15)
    expect([fact('bg'), fact('sig'), fact('qber'), fact('key')]).toEqual(['2.28 × 10⁻⁴', '1.58 × 10⁻²', '1.70%', 'survives'])
    press('Sky', 'Day')
    expect([fact('bg'), fact('qber'), fact('key')]).toEqual(['11.4', '49.93%', 'none'])
    press('Filtering', 'Narrow')
    expect([fact('bg'), fact('qber')]).toEqual(['7.60 × 10⁻³', '16.91%'])
    press('Wavelength', '1550 nm')
    expect([fact('bg'), fact('qber'), fact('key')]).toEqual(['1.39 × 10⁻³', '4.95%', 'survives'])
    slide('Link loss', 20)
    expect([fact('qber'), fact('key')]).toEqual(['11.64%', 'none'])
    for (const s of ['beam radius at the telescope 11.1 cm and the geometric loss 0.9 dB', 'beam radius 22.6 cm and the geometric loss 4.9 dB',
      'beam radius 7.25 m, the geometric loss 34.2 dB and with air 48.6 dB',
      'background per gate 2.28 × 10⁻⁴, the signal per gate 1.58 × 10⁻², the QBER 1.70% and the key survives',
      'background 11.4, the QBER 49.93% and the key none', 'background 7.60 × 10⁻³ and the QBER 16.91%',
      'background 1.39 × 10⁻³, the QBER 4.95% and the key survives', 'QBER 11.64% and the key none']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: a satellite pass in both directions', () => {
    render(<QuantumLinkLab lesson={lesson} />)
    press('Bench', 'Satellite')
    slide('Elevation', 90)
    press('Direction', 'Downlink')
    expect([fact('d'), fact('beam'), fact('geo'), fact('total'), fact('fibre')]).toEqual(['500 km', '2.50 m', '9.6 dB', '10.1 dB', '100 dB'])
    press('Direction', 'Uplink')
    expect([fact('total'), fact('aperture'), fact('turb')]).toEqual(['23.2 dB', '12.0 dB', '1.2 dB'])
    slide('Elevation', 20)
    expect([fact('d'), fact('r0'), fact('total'), fact('fibre')]).toEqual(['1193 km', '9.9 cm', '33.8 dB', '239 dB'])
    press('Direction', 'Downlink')
    expect(fact('total')).toBe('18.4 dB')
    slide('Elevation', 10)
    expect([fact('d'), fact('total'), fact('turb')]).toEqual(['1695 km', '22.9 dB', '5.7 dB'])
    for (const s of ['slant range 500 km, the beam radius on arrival 2.50 m, the geometric loss 9.6 dB, the total 10.1 dB and fibre of the same length 100 dB',
      'total 23.2 dB, the uplink extra for the telescope 12.0 dB and for turbulence 1.2 dB',
      'slant range 1193 km, the Fried parameter r0 9.9 cm, the uplink total 33.8 dB and fibre of the same length 239 dB', 'read the total 18.4 dB',
      'slant range 1695 km, the downlink total 22.9 dB and the uplink extra for turbulence 5.7 dB']) expect(steps(2)).toContain(s)
  })
})
