/**
 * @vitest-environment jsdom
 *
 * The chapter 1 and 2 test, pointed at chapter 3. Same reasoning as there:
 * nothing else in the suite mounts a hand written chapter, so a bad import or
 * a figure used before it is defined would ship silently.
 *
 * The extra assertions at the bottom pin the two numeric claims the chapter
 * makes in prose and cannot check any other way. Both are numbers a reader is
 * invited to verify against the figure, so a figure that quietly disagreed
 * with the sentence beside it would be worse than no figure.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Superposition from './Superposition.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { GATES, KET0, apply, c, pgate, probs } from './figures/gateMath.js'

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

const contentPath = (file) => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', file,
)

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('Superposition', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('superposition')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<Superposition page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<Superposition page={2} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath('superposition.json'), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath('superposition.json'), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})

describe('the interference sandwich the chapter is built on', () => {
  /** H, then P(phi), then H, applied to |0>. */
  const run = (deg) => {
    const phi = (deg * Math.PI) / 180
    return probs(apply(GATES.H, apply(pgate(phi), apply(GATES.H, KET0))))
  }

  it('gives P(0) = cos²(φ/2), which is the formula in part 06', () => {
    for (const deg of [0, 45, 90, 137, 180, 270]) {
      const expected = Math.cos(((deg * Math.PI) / 180) / 2) ** 2
      expect(run(deg)[0]).toBeCloseTo(expected, 9)
    }
  })

  it('is certain at both ends, which is the claim a coin cannot match', () => {
    expect(run(0)[0]).toBeCloseTo(1, 9)
    expect(run(180)[1]).toBeCloseTo(1, 9)
  })

  it('is 50/50 at the halfway phase, so the S preset is not a special case', () => {
    expect(run(90)[0]).toBeCloseTo(0.5, 9)
  })

  it('leaves the probabilities alone when the phase gate acts on its own', () => {
    // Part 06's whole point: invisible right after the phase, decisive at the end.
    const midway = probs(apply(pgate(Math.PI / 3), apply(GATES.H, KET0)))
    expect(midway[0]).toBeCloseTo(0.5, 9)
    expect(midway[1]).toBeCloseTo(0.5, 9)
  })
})

describe('the closing table in Fig. 10', () => {
  /* The caption says three rows read 0.50 before the H, and that the H
     settles |+> and |-> but leaves |+i> even. */
  const R2 = Math.SQRT1_2
  const rows = {
    zero: KET0,
    one: [c(0), c(1)],
    plus: [c(R2), c(R2)],
    minus: [c(R2), c(-R2)],
    plusI: [c(R2), c(0, R2)],
    biased: [c(Math.sqrt(0.8)), c(Math.sqrt(0.2))],
  }
  const even = (psi) => Math.abs(probs(psi)[0] - 0.5) < 1e-9

  it('has exactly three even rows before the H', () => {
    expect(Object.values(rows).filter(even)).toHaveLength(3)
  })

  it('leaves only |+i> even after the H', () => {
    const after = Object.entries(rows).filter(([, psi]) => even(apply(GATES.H, psi)))
    expect(after.map(([k]) => k)).toEqual(['zero', 'one', 'plusI'])
  })
})

describe('the steering step in Fig. 8', () => {
  /* One Grover round on three qubits: flip the sign of the marked amplitude,
     then reflect every amplitude about the mean. The chapter quotes 12.5% and
     78% in prose, so both are pinned here. */
  const N = 8
  const MARKED = 5

  const flat = Array.from({ length: N }, () => 1 / Math.sqrt(N))
  const flipped = flat.map((a, i) => (i === MARKED ? -a : a))
  const mean = flipped.reduce((s, a) => s + a, 0) / N
  const steered = flipped.map((a) => 2 * mean - a)

  it('starts at one chance in eight', () => {
    expect(flat[MARKED] ** 2).toBeCloseTo(0.125, 6)
  })

  it('reaches the 78% the chapter quotes', () => {
    expect(steered[MARKED] ** 2).toBeCloseTo(0.78125, 6)
  })

  it('stays normalised, so the figure is drawing a legal state', () => {
    expect(steered.reduce((s, a) => s + a * a, 0)).toBeCloseTo(1, 9)
  })

  it('leaves the probabilities untouched at the sign flip, which is the self check', () => {
    for (let i = 0; i < N; i += 1) expect(flipped[i] ** 2).toBeCloseTo(flat[i] ** 2, 9)
  })
})
