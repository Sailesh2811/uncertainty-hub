/**
 * @vitest-environment jsdom
 *
 * Chapter test for the third hardware chapter, plus trapMath.js against
 * published values: James (1998) tabulates the five ion equilibrium
 * positions and axial mode frequencies, and every figure here reads them.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TrappedIonsAndAtoms from './TrappedIonsAndAtoms.jsx'
import { chapterPagesFor } from './chapterPages.js'
import {
  axialModes, bestThreshold, blockadeRadiusUm, chainForRadial, chainScaleUm, equilibrium, gateFloorUs,
  readoutError, rydbergShiftMHz, secularMHz, stabilityQ, transverseModes,
} from './figures/trapMath.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }

describe('TrappedIonsAndAtoms', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('trapped_ions_and_atoms')
    expect(pages.filter((p) => !p.practice).length).toBe(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TrappedIonsAndAtoms page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })
  it('numbers its figures', () => {
    render(<TrappedIonsAndAtoms page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })
  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(join(here, '..', '..', '..', '..', 'backend', 'content', 'hardware', 'trapped_ions_and_atoms.json'), 'utf8')
    expect(json).not.toContain('—')
  })
})

describe('trap arithmetic', () => {
  it('the worked trap is stable with q near 0.4', () => {
    const q = stabilityQ(200, 25, 150, 171)
    expect(q).toBeGreaterThan(0.3)
    expect(q).toBeLessThan(0.5)
    expect(secularMHz(q, 25)).toBeGreaterThan(2.5)
  })
  it('five ion chain matches James 1998: positions ±0.822, ±1.743 and modes 1, √3, 2.41', () => {
    const u = equilibrium(5)
    expect(Math.abs(u[3])).toBeCloseTo(0.822, 2)
    expect(Math.abs(u[4])).toBeCloseTo(1.743, 2)
    const m = axialModes(u)
    expect(m[0]).toBeCloseTo(1, 3)
    expect(m[1]).toBeCloseTo(Math.sqrt(3), 3)
    expect(m[2]).toBeCloseTo(2.41, 2)
  })
  it('long chains are in equilibrium: the smallest spacing follows 2.018 N^-0.559', () => {
    for (const n of [10, 20, 32, 40]) {
      const u = equilibrium(n)
      const minSpacing = Math.min(...u.slice(1).map((x, i) => x - u[i]))
      expect(minSpacing / (2.018 * n ** -0.559)).toBeCloseTo(1, 1)
    }
    // Two ions in a 1 MHz axial well sit about 3.5 um apart (part 5).
    const two = equilibrium(2)
    expect((two[1] - two[0]) * chainScaleUm(1)).toBeCloseTo(3.45, 1)
  })
  it('the transverse centre of mass mode sits at the radial frequency, and a zigzag returns null', () => {
    const u = equilibrium(5)
    expect(transverseModes(u, 5).at(-1)).toBeCloseTo(5, 6)
    expect(transverseModes(u, 2)).toBeNull()
  })
  it('transverse gaps close as the chain grows, as part 6 quotes', () => {
    const radial = secularMHz(stabilityQ(200, 25, 150, 171), 25)
    const gapKHz = (n) => chainForRadial(n, radial).minGapMHz * 1e3
    expect(gapKHz(8)).toBeCloseTo(85, -1)
    expect(gapKHz(16)).toBeCloseTo(25, 0)
    expect(gapKHz(20)).toBeCloseTo(17, 0)
    expect(gapKHz(32)).toBeCloseTo(7.4, 0)
    expect(gateFloorUs(chainForRadial(8, radial).minGapMHz)).toBe(20)
    expect(gateFloorUs(chainForRadial(16, radial).minGapMHz)).toBeCloseTo(40, -1)
    expect(gateFloorUs(chainForRadial(20, radial).minGapMHz)).toBeCloseTo(59, 0)
    expect(gateFloorUs(chainForRadial(32, radial).minGapMHz)).toBeCloseTo(134, 0)
    // The band does not widen with N.
    const lo = (n) => chainForRadial(n, radial).modesMHz[0]
    expect(lo(12)).toBeCloseTo(lo(32), 3)
  })
  it('the self check trap: r0 100 um loses the ion, 40 MHz recovers it', () => {
    expect(stabilityQ(200, 25, 100, 171)).toBeGreaterThan(0.908)
    expect(stabilityQ(200, 25, 100, 171)).toBeCloseTo(0.91, 2)
    const q = stabilityQ(200, 40, 100, 171)
    expect(q).toBeCloseTo(0.36, 2)
    expect(secularMHz(q, 40)).toBeCloseTo(5, 0)
  })
  it('the readout worked example: 150 us gives threshold 5 and about 0.018 percent', () => {
    const at150 = bestThreshold(0.12 * 150, 0.004 * 150)
    expect(at150.threshold).toBe(5)
    expect(at150.error * 100).toBeCloseTo(0.018, 3)
    const at300 = bestThreshold(0.12 * 300, 0.004 * 300)
    expect(at300.threshold).toBe(10)
    expect(at300.error).toBeCloseTo(2e-7, 7)
  })
  it('the shot budget worked example: 1050 us at 8 ions, about 3.3 ms at 32', () => {
    const radial = secularMHz(stabilityQ(200, 25, 150, 171), 25)
    const shot = (n) => 20 * gateFloorUs(chainForRadial(n, radial).minGapMHz) + 150 + 500
    expect(shot(8)).toBeCloseTo(1050, 6)
    expect(Math.floor(1e6 / shot(8))).toBe(952)
    expect(shot(32) / 1000).toBeCloseTo(3.3, 1)
    expect(Math.round(1e6 / shot(32) / 10) * 10).toBe(300)
  })
  it('readout error falls with the detection window', () => {
    expect(bestThreshold(30, 1).error).toBeLessThan(1e-4)
    expect(readoutError(3, 0.1, 1)).toBeGreaterThan(readoutError(30, 1, 8))
  })
  it('rubidium blockade radius at 5 MHz is about 7.5 um', () => {
    expect(blockadeRadiusUm(5)).toBeCloseTo(7.5, 0)
    // Sixth root: 64x the Rabi frequency halves the radius.
    expect(blockadeRadiusUm(5 * 64) / blockadeRadiusUm(5)).toBeCloseTo(0.5, 3)
    // Worked answer and self check: 5 um and 10 um, the diagonal at 7.1 um, and 10 MHz.
    expect(rydbergShiftMHz(5)).toBeCloseTo(55, 0)
    expect(rydbergShiftMHz(10)).toBeLessThan(1)
    expect(rydbergShiftMHz(5 * Math.SQRT2)).toBeCloseTo(6.9, 1)
    expect(blockadeRadiusUm(10)).toBeCloseTo(6.6, 1)
    expect(blockadeRadiusUm(20)).toBeCloseTo(5.9, 1)
  })
})
