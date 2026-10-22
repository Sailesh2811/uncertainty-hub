/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at the first hardware chapter. Nothing else in
 * the suite mounts it, so a bad import ships silently without this. The
 * transmon arithmetic is asserted here too: every figure and the lab read
 * from transmonMath.js, so one wrong constant is wrong in five places.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QubitModalities from './QubitModalities.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { design, chargeDispersion, regime, f01 } from './figures/transmonMath.js'
import { MODALITIES, MODALITY_BY_KEY, opsPerLifetime } from './figures/modalities.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
}))
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }

describe('QubitModalities', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('qubit_modalities')
    expect(pages.filter((p) => !p.practice).length).toBe(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QubitModalities page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<QubitModalities page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(join(here, '..', '..', '..', '..', 'backend', 'content', 'hardware', 'qubit_modalities.json'), 'utf8')
    expect(json).not.toContain('—')
  })
})

describe('transmon arithmetic', () => {
  it('reproduces the worked example: 25 nA and 80 fF give a 4.6 GHz transmon', () => {
    const d = design(25, 80)
    expect(d.ej).toBeCloseTo(12.4, 1)
    expect(d.ec).toBeCloseTo(0.242, 2)
    expect(d.f01).toBeCloseTo(4.66, 2)
    expect(d.alpha).toBeCloseTo(-0.242, 2)
    expect(d.ratio).toBeGreaterThan(50)
    expect(d.regime.key).toBe('transmon')
    // Kilohertz, the figure quoted for real devices.
    expect(d.dispersion).toBeGreaterThan(1e-6)
    expect(d.dispersion).toBeLessThan(1e-4)
  })

  it('charge dispersion falls exponentially with the ratio', () => {
    const ec = 0.25
    const low = chargeDispersion(5 * ec, ec)
    const high = chargeDispersion(50 * ec, ec)
    expect(low / high).toBeGreaterThan(1e4)
    expect(regime(5).key).toBe('cpb')
    expect(regime(80).key).toBe('transmon')
  })

  it('ranks ions above transmons on gates per lifetime, as the chapter claims', () => {
    const by = Object.fromEntries(MODALITIES.map((m) => [m.key, opsPerLifetime(m)]))
    expect(by.ion).toBeGreaterThan(by.transmon)
    expect(by.photon).toBeNull()
  })

  it('reproduces the self check: doubling C to 160 fF halves EC and drops f01 out of band', () => {
    const d = design(25, 160)
    expect(d.ec * 1000).toBeCloseTo(121, 0)
    expect(d.f01).toBeCloseTo(3.35, 2)
  })

  it('reproduces the ratio worked example at EC = 0.25 GHz', () => {
    const ec = 0.25
    expect(f01(10 * ec, ec)).toBeCloseTo(1.99, 2)
    expect(f01(50 * ec, ec)).toBeCloseTo(4.75, 2)
    const low = chargeDispersion(10 * ec, ec)
    const high = chargeDispersion(50 * ec, ec)
    expect(low * 1e3).toBeGreaterThan(95)   // about 100 MHz
    expect(low * 1e3).toBeLessThan(105)
    expect(high * 1e6).toBeCloseTo(11.8, 0) // about 12 kHz
    expect(low / high).toBeGreaterThan(8000)
    expect(low / high).toBeLessThan(9000)   // "about 8,500"
  })

  it('reproduces the gates per lifetime worked examples and the scorecard row order', () => {
    const by = Object.fromEntries(MODALITIES.map((m) => [m.key, opsPerLifetime(m)]))
    expect(by.transmon).toBeCloseTo(500, 6)
    expect(by.ion).toBeCloseTo(20000, 6)
    expect(by.ion / by.transmon).toBeCloseTo(40, 6)
    expect(by.atom).toBeCloseTo(2e6, 3)
    expect(by.spin).toBeCloseTo(5000, 6)
    expect(by.nv).toBeCloseTo(200, 6)
    const order = MODALITIES.filter((m) => opsPerLifetime(m)).sort((a, b) => opsPerLifetime(b) - opsPerLifetime(a)).map((m) => m.key)
    expect(order).toEqual(['atom', 'ion', 'spin', 'transmon', 'nv'])
    // "The ion is last on speed, 250 times slower than the fastest platform."
    const fastest = Math.min(...MODALITIES.filter((m) => m.gate2).map((m) => m.gate2))
    expect(MODALITY_BY_KEY.ion.gate2 / fastest).toBeCloseTo(250, 6)
    // "About 6,700 times longer, about 170 times slower."
    expect(MODALITY_BY_KEY.ion.t2 / MODALITY_BY_KEY.transmon.t2).toBeCloseTo(6667, 0)
    expect(MODALITY_BY_KEY.ion.gate2 / MODALITY_BY_KEY.transmon.gate2).toBeCloseTo(167, 0)
    expect(MODALITIES.length).toBe(7)
  })

  it('reproduces the lab step: 150 fF stretches the fastest clean gate from 17 to 31 ns', () => {
    const gate = (c) => Math.round(4 / Math.abs(design(25, c).alpha))
    expect(gate(80)).toBe(17)
    expect(gate(150)).toBe(31)
  })
})
