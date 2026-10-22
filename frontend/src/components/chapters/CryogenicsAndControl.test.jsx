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
import { STAGES, addedNoisePhotons, excitedPopulation, heatBudget, leakage, nbar, photonsAtQubit, piPulseNs, readoutError, readoutSnr, temperatureFromPhotons } from './figures/cryoMath.js'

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
