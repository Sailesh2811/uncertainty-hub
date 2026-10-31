/**
 * @vitest-environment jsdom
 *
 * The field modes lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import FieldModesLab from './FieldModesLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'field_quantisation.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('FieldModesLab', () => {
  afterEach(cleanup)

  it('experiment 1: the modes of a cavity', () => {
    render(<FieldModesLab lesson={lesson} />)
    pick('Bench', 'Cavity')
    set('Mirror spacing L in centimetres', 2.5)
    expect(read('Lowest mode')).toBe('5.996 GHz')
    expect(read('First five modes (GHz)')).toBe('6.00, 11.99, 17.99, 23.98, 29.98')
    set('Mirror spacing L in centimetres', 5)
    expect(read('Lowest mode')).toBe('2.998 GHz')
    set('Mirror spacing L in centimetres', 3)
    pick('Count up to', '30 GHz')
    expect(read('Cube modes, exact')).toBe('156')
    expect(read('Formula 8πf³V/3c³')).toBe('226.7')
    expect(read('Exact / formula')).toBe('0.688')
    pick('Count up to', '200 GHz')
    expect(read('Cube modes, exact')).toBe('63,508')
    expect(read('Formula 8πf³V/3c³')).toBe('67,160')
    expect(read('Exact / formula')).toBe('0.946')
    for (const v of ['5.996 GHz', '6.00, 11.99, 17.99, 23.98 and 29.98', '2.998 GHz', '156', '226.7', '0.688', '63,508', '67,160', '0.946']) {
      expect(steps(0)).toContain(v)
    }
  })

  it('experiment 2: the vacuum field of three cavities', () => {
    render(<FieldModesLab lesson={lesson} />)
    pick('Bench', 'Field per photon')
    pick('Cavity', '3D microwave cavity')
    expect(read('Vacuum field E1 (V/m)')).toBe('2.05 × 10⁻⁴')
    expect(read('g/2π for a dipole e·a0')).toBe('2.62 Hz')
    pick('Cavity', 'Coplanar resonator')
    expect(read('Vacuum field E1 (V/m)')).toBe('0.555')
    expect(read('g/2π for a dipole e·a0')).toBe('7.10 kHz')
    pick('Cavity', 'Optical microcavity')
    expect(read('Vacuum field E1 (V/m)')).toBe('2.69 × 10⁵')
    expect(read('g/2π for a dipole e·a0')).toBe('3.44 GHz')
    pick('Cavity', 'Coplanar resonator')
    set('Photons in the mode n', 1)
    expect(read('rms field with n photons (V/m)')).toBe('0.961')
    set('Photons in the mode n', 0)
    pick('Cavity', '3D microwave cavity')
    pick('Temperature', '20 mK')
    expect(read('Thermal photons n̄')).toBe('5.07 × 10⁻⁸')
    pick('Temperature', '300 K')
    expect(read('Thermal photons n̄')).toBe('892')
    for (const v of ['2.05 × 10⁻⁴', '2.62 Hz', '0.555', '7.10 kHz', '2.69 × 10⁵', '3.44 GHz', '0.961', '5.07 × 10⁻⁸', '892']) {
      expect(steps(1)).toContain(v)
    }
  })

  it('experiment 3: the Casimir pressure', () => {
    render(<FieldModesLab lesson={lesson} />)
    pick('Bench', 'Casimir')
    const gap = (i) => set('Gap d between the mirrors', i)
    gap(6)
    pick('Plate area', '1 cm²')
    expect(read('Pressure (Pa)')).toBe('1.30 × 10⁻³')
    expect(read('Force (N)')).toBe('1.30 × 10⁻⁷')
    gap(5)
    expect(read('Pressure (Pa)')).toBe('0.0208')
    gap(3)
    expect(read('Pressure (Pa)')).toBe('13.0')
    gap(0)
    expect(read('Pressure (Pa)')).toBe('1.30 × 10⁵')
    expect(read('Fraction of an atmosphere')).toBe('1.28')
    for (const v of ['1 µm', '1.30 × 10⁻³', '1.30 × 10⁻⁷', '500 nm', '0.0208', '100 nm', '13.0', '10 nm', '1.30 × 10⁵', '1.28']) {
      expect(steps(2)).toContain(v)
    }
  })
})
