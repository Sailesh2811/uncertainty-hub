/**
 * @vitest-environment jsdom
 *
 * Chapter test for the fourth hardware chapter, plus nvMath.js against the
 * numbers the prose quotes: D, γ, the worked ODMR field, the proton field
 * and the two coherence models' anchors.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DiamondAndSpinQubits from './DiamondAndSpinQubits.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { odmrDips, protonFieldTesla, sensitivityTesla, t1Us, t2DecoupledUs, t2StarUs, timeToDetect } from './figures/nvMath.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }

describe('DiamondAndSpinQubits', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('diamond_and_spin_qubits')
    expect(pages.filter((p) => !p.practice).length).toBe(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DiamondAndSpinQubits page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })
  it('numbers its figures', () => {
    render(<DiamondAndSpinQubits page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })
  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(join(here, '..', '..', '..', '..', 'backend', 'content', 'hardware', 'diamond_and_spin_qubits.json'), 'utf8')
    expect(json).not.toContain('—')
  })
})

describe('NV arithmetic', () => {
  it('the worked ODMR spectrum reads 4.0 mT', () => {
    const [lo, hi] = odmrDips(4.0)
    expect(lo).toBeCloseTo(2.758, 2)
    expect(hi).toBeCloseTo(2.982, 2)
  })
  it('a proton at 5 nm is about 11 nT and takes about two hours at 300 nT per root hertz', () => {
    const B = protonFieldTesla(5)
    expect(B * 1e9).toBeCloseTo(11.3, 0)
    const t = timeToDetect(300e-9, B)
    expect(t).toBeGreaterThan(5000)
    expect(t).toBeLessThan(8000)
    // Sixth power: 20 nm is 4096 times longer than 5 nm.
    expect(timeToDetect(300e-9, protonFieldTesla(20)) / t).toBeCloseTo(4096, -1)
  })
  it('sensitivity matches the text: 1 MHz, 30 %, 1e5 photons per second is a few hundred nT per root hertz', () => {
    const eta = sensitivityTesla(1, 0.3, 1e5)
    expect(eta * 1e9).toBeGreaterThan(200)
    expect(eta * 1e9).toBeLessThan(600)
  })
  it('the worked sensitivity: 1 MHz, 30 %, 1e5 photons per second is 376 nT per root hertz', () => {
    expect(sensitivityTesla(1, 0.3, 1e5) * 1e9).toBeCloseTo(376, 0)
    // Ten times the light improves it by root ten.
    expect(sensitivityTesla(1, 0.3, 1e6) * 1e9).toBeCloseTo(119, 0)
  })
  it('the worked T1 at 77 K is about 5.4 s', () => {
    expect(t1Us(77) / 1e6).toBeCloseTo(5.4, 1)
  })
  it('the self check numbers: 2 mT dips, a 1 mT spectrum, purified T2*, a proton at 10 nm', () => {
    const [lo, hi] = odmrDips(2)
    expect(lo).toBeCloseTo(2.814, 3)
    expect(hi).toBeCloseTo(2.926, 3)
    const [a, b] = odmrDips(1)
    expect((b - a) * 1000).toBeCloseTo(56, 0)
    expect(t2StarUs(0.011)).toBeCloseTo(200, 5)
    expect(protonFieldTesla(10) * 1e9).toBeCloseTo(1.4, 1)
    expect(timeToDetect(300e-9, protonFieldTesla(10)) / timeToDetect(300e-9, protonFieldTesla(5))).toBeCloseTo(64, 5)
    // Nearly five days.
    expect(timeToDetect(300e-9, protonFieldTesla(10)) / 86400).toBeCloseTo(4.7, 1)
  })
  it('coherence models hit their anchors', () => {
    expect(t2StarUs(1.1)).toBeCloseTo(2, 5)
    expect(t2StarUs(0.01)).toBeGreaterThan(100)
    expect(t1Us(300) / 1e3).toBeCloseTo(6, 0)
    expect(t1Us(4)).toBeGreaterThan(3600e6)
    // Decoupling cannot beat T1, and at 4 K with a purified crystal reaches the order of a second.
    const cold = t2DecoupledUs(t2StarUs(0.01), 1024, t1Us(4))
    expect(cold).toBeGreaterThan(1e5)
    expect(cold).toBeLessThanOrEqual(t1Us(4))
    expect(t2DecoupledUs(2, 1e6, t1Us(300))).toBeLessThanOrEqual(t1Us(300))
  })
})
