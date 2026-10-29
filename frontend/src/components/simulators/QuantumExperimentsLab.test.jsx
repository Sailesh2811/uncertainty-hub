/**
 * @vitest-environment jsdom
 *
 * The quantum experiments lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import QuantumExperimentsLab from './QuantumExperimentsLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'experiments_showing_quantum.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const bench = (name) => fireEvent.click(group('Bench').getByText(name))
const column = (title, i) => [...document.querySelectorAll(`table[aria-label="${title}"] tbody tr`)].map((r) => r.children[i].textContent)

describe('QuantumExperimentsLab', () => {
  afterEach(cleanup)

  it('experiment 1: Planck constant on caesium, then sodium and zinc', () => {
    render(<QuantumExperimentsLab lesson={lesson} />)
    expect(column('Photoelectric readings', 2)).toEqual(['1.276', '0.946', '0.704', '0.127', '0.035'])
    expect(read('Planck constant h')).toBe('(6.66 ± 0.10) × 10⁻³⁴ J s')
    expect(read('Work function φ')).toBe('2.14 ± 0.04 eV')
    expect(read('z, in standard errors')).toBe('0.3')
    fireEvent.click(group('Cathode').getByText('Sodium'))
    expect(column('Photoelectric readings', 2).slice(3)).toEqual(['no current', 'no current'])
    expect(read('Planck constant h')).toBe('(6.84 ± 0.20) × 10⁻³⁴ J s')
    expect(read('z, in standard errors')).toBe('1.1')
    fireEvent.click(group('Cathode').getByText('Zinc'))
    expect(document.querySelector('[data-no-fit]')).not.toBeNull()
  })

  it('experiment 2: Franck-Hertz maxima, then the Rydberg constant on two gratings', () => {
    render(<QuantumExperimentsLab lesson={lesson} />)
    bench('Franck-Hertz')
    expect(read('Maxima found (V)')).toBe('6.93, 11.77, 16.66, 21.52, 26.44')
    expect(read('Spacing E₁')).toBe('4.876 ± 0.007 eV')
    expect(read('Line the atoms emit')).toBe('254.3 nm')
    expect(read('z, in standard errors')).toBe('−1.5')
    bench('Balmer')
    expect(column('Balmer readings', 2)[0]).toBe('23.22')
    expect(read('Rydberg constant R')).toBe('(1.0990 ± 0.0025) × 10⁷ per m')
    expect(read('z, in standard errors')).toBe('0.9')
    fireEvent.click(group('Grating').getByText('1200 per mm'))
    expect(column('Balmer readings', 2)[0]).toBe('52.00')
    expect(read('Rydberg constant R')).toBe('(1.0977 ± 0.0010) × 10⁷ per m')
  })

  it('experiment 3: an unlucky Compton run, a new run, then a band gap', () => {
    render(<QuantumExperimentsLab lesson={lesson} />)
    bench('Compton')
    expect(read('Compton wavelength h/mₑc')).toBe('2.373 ± 0.027 pm')
    expect(read('z, in standard errors')).toBe('−2.0')
    fireEvent.click(screen.getByText('New seed'))
    fireEvent.click(screen.getByText('New seed'))
    expect(screen.getByText('seed 3')).toBeTruthy()
    expect(read('Compton wavelength h/mₑc')).toBe('2.402 ± 0.035 pm')
    expect(read('z, in standard errors')).toBe('−0.7')
    fireEvent.click(screen.getByText('Back to seed 1'))
    bench('Band gap')
    expect(read('Readings in the fit')).toBe('17')
    expect(read('Band gap Eg')).toBe('1.431 ± 0.007 eV')
    expect(read('Absorption edge')).toBe('867 nm')
    fireEvent.click(group('Semiconductor').getByText('InP'))
    expect(read('Band gap Eg')).toBe('1.351 ± 0.007 eV')
    expect(read('Accepted')).toBe('1.344 eV')
  })

  it('offers the readings as CSV', () => {
    render(<QuantumExperimentsLab lesson={lesson} />)
    const csv = document.querySelector('[data-csv]').textContent.split('\n')
    expect(csv[0]).toBe('λ (nm),f (10¹⁴ Hz),Vs (V)')
    expect(csv[1]).toBe('365.015,8.2132,1.276')
    expect(csv).toHaveLength(6)
  })

  it('every number in the guided steps appears in this test', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const n of ['1.276, 0.946, 0.704, 0.127 and 0.035', '(6.66 ± 0.10) × 10⁻³⁴ J s', '2.14 ± 0.04 eV', 'z = 0.3',
      '(6.84 ± 0.20) × 10⁻³⁴ J s', 'z = 1.1', '6.93, 11.77, 16.66, 21.52, 26.44', '4.876 ± 0.007 eV', '254.3 nm', 'z = −1.5',
      '23.22°', '(1.0990 ± 0.0025) × 10⁷ per m', 'z = 0.9', '52.00°', '(1.0977 ± 0.0010) × 10⁷ per m',
      '2.373 ± 0.027 pm', 'z = −2.0', '2.402 ± 0.035 pm', 'z = −0.7', '17 readings', '1.431 ± 0.007 eV', '867 nm',
      '1.351 ± 0.007 eV', '1.344 eV']) {
      expect(steps).toContain(n)
    }
  })
})
