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
import { design, chargeDispersion, regime } from './figures/transmonMath.js'
import { MODALITIES, opsPerLifetime } from './figures/modalities.js'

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
    expect(d.f01).toBeCloseTo(4.66, 1)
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
})
