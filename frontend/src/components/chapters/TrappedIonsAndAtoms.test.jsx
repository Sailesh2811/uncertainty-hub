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
import { axialModes, bestThreshold, blockadeRadiusUm, equilibrium, readoutError, secularMHz, stabilityQ } from './figures/trapMath.js'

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
  it('mode gaps close as the chain grows', () => {
    const gap = (n) => { const m = axialModes(equilibrium(n)); return Math.min(...m.slice(1).map((x, i) => x - m[i])) }
    expect(gap(20)).toBeLessThan(gap(6) / 3)
  })
  it('readout error falls with the detection window', () => {
    expect(bestThreshold(30, 1).error).toBeLessThan(1e-4)
    expect(readoutError(3, 0.1, 1)).toBeGreaterThan(readoutError(30, 1, 8))
  })
  it('rubidium blockade radius at 5 MHz is about 7.5 um', () => {
    expect(blockadeRadiusUm(5)).toBeCloseTo(7.5, 0)
    // Sixth root: 64x the Rabi frequency halves the radius.
    expect(blockadeRadiusUm(5 * 64) / blockadeRadiusUm(5)).toBeCloseTo(0.5, 3)
  })
})
