/**
 * @vitest-environment jsdom
 *
 * The polarisation qubit lab shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import PolarisationQubitLab from './PolarisationQubitLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'intermediate', 'polarisation_optics_and_detectors.json',
), 'utf8'))

afterEach(cleanup)

// Groups are found by aria-label rather than getByRole: guided experiment
// text may be typeset by KaTeX, and jsdom's <math> elements break the
// accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('PolarisationQubitLab', () => {
  it('experiment 1: wave plates as gates', () => {
    render(<PolarisationQubitLab lesson={lesson} />)
    press('Alice sends', 'H')
    press('Fibre turn', '0°')
    press('Wave plate', 'Half wave')
    press('Fast axis', '22.5°')
    expect([fact('state'), fact('transmit')]).toEqual(['|D⟩', '0.500'])
    press('Fast axis', '45°')
    expect([fact('state'), fact('transmit')]).toEqual(['|V⟩', '0.000'])
    press('Wave plate', 'Quarter wave')
    press('Fast axis', '−45°')
    expect([fact('state'), fact('transmit')]).toEqual(['|R⟩', '0.500'])
    press('Alice sends', 'D')
    press('Fast axis', '0°')
    expect(fact('state')).toBe('|R⟩')
    for (const s of ['state |D⟩ and transmitted 0.500', 'state |V⟩ and transmitted 0.000', 'state |R⟩ and transmitted 0.500', 'Read state |R⟩']) {
      expect(steps(0)).toContain(s)
    }
  })

  it('experiment 2: drift and a blind basis', () => {
    render(<PolarisationQubitLab lesson={lesson} />)
    press('Alice sends', 'D')
    press('Fibre turn', '0°')
    press('Wave plate', 'Half wave')
    press('Fast axis', '22.5°')
    expect(fact('transmit')).toBe('1.000')
    press('Fibre turn', '20°')
    expect(fact('transmit')).toBe('0.970')
    press('Fibre turn', '90°')
    expect(fact('transmit')).toBe('0.500')
    press('Alice sends', 'H')
    press('Wave plate', 'None')
    expect([fact('state'), fact('transmit')]).toEqual(['|H⟩', '1.000'])
    for (const s of ['Read transmitted 1.000', 'Read transmitted 0.970', 'an error of 3.02%', 'Read transmitted 0.500', 'state |H⟩ and transmitted 1.000']) {
      expect(steps(1)).toContain(s)
    }
  })

  it('experiment 3: detectors at the end of a link', () => {
    render(<PolarisationQubitLab lesson={lesson} />)
    press('Bench', 'Detector')
    press('Detector', 'InGaAs SPAD')
    press('Channel loss', '20 dB')
    press('Mean photons μ', '0.5')
    expect([fact('y0'), fact('gain'), fact('qber')]).toEqual(['1.00 × 10⁻⁶', '5.26 × 10⁻⁴', '3.43%'])
    press('Detector', 'SNSPD')
    expect([fact('gain'), fact('qber')]).toEqual(['4.49 × 10⁻³', '1.00%'])
    press('Detector', 'InGaAs SPAD')
    press('Channel loss', '40 dB')
    expect(fact('qber')).toBe('11.11%')
    expect(fact('limit')).toBe('39.9 dB')
    press('Detector', 'SNSPD')
    expect(fact('limit')).toBe('70.6 dB')
    for (const s of ['dark clicks per gate 1.00 × 10⁻⁶, gain Q 5.26 × 10⁻⁴ and QBER 3.43%', 'gain Q 4.49 × 10⁻³ and QBER 1.00%',
      'Read QBER 11.11%', '39.9 dB', 'read 70.6 dB']) {
      expect(steps(2)).toContain(s)
    }
  })
})
