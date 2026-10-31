/**
 * @vitest-environment jsdom
 *
 * The coherence lab must mount, and the numbers the guided experiments ask
 * the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import CoherenceLab from './CoherenceLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'optical_coherence.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('CoherenceLab', () => {
  afterEach(cleanup)

  it('experiment 1: visibility, linewidth and coherence time', () => {
    render(<CoherenceLab lesson={lesson} />)
    pick('Bench', 'First order')
    pick('Line shape', 'Lorentzian')
    set('Coherence time in picoseconds', 1)
    set('Delay in picoseconds', 1)
    expect(read('Visibility |g1(τ)|')).toBe('0.368')
    expect(read('Linewidth (THz)')).toBe('0.318')
    expect(read('Coherence length cτc (µm)')).toBe('299.8')
    pick('Line shape', 'Gaussian')
    expect(read('Visibility |g1(τ)|')).toBe('0.208')
    expect(read('Linewidth (THz)')).toBe('0.664')
    pick('Line shape', 'Lorentzian')
    set('Coherence time in picoseconds', 2)
    expect(read('Visibility |g1(τ)|')).toBe('0.607')
    expect(read('Linewidth (THz)')).toBe('0.159')
    set('Delay in picoseconds', 2)
    expect(read('Visibility |g1(τ)|')).toBe('0.368')
    for (const v of ['0.368', '0.318', '299.8', '0.208', '0.664', '0.607', '0.159']) expect(steps(0)).toContain(v)
  })

  it('experiment 2: thermal, laser and one atom on the correlator', () => {
    render(<CoherenceLab lesson={lesson} />)
    pick('Bench', 'Correlator')
    pick('Source', 'Thermal')
    pick('Counting time', '40 µs')
    expect(read('Photons counted')).toBe('16068')
    expect(read('First bin, measured')).toBe('1.80')
    expect(read('First bin, theory')).toBe('1.79')
    expect(read('Last bin, measured')).toBe('0.99')
    pick('Source', 'Laser')
    expect(read('First bin, measured')).toBe('0.97')
    expect(read('Last bin, measured')).toBe('0.99')
    pick('Source', 'One atom')
    pick('Drive Ω', '1 per ns')
    expect(read('First bin, measured')).toBe('0.01')
    expect(read('First bin, theory')).toBe('0.01')
    pick('Drive Ω', '3 per ns')
    expect(read('First bin, measured')).toBe('0.06')
    expect(read('First bin, theory')).toBe('0.09')
    for (const v of ['16068', '1.80', '1.79', '0.99', '0.97', '0.01', '0.06', '0.09']) expect(steps(1)).toContain(v)
  }, 30000)

  it('experiment 3: scanning a Hong-Ou-Mandel dip', () => {
    render(<CoherenceLab lesson={lesson} />)
    pick('Bench', 'Hong-Ou-Mandel')
    set('Photon length sigma in picoseconds', 0.5)
    set('Indistinguishability D', 1)
    set('Delay between the photons in picoseconds', 0)
    expect(read('Coincidence probability')).toBe('0.000')
    expect(read('Coincidences in 10,000 pairs')).toBe('0')
    expect(read('Dip width (ps)')).toBe('1.665')
    set('Delay between the photons in picoseconds', 0.5)
    expect(read('Coincidence probability')).toBe('0.111')
    expect(read('Coincidences in 10,000 pairs')).toBe('1108')
    set('Delay between the photons in picoseconds', 3)
    expect(read('Coincidence probability')).toBe('0.500')
    expect(read('Coincidences in 10,000 pairs')).toBe('5010')
    set('Delay between the photons in picoseconds', 0)
    set('Indistinguishability D', 0.9)
    expect(read('Coincidence probability')).toBe('0.050')
    expect(read('Coincidences in 10,000 pairs')).toBe('499')
    set('Indistinguishability D', 0.5)
    expect(read('Coincidence probability')).toBe('0.250')
    expect(read('Coincidences in 10,000 pairs')).toBe('2537')
    for (const v of ['0.000', '0.111', '1108', '0.500', '5010', '0.050', '499', '0.250', '2537', '1.665']) expect(steps(2)).toContain(v)
  })

  it('every experiment names a bench the lab has', () => {
    const all = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const b of ['First order', 'Correlator', 'Hong-Ou-Mandel']) expect(all).toContain(b)
  })
})
