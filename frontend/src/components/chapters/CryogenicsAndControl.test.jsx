/**
 * @vitest-environment jsdom
 *
 * Chapter test for the fifth hardware chapter, plus cryoMath.js against the
 * numbers the prose quotes: thermal photons per plate, the 60 dB effective
 * temperature, the wiring wall, the pi pulse, and the amplifier chain.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CryogenicsAndControl from './CryogenicsAndControl.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { LINE_LOAD, STAGES, addedNoisePhotons, excitedPopulation, heatBudget, leakage, nbar, photonsAtQubit, piPulseNs, rabiAngleDeg, readoutError, readoutSnr, temperatureFromPhotons } from './figures/cryoMath.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }

describe('CryogenicsAndControl', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('cryogenics_and_control')
    expect(pages.filter((p) => !p.practice).length).toBe(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<CryogenicsAndControl page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })
  it('numbers its figures', () => {
    render(<CryogenicsAndControl page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })
  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(join(here, '..', '..', '..', '..', 'backend', 'content', 'hardware', 'cryogenics_and_control.json'), 'utf8')
    expect(json).not.toContain('—')
  })
})

describe('cryo arithmetic', () => {
  it('thermal photons at 5 GHz: 16 at 4 K, 0.1 at 100 mK, negligible at 15 mK', () => {
    expect(nbar(5, 4)).toBeCloseTo(16, 0)
    expect(nbar(5, 0.1)).toBeCloseTo(0.1, 1)
    expect(nbar(5, 0.015)).toBeLessThan(1e-6)
    expect(excitedPopulation(5, 0.1)).toBeCloseTo(0.08, 1)
  })
  it('60 dB of attenuation leaves a few thousandths of a photon, about 40 mK', () => {
    const n = photonsAtQubit(5)
    expect(n).toBeGreaterThan(1e-3)
    expect(n).toBeLessThan(1e-2)
    const t = temperatureFromPhotons(5, n)
    expect(t).toBeGreaterThan(0.03)
    expect(t).toBeLessThan(0.06)
  })
  it('the 4 K plate is the wiring wall near a thousand lines', () => {
    const small = heatBudget(100, 1), big = heatBudget(1000, 1)
    const fourK = STAGES.find((s) => s.key === '4K')
    expect(small.load['4K']).toBeLessThan(fourK.power)
    expect(big.load['4K']).toBeGreaterThan(fourK.power)
    // 4 K fills before the mixing chamber does.
    const mxc = STAGES.find((s) => s.key === 'mxc')
    expect(big.load['4K'] / fourK.power).toBeGreaterThan(big.load.mxc / mxc.power)
  })
  it('a 25 MHz drive is a 20 ns pi pulse and DRAG cuts leakage a hundredfold', () => {
    expect(piPulseNs(25)).toBeCloseTo(20, 5)
    expect(leakage(25, -250) / leakage(25, -250, true)).toBeCloseTo(100, 5)
  })
  it('the parametric amplifier takes a one microsecond readout from over ten percent error to under one', () => {
    const hemt = readoutError(readoutSnr(5, 1, 1, 0.3, addedNoisePhotons(2, 7)))
    const jpa = readoutError(readoutSnr(5, 1, 1, 0.3, 0.5))
    expect(hemt).toBeGreaterThan(0.1)
    expect(jpa).toBeLessThan(0.01)
  })
})

describe('the worked examples and self checks added in the ten part rewrite', () => {
  it('the still at 1 K: about 3.7 photons and 44 percent excited', () => {
    expect(nbar(5, 1)).toBeCloseTo(3.7, 1)
    expect(excitedPopulation(5, 1)).toBeCloseTo(0.44, 2)
  })
  it('a 20 GHz qubit: 0.007 percent at 100 mK, about 2 percent at 250 mK', () => {
    expect(excitedPopulation(20, 0.1)).toBeCloseTo(6.8e-5, 6)
    expect(excitedPopulation(5, 0.1) / excitedPopulation(20, 0.1)).toBeGreaterThan(1000)
    expect(nbar(20, 0.25)).toBeCloseTo(0.022, 3)
    expect(excitedPopulation(20, 0.25)).toBeCloseTo(0.021, 3)
    const cp = STAGES.find((s) => s.key === 'cp'), mxc = STAGES.find((s) => s.key === 'mxc')
    expect(cp.power / mxc.power).toBeCloseTo(20, 5)
  })
  it('the mixing chamber alone would take about 1300 lines', () => {
    const mxc = STAGES.find((s) => s.key === 'mxc')
    expect(mxc.power / LINE_LOAD.mxc).toBeCloseTo(1333, 0)
  })
  it('the wiring wall: 600 qubits, 750 lines, 1.5 W on 4 K, 11 uW on the mixing chamber', () => {
    const b = heatBudget(600, 1)
    expect(b.lines).toBe(750)
    expect(b.readout).toBe(75)
    expect(b.load['4K']).toBeCloseTo(1.5, 6)
    expect(b.load.mxc).toBeCloseTo(11.25e-6, 9)
    expect(heatBudget(599, 1).load['4K']).toBeLessThan(1.5)
    // Three lines per qubit: the wall moves to about 330.
    expect(heatBudget(331, 3).load['4K']).toBeLessThan(1.5)
    expect(heatBudget(333, 3).load['4K']).toBeGreaterThan(1.5)
    // Multiplexed drive, four qubits per line: about 857.
    expect(heatBudget(856, 0.25).load['4K']).toBeLessThan(1.5)
    expect(heatBudget(857, 0.25).load['4K']).toBeGreaterThan(1.5)
  })
  it('the pi pulse: 20 ns at 25 MHz, 1 percent leakage square, 0.01 with DRAG; 10 ns and 4 percent at 50 MHz', () => {
    expect(leakage(25, -250)).toBeCloseTo(0.01, 6)
    expect(leakage(25, -250, true)).toBeCloseTo(1e-4, 8)
    expect(piPulseNs(50)).toBeCloseTo(10, 6)
    expect(leakage(50, -250)).toBeCloseTo(0.04, 6)
    expect(piPulseNs(10)).toBeCloseTo(50, 6)
    expect(rabiAngleDeg(25, 10)).toBeCloseTo(90, 6)
  })
  it('60 dB: 0.0044 photons, 44 mK, 0.4 percent excited; 40 dB spread evenly: 0.19 photons, 130 mK, 14 percent', () => {
    expect(nbar(5, 300)).toBeCloseTo(1250, -1)
    const n = photonsAtQubit(5)
    expect(n).toBeCloseTo(0.0044, 4)
    const t = temperatureFromPhotons(5, n)
    expect(t).toBeCloseTo(0.044, 3)
    expect(excitedPopulation(5, t)).toBeCloseTo(0.0044, 3)
    const n40 = photonsAtQubit(5, { '4K': 40 / 3, still: 0, cp: 40 / 3, mxc: 40 / 3 })
    expect(n40).toBeCloseTo(0.19, 2)
    expect(temperatureFromPhotons(5, n40)).toBeCloseTo(0.13, 2)
    expect(excitedPopulation(5, temperatureFromPhotons(5, n40))).toBeCloseTo(0.14, 2)
  })
  it('readout: 10 dB of first stage gain gives 1.1 photons and 1.7 percent at 1 us', () => {
    const hemt = addedNoisePhotons(2, 7)
    expect(0.5 + hemt / 10).toBeCloseTo(1.1, 1)
    const low = readoutSnr(5, 1, 1, 0.3, 0.5 + hemt / 10), high = readoutSnr(5, 1, 1, 0.3, 0.5 + hemt / 100)
    expect(1 - low / high).toBeCloseTo(0.14, 2)
    expect(readoutError(low)).toBeCloseTo(0.017, 3)
  })
  it('integration time: 3.2 us without the parametric amplifier, 0.7 us with it, SNR 7 at 4 us', () => {
    const hemt = addedNoisePhotons(2, 7), jpa = 0.5 + hemt / 100
    expect(readoutSnr(5, 1, 1, 0.3, hemt)).toBeCloseTo(1.6, 1)
    expect(readoutError(readoutSnr(5, 1, 1, 0.3, hemt))).toBeCloseTo(0.12, 2)
    expect(readoutError(readoutSnr(5, 1, 3.1, 0.3, hemt))).toBeGreaterThan(0.02)
    expect(readoutError(readoutSnr(5, 1, 3.2, 0.3, hemt))).toBeLessThan(0.02)
    expect(readoutSnr(5, 1, 1, 0.3, jpa)).toBeCloseTo(3.5, 1)
    expect(readoutError(readoutSnr(5, 1, 0.6, 0.3, jpa))).toBeGreaterThan(0.02)
    expect(readoutError(readoutSnr(5, 1, 0.7, 0.3, jpa))).toBeLessThan(0.02)
    expect(readoutSnr(5, 1, 4, 0.3, jpa)).toBeCloseTo(7.0, 1)
    expect(readoutError(readoutSnr(5, 1, 4, 0.3, jpa))).toBeLessThan(1e-6)
  })
})
