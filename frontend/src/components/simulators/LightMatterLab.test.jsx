/**
 * @vitest-environment jsdom
 *
 * The light and matter lab must mount, and the numbers the guided
 * experiments ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import LightMatterLab from './LightMatterLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'light_matter_interaction.json',
), 'utf8'))

/** The value printed beside a fact whose label starts with `label`. */
const read = (label) => {
  const dt = [...document.querySelectorAll('dt')].find((el) => el.textContent.startsWith(label))
  if (!dt) throw new Error(`no fact labelled ${label}`)
  return dt.nextElementSibling.textContent
}
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const bench = (name) => fireEvent.click(within(document.querySelector('[aria-label="Bench"]')).getByText(name))

describe('LightMatterLab', () => {
  afterEach(cleanup)

  it('experiment 1: Rabi oscillation, then the exact evolution', () => {
    render(<LightMatterLab lesson={lesson} />)
    set('Rabi frequency in units of omega0', 0.1)
    set('Detuning in units of omega0', 0)
    expect(read('Peak')).toBe('1.000')
    expect(read('π pulse time')).toBe('31.42')
    set('Detuning in units of omega0', 0.1)
    expect(read('Generalised Rabi')).toBe('0.141')
    expect(read('Peak')).toBe('0.500')
    set('Detuning in units of omega0', 0)
    expect(read('Largest gap from the RWA')).toBe('·')
    fireEvent.click(document.querySelector('input[aria-label="Show the exact evolution"]'))
    expect(read('Largest gap from the RWA')).toBe('0.026')
    expect(read('Exact resonance')).toBe('1.0025')
    set('Rabi frequency in units of omega0', 0.3)
    expect(read('Largest gap from the RWA')).toBe('0.079')
    expect(read('Exact resonance')).toBe('1.0216')
    expect(read('Bloch-Siegert estimate')).toBe('1.0225')
  })

  it('experiment 2: saturation and broadening', () => {
    render(<LightMatterLab lesson={lesson} />)
    bench('Bloch')
    set('Saturation parameter', 1)
    set('Detuning in units of Gamma', 0)
    expect(read('Steady ρee')).toBe('0.250')
    expect(read('ρee at Γt = 10')).toBe('0.250')
    set('Saturation parameter', 3)
    expect(read('Steady ρee')).toBe('0.375')
    expect(read('Line width')).toBe('2.000 Γ')
    set('Detuning in units of Gamma', 1)
    expect(read('Steady ρee')).toBe('0.188')
    set('Detuning in units of Gamma', 0)
    set('Saturation parameter', 20)
    expect(read('Steady ρee')).toBe('0.476')
  })

  it('experiment 3: the ladder and a revival', () => {
    render(<LightMatterLab lesson={lesson} />)
    bench('Jaynes-Cummings')
    set('Photon number n', 0)
    expect(read('Swap frequency')).toBe('2.000 g')
    expect(read('Swap period')).toBe('3.142')
    set('Photon number n', 3)
    expect(read('Swap frequency')).toBe('4.000 g')
    expect(read('Swap period')).toBe('1.571')
    fireEvent.click(within(document.querySelector('[aria-label="Field"]')).getByText('Coherent'))
    set('Mean photon number', 16)
    expect(read('Collapse time')).toBe('1.458')
    expect(read('Revival 2π√n̄')).toBe('25.13')
    expect(read('Revival peak')).toBe('25.98')
  })

  it('quotes in the guided steps exactly what the lab prints', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const v of ['1.000', '31.42', '0.141', '0.500', '0.026', '1.0025', '0.079', '1.0216', '1.0225',
      '0.250', '0.375', '2.000 Γ', '0.188', '0.476', '2.000 g', '3.142', '4.000 g', '1.571', '1.458', '25.13', '25.98']) {
      expect(steps).toContain(v)
    }
  })
})
