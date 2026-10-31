/**
 * @vitest-environment jsdom
 *
 * The fibre lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import FibreLab from './FibreLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'fibres_and_multiplexing.json',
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

describe('FibreLab', () => {
  it('experiment 1: a single-mode fibre becomes multimode at 850 nm and with a wide core', () => {
    render(<FibreLab lesson={lesson} />)
    expect([fact('na'), fact('acc'), fact('v'), fact('kind'), fact('cutoff'), fact('mfd')])
      .toEqual(['0.121', '7.0°', '2.01', 'Single-mode', '1,297 nm', '10.3 µm'])
    press('Wavelength', '1310 nm')
    expect([fact('v'), fact('kind')]).toEqual(['2.38', 'Single-mode'])
    press('Wavelength', '850 nm')
    expect([fact('v'), fact('kind'), fact('modes')]).toEqual(['3.67', 'Multimode', '7'])
    slide('Core radius a', 25)
    expect([fact('v'), fact('modes')]).toEqual(['22.37', '250'])
    for (const s of ['NA = 0.121, acceptance angle 7.0°, V = 2.01 and Single-mode, with a cut-off wavelength of 1,297 nm and a mode field diameter of 10.3 µm',
      'Read V = 2.38', 'Read V = 3.67 and Multimode, about 7 modes', 'Read V = 22.37 and about 250 modes']) expect(steps(0)).toContain(s)
  })

  it('experiment 1, no guiding when the cladding index is not below the core', () => {
    render(<FibreLab lesson={lesson} />)
    slide('Cladding index n2', 1.47)
    expect(fact('kind')).toBe('no guiding')
  })

  it('experiment 2: the source width and the fibre type set the dispersion limit', () => {
    render(<FibreLab lesson={lesson} />)
    press('Bench', 'Dispersion')
    expect([fact('d'), fact('spread'), fact('limit'), fact('fits'), fact('pulse')])
      .toEqual(['17.46', '174.6 ps', '2.86 Gb/s', 'Too fast for this spread', '3.70'])
    press('Source linewidth', '0.01 nm')
    expect([fact('spread'), fact('limit'), fact('fits')]).toEqual(['17.5 ps', '28.64 Gb/s', 'Fits'])
    press('Fibre', 'Dispersion-shifted')
    expect([fact('d'), fact('limit'), fact('fits')]).toEqual(['0.00', 'no limit from D', 'Fits'])
    for (const s of ['D = 17.46 ps/(nm km), a spread of 174.6 ps, a bit-rate limit of 2.86 Gb/s and the verdict Too fast for this spread',
      '3.70 times wider', 'a spread of 17.5 ps, a limit of 28.64 Gb/s and the verdict Fits', 'Read D = 0.00, no limit from D and the verdict Fits']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: channels on the ITU grid, and capacity with two polarisations', () => {
    render(<FibreLab lesson={lesson} />)
    press('Bench', 'WDM')
    expect([fact('channels'), fact('capacity')]).toEqual(['44', '440 Gb/s'])
    press('Spacing', '50 GHz')
    expect([fact('channels'), fact('capacity')]).toEqual(['87', '870 Gb/s'])
    press('Rate per polarisation', '100 Gb/s')
    press('Polarisations', 'Two (PM)')
    expect(fact('capacity')).toBe('17.40 Tb/s')
    press('Band', 'L band')
    expect([fact('channels'), fact('capacity')]).toEqual(['142', '28.40 Tb/s'])
    for (const s of ['Read 44 channels and a total capacity of 440 Gb/s', 'Read 87 channels and 870 Gb/s', 'Read 17.40 Tb/s',
      'Read 142 channels and 28.40 Tb/s']) expect(steps(2)).toContain(s)
  })
})
