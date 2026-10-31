/**
 * @vitest-environment jsdom
 *
 * The photodetection lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import PhotodetectionLab from './PhotodetectionLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'quantum_photodetection.json',
), 'utf8'))

/** The value printed beside a fact whose label starts with `label`. */
const read = (label) => {
  const dt = [...document.querySelectorAll('dt')].find((el) => el.textContent.startsWith(label))
  if (!dt) throw new Error(`no fact labelled ${label}`)
  return dt.nextElementSibling.textContent
}
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const group = (name) => within(document.querySelector(`[aria-label="${name}"]`))
const pk = (k) => document.querySelector(`td[data-k="${k}"]`).textContent

describe('PhotodetectionLab', () => {
  afterEach(cleanup)

  it('experiment 1: loss changes the counts, not g2', () => {
    render(<PhotodetectionLab lesson={lesson} />)
    set('Photon number N', 2)
    expect(pk(2)).toBe('1.000')
    expect(read('Fano factor')).toBe('0.000')
    expect(read('g2, number resolving')).toBe('0.500')
    set('Detection efficiency eta', 0.5)
    expect([pk(0), pk(1), pk(2)]).toEqual(['0.250', '0.500', '0.250'])
    expect(read('Fano factor')).toBe('0.500')
    expect(read('g2, number resolving')).toBe('0.500')

    fireEvent.click(group('State').getByText('Coherent'))
    expect(pk(0)).toBe('0.368')
    expect(read('Fano factor')).toBe('1.000')
    expect(read('g2, number resolving')).toBe('1.000')

    fireEvent.click(group('State').getByText('Thermal'))
    expect(read('Mean counts')).toBe('1.000')
    expect(read('Fano factor')).toBe('2.000')
    expect(read('g2, number resolving')).toBe('2.000')

    fireEvent.click(group('State').getByText('Fock |N⟩'))
    set('Photon number N', 1)
    fireEvent.click(group('Dark count').getByText('10⁻⁴'))
    expect(read('g2, two click detectors')).toBe('0.0008')
    fireEvent.click(group('Dark count').getByText('10⁻²'))
    expect(read('g2, two click detectors')).toBe('0.0762')
  })

  it('experiment 2: shot noise and squeezing on a homodyne', () => {
    render(<PhotodetectionLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Homodyne'))
    expect(read('Noise vs shot noise, exact')).toBe('0.00 dB')
    expect(read('Noise vs shot noise, sampled')).toBe('0.09 dB')
    expect(read('Difference-count variance')).toBe('1,000,000')

    fireEvent.click(group('Signal').getByText('Squeezed'))
    expect(read('Noise vs shot noise, exact')).toBe('−10.00 dB')
    expect(read('Noise vs shot noise, sampled')).toBe('−9.91 dB')
    expect(read('Difference-count variance')).toBe('100,000')
    set('Local oscillator phase theta', 90)
    expect(read('Noise vs shot noise, exact')).toBe('10.00 dB')
    set('Local oscillator phase theta', 0)
    set('Homodyne efficiency eta', 0.9)
    expect(read('Noise vs shot noise, exact')).toBe('−7.21 dB')

    fireEvent.click(group('Signal').getByText('Coherent, α = 2'))
    set('Homodyne efficiency eta', 1)
    expect(read('Noise vs shot noise, exact')).toBe('0.00 dB')
    expect(read('Mean of')).toBe('2.828')
    set('Local oscillator phase theta', 60)
    expect(read('Mean of')).toBe('1.414')
  })

  it('experiment 3: the floor efficiency sets', () => {
    render(<PhotodetectionLab lesson={lesson} />)
    fireEvent.click(group('Mode').getByText('Efficiency'))
    expect(read('Measured squeezing')).toBe('−7.21 dB')
    expect(read('Measured anti-squeezing')).toBe('9.59 dB')
    expect(read('Floor at this η')).toBe('−10.00 dB')
    set('Injected squeezing in decibels', 20)
    set('Total efficiency eta', 0.95)
    expect(read('Measured squeezing')).toBe('−12.25 dB')
    expect(read('Floor at this η')).toBe('−13.01 dB')
    set('Injected squeezing in decibels', 15)
    set('Total efficiency eta', 0.97)
    expect(read('Measured squeezing')).toBe('−12.17 dB')
    expect(read('η needed to see 15 dB')).toBe('0.968')
  })

  it('the guided experiments quote the values the lab shows', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of [
      '1.000', '0.000', '0.500', '0.250', '0.368', '2.000', '0.0008', '0.0762',
      '0.00 dB', '0.09 dB', '1,000,000', '−10.00 dB', '−9.91 dB', '100,000', '10.00 dB', '−7.21 dB', '2.828', '1.414',
      '9.59 dB', '−12.25 dB', '−13.01 dB', '−12.17 dB', '0.968',
    ]) {
      expect(steps).toContain(v)
    }
  })
})
