/**
 * @vitest-environment jsdom
 *
 * The optical bench lab must mount, and the numbers the guided experiments
 * ask the reader to read must be the numbers the lab shows.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import OpticalBenchLab from './OpticalBenchLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'optical_bench.json',
), 'utf8'))

const read = (label) => screen.getByText(label).nextElementSibling.textContent
const set = (label, value) => fireEvent.change(document.querySelector(`input[aria-label="${label}"]`), { target: { value: String(value) } })
const pick = (group, name) => fireEvent.click(within(document.querySelector(`[aria-label="${group}"]`)).getByText(name))
const press = (re) => fireEvent.click(screen.getByRole('button', { name: re }))

describe('OpticalBenchLab', () => {
  afterEach(cleanup)

  it('experiment 1: three polarisers', () => {
    render(<OpticalBenchLab lesson={lesson} />)
    pick('Bench', 'Polarisation')
    pick('Source', 'Lamp, unpolarised')
    pick('Slot 3', 'Polariser')
    expect(read('Expected power')).toBe('0.000 mW')
    pick('Slot 2', 'Polariser')
    expect(read('Expected power')).toBe('0.125 mW')
    expect(read('Meter reading')).toBe('0.128 mW')
    press(/Sweep the last element/)
    expect(read('Fitted largest power')).toBe('0.250 mW')
    expect(read('Angle of the largest')).toBe('44.7°')
    expect(screen.getByRole('table', { name: 'Polarisation sweep readings' }).querySelectorAll('tbody tr')).toHaveLength(13)
    set('Slot 2 angle in degrees', 0)
    expect(read('Expected power')).toBe('0.000 mW')
  })

  it('the polarisation bench describes the light at the meter', () => {
    render(<OpticalBenchLab lesson={lesson} />)
    pick('Slot 1', 'Half wave')
    set('Slot 1 angle in degrees', 22.5)
    expect(read('Light at the meter')).toBe('linear at 45°')
    expect(read('Expected power')).toBe('1.000 mW')
    pick('Slot 1', 'Quarter wave')
    set('Slot 1 angle in degrees', 45)
    expect(read('Light at the meter')).toBe('circular')
    pick('Slot 2', 'Polariser')
    expect(read('Expected power')).toBe('0.500 mW')
  })

  it('experiment 2: counting fringes, then a coherence length', () => {
    render(<OpticalBenchLab lesson={lesson} />)
    pick('Bench', 'Michelson')
    pick('Source', 'HeNe laser')
    set('Mirror travel in micrometres', 25)
    expect(read('Fringes counted')).toBe('79')
    expect(read('Wavelength, 2d / N')).toBe('632.9 nm')
    set('Mirror travel in micrometres', 50)
    expect(read('Fringes counted')).toBe('158')
    expect(read('Wavelength, 2d / N')).toBe('632.9 nm')
    pick('Source', 'Red LED')
    set('Path difference in micrometres', 20)
    expect(read('Visibility at Δ')).toBe('0.365')
    expect(read('Coherence length (typical)')).toBe('19.8 µm')
    press(/Measure visibility/)
    expect(read('Fitted coherence length')).toBe('19.6 µm')
  })

  it('a laser coherence length is reported as a bound, not a number', () => {
    render(<OpticalBenchLab lesson={lesson} />)
    pick('Bench', 'Michelson')
    press(/Measure visibility/)
    expect(read('Fitted coherence length')).toBe('longer than 1 cm')
  })

  it('experiment 3: Mach-Zehnder visibility and single photons', () => {
    render(<OpticalBenchLab lesson={lesson} />)
    pick('Bench', 'Mach-Zehnder')
    pick('Source', 'HeNe laser')
    set('Phase phi in degrees', 60)
    expect(read('Port A')).toBe('0.750 mW')
    expect(read('Port B')).toBe('0.250 mW')
    expect(read('A + B')).toBe('1.000 mW')
    set('Polarisation turn beta in degrees', 60)
    expect(read('Visibility')).toBe('0.500')
    expect(read('Port A')).toBe('0.625 mW')
    press(/Sweep the phase/)
    expect(read('Fitted visibility')).toBe('0.506')
    set('Polarisation turn beta in degrees', 0)
    pick('Photons sent', '1,000')
    expect(read('Clicks at A')).toBe('764')
    expect(read('Clicks at B')).toBe('236')
    pick('Photons sent', '10,000')
    expect(read('Clicks at A')).toBe('7528')
    expect(read('Clicks at B')).toBe('2472')
  })

  it('every experiment step names a bench the lab has', () => {
    const steps = lesson.guided_experiments.flatMap((e) => e.steps).join(' ')
    for (const b of ['Polarisation bench', 'Michelson bench', 'Mach-Zehnder bench']) expect(steps).toContain(b)
  })
})
