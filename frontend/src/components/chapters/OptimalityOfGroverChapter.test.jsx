/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Lower Bounds and Why Grover Is Optimal.
 *
 * The first group pins every number the worked examples and self checks
 * quote, on the same lib/quantum/lowerBounds.js the figures and the lab draw
 * from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OptimalityOfGroverChapter from './OptimalityOfGroverChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  groverIterations, successProbability, queryLowerBound, hybridTrace, summedDistance, summedBound,
  groverRun, distance, traceDistancePure, maxOutcomeGap, successCeiling, deutschRun, alternatingSum,
  parityTable, parityQueries, orChebyshevDegree, orPolynomialError, bruteForce, problemScalings, groverFirstReaching,
} from '../../lib/quantum/lowerBounds.js'

const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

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

const LESSON = 'optimality_of_grover'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('OptimalityOfGroverChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OptimalityOfGroverChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OptimalityOfGroverChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OptimalityOfGroverChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OptimalityOfGroverChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.chapter).toMatch(/OptimalityOfGroverChapter\.jsx/)
    expect(json.simulation.type).toBe('lower_bound_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const answers = json.quiz.filter((q) => q.drill).map((q) => q.drill.answer)
    expect(answers).toEqual([
      groverIterations(1024),
      summedBound(64, 3),
      Number(queryLowerBound(256).toFixed(2)),
      parityQueries(16),
      Math.log2(bruteForce(40).root),
    ])
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: N = 256 gives 12 iterations at 0.9999 and a bound of 5.302; N = 10^6 needs 334', () => {
    expect(groverIterations(256)).toBe(12)
    expect(successProbability(256, 12)).toBeCloseTo(0.9999, 4)
    expect(queryLowerBound(256)).toBeCloseTo(5.302, 3)
    expect(groverIterations(256) / queryLowerBound(256)).toBeCloseTo(2.26, 2)
    expect(queryLowerBound(1e6)).toBeCloseTo(333.3, 1)
    expect(groverFirstReaching(256)).toBe(8)
  })

  it('part 02: N = 16, item 5: distances 0.5, 0.968, 1.375 against 0.5, 1, 1.5', () => {
    const rows = hybridTrace(16, 5, 3)
    expect(rows[0].alpha).toBeCloseTo(0.25, 12)
    expect(rows.slice(1).map((r) => r.bound)).toEqual([0.5, 1, 1.5])
    expect(rows[1].dist).toBeCloseTo(0.5, 12)
    expect(rows[2].dist).toBeCloseTo(0.968, 3)
    expect(rows[3].dist).toBeCloseTo(1.375, 12)
  })

  it('part 03: N = 16 sums 8 = 8 and 22 < 24; N = 64, T = 3 sums 47.0 under 48', () => {
    expect(summedDistance(16, 1)).toBeCloseTo(8, 12)
    expect(summedBound(16, 1)).toBe(8)
    expect(summedDistance(16, 3)).toBeCloseTo(22, 12)
    expect(summedBound(16, 3)).toBe(24)
    expect(16 * (2 / 3 - 1 / 16)).toBeCloseTo(9.667, 3)
    expect(summedDistance(64, 3)).toBeCloseTo(47.0, 1)
    expect(summedBound(64, 3)).toBe(48)
  })

  it('part 04: 0.8988 ≤ 0.9985 ≤ 1.375; ceilings 0.5625 and 0.754', () => {
    const a = groverRun(16, null, 3)[3]
    const b = groverRun(16, 5, 3)[3]
    expect(distance(a, b)).toBeCloseTo(1.375, 12)
    expect(traceDistancePure(a, b)).toBeCloseTo(0.9985, 4)
    expect(maxOutcomeGap(a, b)).toBeCloseTo(0.8988, 4)
    expect(successProbability(16, 3)).toBeCloseTo(0.9613, 4)
    expect(successCeiling(16, 1)).toBeCloseTo(0.5625, 12)
    expect(successProbability(16, 1)).toBeCloseTo(0.4727, 4)
    expect(successCeiling(256, 6)).toBeCloseTo(0.754, 3)
    expect(successProbability(256, 6)).toBeCloseTo(0.528, 3)
  })

  it('part 05: Deutsch gives parity with one query, degree 2; OR degrees 4, 8, 15', () => {
    expect(deutschRun(0, 0).p1).toBeCloseTo(0, 12)
    expect(deutschRun(1, 1).p1).toBeCloseTo(0, 12)
    expect(deutschRun(0, 1).p1).toBeCloseTo(1, 12)
    expect(deutschRun(1, 0).p1).toBeCloseTo(1, 12)
    expect([16, 64, 256].map((N) => orChebyshevDegree(N))).toEqual([4, 8, 15])
  })

  it('part 06: sums 0, 0, 0, 0, 24; pairing gives ½ then 1; Chebyshev 0.299 and 0.337; 16 bits need 8', () => {
    expect([0, 1, 2, 3, 4].map((j) => alternatingSum(4, j))).toEqual([0, 0, 0, 0, 24])
    expect(parityTable(4, 1).worst).toBe(0.5)
    expect(parityTable(4, 1).rows).toHaveLength(16)
    expect(parityTable(4, 2).worst).toBe(1)
    expect(orPolynomialError(256, 15)).toBeCloseTo(0.299, 3)
    expect(orPolynomialError(256, 14)).toBeCloseTo(0.337, 3)
    expect(parityQueries(16)).toBe(8)
    expect(orChebyshevDegree(256) / Math.sqrt(256)).toBeCloseTo(0.94, 2)
  })

  it('part 07: 40-bit witnesses: 2^20 and 823,549 iterations, floor about 350,000; collision 100 and distinctness 10^4 at 10^6', () => {
    const b = bruteForce(40)
    expect(b.root).toBe(1048576)
    expect(b.grover).toBe(823549)
    expect(b.classical).toBeCloseTo(1.1e12, -11)
    expect(queryLowerBound(2 ** 40)).toBeCloseTo(2 ** 20 / 3, -1)
    expect(Math.round(queryLowerBound(2 ** 40) / 1e4) * 1e4).toBe(350000)
    const s = problemScalings(1e6)
    expect(s.collision.quantum).toBeCloseTo(100, 9)
    expect(s.collision.classical).toBeCloseTo(1000, 9)
    expect(s.distinctness.quantum).toBeCloseTo(1e4, 6)
  })
})
