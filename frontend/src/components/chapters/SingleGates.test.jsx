/**
 * @vitest-environment jsdom
 *
 * The chapter 1 test, pointed at chapter 2. Same reasoning: nothing else in
 * the suite ever mounts a hand written chapter, so a bad import or a figure
 * used before it is defined would ship silently.
 *
 * The gate arithmetic gets its own assertions here rather than a separate
 * file. Every figure in the chapter reads its numbers from gateMath.js, so a
 * sign error there would be wrong in ten places at once and wrong in a way
 * that still renders.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SingleGates from './SingleGates.jsx'
import { chapterPagesFor } from './chapterPages.js'
import {
  GATES, KET0, KET1, KETP, apply, applyAll, probs, name, bloch, ket, fmt,
} from './figures/gateMath.js'

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false,
  media: q,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
}))

globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
}

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('SingleGates', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('single_gates')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SingleGates page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<SingleGates page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(
      join(here, '..', '..', '..', '..', 'backend', 'content', 'beginner', 'single_gates.json'),
      'utf8',
    )
    expect(json).not.toContain('—')
  })
})

describe('gateMath', () => {
  const near = (z, re, im = 0) => {
    expect(z.re).toBeCloseTo(re, 6)
    expect(z.im).toBeCloseTo(im, 6)
  }

  it('applies H to both basis states', () => {
    expect(name(apply(GATES.H, KET0))).toBe('|+⟩')
    expect(name(apply(GATES.H, KET1))).toBe('|−⟩')
  })

  it('leaves |+⟩ alone under X, which is the part 03 claim', () => {
    expect(name(apply(GATES.X, KETP))).toBe('|+⟩')
  })

  it('sends |+⟩ to |−⟩ under Z without moving a probability', () => {
    const out = apply(GATES.Z, KETP)
    expect(name(out)).toBe('|−⟩')
    const [p0, p1] = probs(out)
    expect(p0).toBeCloseTo(0.5, 6)
    expect(p1).toBeCloseTo(0.5, 6)
  })

  it('makes H its own inverse', () => {
    near(applyAll([GATES.H, GATES.H], KET0)[0], 1)
    near(applyAll([GATES.H, GATES.H], KET0)[1], 0)
  })

  it('agrees that H Z H is X, which is what Fig. 6 asserts', () => {
    expect(name(applyAll([GATES.H, GATES.Z, GATES.H], KET0))).toBe('|1⟩')
    expect(name(applyAll([GATES.H, GATES.Z, GATES.H], KET1))).toBe('|0⟩')
  })

  it('stacks the phase gates: T twice is S, S twice is Z, T eight times is I', () => {
    const viaT = applyAll([GATES.T, GATES.T], KETP)
    const viaS = apply(GATES.S, KETP)
    near(viaT[1], viaS[1].re, viaS[1].im)

    near(applyAll([GATES.S, GATES.S], KET1)[1], -1)
    near(applyAll(Array(8).fill(GATES.T), KETP)[1], KETP[1].re)
  })

  it('keeps the total probability at 1 for every named gate', () => {
    for (const U of Object.values(GATES)) {
      const [p0, p1] = probs(apply(U, KETP))
      expect(p0 + p1).toBeCloseTo(1, 6)
    }
  })

  it('writes a negative amplitude as a subtraction, not as a plus and a minus', () => {
    // Part 04 is about this one sign, so |−⟩ has to print the way the prose
    // beside it writes it. The old form was "0.71 |0⟩ + -0.71 |1⟩".
    const minus = applyAll([GATES.H], KET1)
    expect(ket(minus)).toBe('0.71 |0⟩ − 0.71 |1⟩')
    expect(ket(minus)).not.toContain('+')
    expect(ket(KETP)).toBe('0.71 |0⟩ + 0.71 |1⟩')
    // And no ASCII hyphen anywhere a real minus sign belongs.
    expect(fmt(apply(GATES.Z, KET1)[1])).toBe('−1.00')
  })

  it('brackets a complex amplitude so the ket still reads as two terms', () => {
    expect(ket(apply(GATES.T, KETP))).toBe('0.71 |0⟩ + (0.50 + 0.50i) |1⟩')
    expect(ket(apply(GATES.S, KETP))).toBe('0.71 |0⟩ + 0.71i |1⟩')
  })

  it('places the basis states at the poles of the sphere', () => {
    expect(bloch(KET0).z).toBeCloseTo(1, 6)
    expect(bloch(KET1).z).toBeCloseTo(-1, 6)
    expect(bloch(KETP).x).toBeCloseTo(1, 6)
  })
})
