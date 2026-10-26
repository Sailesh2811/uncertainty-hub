/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at BQP, NP and Sampling Hardness.
 *
 * Two groups. The first pins every number the worked examples and captions
 * quote, on the same lib/quantum/complexityClasses.js the figures and the lab
 * draw from. The second is the ordinary chapter invariants: every page renders
 * with no em dash, figures are numbered across the whole chapter, the registry
 * and the page list agree, and the JSON keeps what the practice page needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComplexityClassesChapter from './ComplexityClassesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  EXAMPLE_CNF, EXAMPLE_VARS, verify, bruteForce, majorityError, chernoffBound, runsFor,
  TINY_CIRCUITS, pathSum, statevectorBytes, factorDecision, porterThomasTail, porterThomasRun, CLAIMS,
} from '../../lib/quantum/complexityClasses.js'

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

const LESSON = 'complexity_classes'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('ComplexityClassesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ComplexityClassesChapter page={i} />)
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
      const { container, unmount } = render(<ComplexityClassesChapter page={i} />)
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
    const first = render(<ComplexityClassesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ComplexityClassesChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/ComplexityClassesChapter\.jsx/)
    expect(json.simulation.type).toBe('complexity_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const drills = json.quiz.map((q) => q.drill?.answer)
    expect(drills[0]).toBe(2 ** 20)
    expect(drills[1]).toBeCloseTo(majorityError(1 / 3, 3), 3)
    expect(drills[2]).toBe(2 ** 10)
    expect(drills[3]).toBeCloseTo(statevectorBytes(50) / 1e15, 1)
    expect(drills[6]).toBeCloseTo(porterThomasTail(2), 3)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 12 reads to check 0011, clause 4 fails for 1111, 196 reads and hit 13 for brute force', () => {
    expect(verify(EXAMPLE_CNF, [false, false, true, true])).toMatchObject({ ok: true, reads: 12 })
    expect(verify(EXAMPLE_CNF, [true, true, true, true]).failed).toEqual([3])
    const b = bruteForce(EXAMPLE_CNF, EXAMPLE_VARS)
    expect([b.reads, b.firstAt, b.satisfying.length]).toEqual([196, 13, 2])
  })

  it('part 02: 0.259, 0.210, 47 runs, 193 runs, bound 0.073', () => {
    expect(majorityError(1 / 3, 3)).toBeCloseTo(0.259, 3)
    expect(majorityError(1 / 3, 5)).toBeCloseTo(0.210, 3)
    expect(majorityError(0.33, 3)).toBeCloseTo(0.255, 3)
    expect(runsFor(1 / 3, 0.01)).toBe(47)
    expect(runsFor(1 / 3, 1e-6)).toBe(193)
    expect(chernoffBound(1 / 3, 47)).toBeCloseTo(0.073, 3)
  })

  it('part 03: HH amplitudes 1 and 0, HZH swaps them, 18 PB for 50 qubits', () => {
    expect(pathSum(TINY_CIRCUITS.hh.gates, 0, 0).re).toBeCloseTo(1, 12)
    expect(pathSum(TINY_CIRCUITS.hh.gates, 0, 1).re).toBeCloseTo(0, 12)
    expect(pathSum(TINY_CIRCUITS.hzh.gates, 0, 0).re).toBeCloseTo(0, 12)
    expect(pathSum(TINY_CIRCUITS.hzh.gates, 0, 1).re).toBeCloseTo(1, 12)
    expect(statevectorBytes(50)).toBe(2 ** 54)
    expect(statevectorBytes(50) / 1e16).toBeCloseTo(1.8, 1)
    expect(2 ** 100).toBeCloseTo(1.27e30, -28)
  })

  it('part 04: 91 has a factor at most 10 (7) and none at most 5 (7 × 13)', () => {
    expect(factorDecision(91, 10)).toMatchObject({ answer: 'yes', certificate: [7] })
    expect(factorDecision(91, 5)).toMatchObject({ answer: 'no', certificate: [7, 13] })
  })

  it('part 06: e^(−2) = 0.135, e^(−1) = 0.368; n = 12 at depth 20 and depth 1', () => {
    expect(porterThomasTail(2)).toBeCloseTo(0.135, 3)
    expect(porterThomasTail(1)).toBeCloseTo(0.368, 3)
    const deep = porterThomasRun(12, 20, 1)
    expect([deep.above1, deep.above2, deep.Z].map((v) => v.toFixed(3))).toEqual(['0.354', '0.134', '2.152'])
    const flat = porterThomasRun(12, 1, 1)
    expect([flat.above1, flat.Z].map((v) => v.toFixed(3))).toEqual(['0.197', '9.110'])
  })

  it('part 07: six theorems, three oracle results, six conjectures; NP ⊄ BQP appears twice', () => {
    const count = (s) => CLAIMS.filter((c) => c.status === s).length
    expect([count('theorem'), count('oracle'), count('conjecture')]).toEqual([6, 3, 6])
    expect(CLAIMS.filter((c) => c.s === 'NP ⊄ BQP')).toHaveLength(2)
  })
})
