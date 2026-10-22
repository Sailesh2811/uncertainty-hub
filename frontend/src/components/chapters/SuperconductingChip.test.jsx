/**
 * @vitest-environment jsdom
 *
 * Chapter test for the second hardware chapter, plus the closed forms every
 * figure reads from scMath.js: one wrong constant there is wrong in four
 * figures and the worked examples at once.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SuperconductingChip from './SuperconductingChip.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { icFromRn, icFromArea, dispersiveShift, purcellT1Us, dielectricT1Us, combineT1, heavyHex, squareLattice, countCollisions } from './figures/scMath.js'
import { design } from './figures/transmonMath.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }

describe('SuperconductingChip', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('superconducting_chip')
    expect(pages.filter((p) => !p.practice).length).toBe(5)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SuperconductingChip page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })
  it('numbers its figures', () => {
    render(<SuperconductingChip page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })
  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(join(here, '..', '..', '..', '..', 'backend', 'content', 'hardware', 'superconducting_chip.json'), 'utf8')
    expect(json).not.toContain('—')
  })
})

describe('chip arithmetic', () => {
  it('Ambegaokar-Baratoff: 10 kOhm is about 28 nA', () => {
    expect(icFromRn(10)).toBeCloseTo(28.3, 0)
    expect(icFromArea(150)).toBeCloseTo(22.5, 1)
  })
  it('dispersive shift and Purcell match the worked numbers', () => {
    expect(dispersiveShift(70, 1500, -250)).toBeCloseTo(-0.65, 1)
    expect(purcellT1Us(70, 1500, 1)).toBeCloseTo(73, -1)
    // Doubling g quarters the Purcell lifetime.
    expect(purcellT1Us(140, 1500, 1) / purcellT1Us(70, 1500, 1)).toBeCloseTo(0.25, 5)
  })
  it('pins the numbers the reading pages quote', () => {
    // Worked: chi = (g^2/Delta) x alpha/(Delta + alpha) = 3.27 x (-0.2).
    expect((70 * 70) / 1500).toBeCloseTo(3.27, 2)
    expect(-250 / (1500 - 250)).toBeCloseTo(-0.2, 5)
    // Worked: a Purcell filter of 50 takes 73 us to about 3.7 ms.
    expect(purcellT1Us(70, 1500, 1, 50)).toBeCloseTo(3654, -1)
    // Junction sizing: 150 nm and 170 nm sides with 80 fF give 4.41 and 5.03 GHz.
    expect(design(icFromArea(150), 80).f01).toBeCloseTo(4.41, 2)
    expect(design(icFromArea(170), 80).f01).toBeCloseTo(5.03, 2)
    expect(design(icFromRn(10), 80).f01).toBeCloseTo(4.97, 2)
    // Ten times the Q is ten times the dielectric limit.
    expect(dielectricT1Us(1e7, 5)).toBeCloseTo(318, 0)
    // Heavy hex, 2 x 3 hexagons: 50 qubits, 55 pairs against 85 for a square.
    const h = heavyHex(2, 3)
    expect(h.nodes.length).toBe(50)
    expect(h.edges.length).toBe(55)
    expect(squareLattice(50).edges.length).toBe(85)
  })
  it('the T1 budget worked example gives 120 us', () => {
    expect(combineT1(300, 300, 600)).toBeCloseTo(120, 5)
    expect(dielectricT1Us(1e6, 5)).toBeCloseTo(31.8, 0)
  })
  it('heavy hex has max degree 3 and fewer edges than a square lattice of equal size', () => {
    const h = heavyHex(2, 3)
    const deg = {}
    h.edges.forEach(([a, b]) => { deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1 })
    expect(Math.max(...Object.values(deg))).toBe(3)
    const s = squareLattice(h.nodes.length)
    expect(s.nodes.length).toBe(h.nodes.length)
    expect(s.edges.length).toBeGreaterThan(h.edges.length)
    // Identical frequencies collide on every edge, so collision count = edge count.
    const flat = new Array(h.nodes.length).fill(5)
    expect(countCollisions(flat, h.edges)).toBe(h.edges.length)
  })
})
