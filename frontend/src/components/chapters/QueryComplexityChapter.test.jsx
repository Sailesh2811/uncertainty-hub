/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Query Complexity.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * quiz quote, on the same lib/quantum/queryComplexity.js the figures and the
 * lab draw from. The second is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QueryComplexityChapter from './QueryComplexityChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  bits, fromBits, bitOracle, bvStages, bvClassicalQueries, orRandomQueries, orRandomSuccess, gf2Candidates,
  orthogonalOutcomes, simonRun, simonExpectedRuns, collisionProbability, collisionApprox, queriesForCollision,
  oracleOnTarget, TARGETS,
} from '../../lib/quantum/queryComplexity.js'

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

const LESSON = 'query_complexity'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('QueryComplexityChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QueryComplexityChapter page={i} />)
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
      const { container, unmount } = render(<QueryComplexityChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QueryComplexityChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QueryComplexityChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QueryComplexityChapter page={i} />)
      for (const part of pages[i].parts) expect(container.querySelector(`#${part.id}`)).not.toBeNull()
      unmount()
    }
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.chapter).toMatch(/QueryComplexityChapter\.jsx/)
    expect(json.simulation.type).toBe('query_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: the AND oracle flips the target only on 11 and undoes itself', () => {
    const and = (x) => (x === 3 ? 1 : 0)
    expect(bitOracle(and, 3, 0)).toEqual({ x: 3, y: 1 })
    expect(bitOracle(and, 2, 1)).toEqual({ x: 2, y: 1 })
    const once = bitOracle(and, 3, 1)
    expect(bitOracle(and, once.x, once.y)).toEqual({ x: 3, y: 1 })
  })

  it('part 02: 11 reads of 16 succeed 0.6875; a 4-bit s takes 4 queries', () => {
    expect(orRandomQueries(16, 1 / 3)).toBe(11)
    close(orRandomSuccess(16, 11), 0.6875)
    expect(bvClassicalQueries(4)).toBe(4)
  })

  it('part 03: s = 101 gives amplitudes 0.354, signs + − + − − + − +, then 1 on 101 and 0 on 000', () => {
    const { spread, marked, final } = bvStages(3, fromBits('101'))
    expect(spread[0]).toBeCloseTo(0.354, 3)
    expect(marked.map(Math.sign)).toEqual([1, -1, 1, -1, -1, 1, -1, 1])
    close(final[fromBits('101')], 1)
    close(final[0], 0)
    close(bvStages(3, 0).final[0], 1)
  })

  it('part 04: the target |−⟩ gives the phase −1 when f(x) = 1; |+⟩ gives nothing', () => {
    expect(oracleOnTarget(1, TARGETS.minus).phase).toBe(-1)
    expect(oracleOnTarget(1, TARGETS.plus).phase).toBe(1)
  })

  it('part 05: the seeded run 110, 000, 110, 111 solves s = 110 in 4 queries; expected runs', () => {
    const r = simonRun(3, fromBits('110'), 1)
    expect(r.steps.map((s) => bits(s.z, 3))).toEqual(['110', '000', '110', '111'])
    expect(r.steps.map((s) => s.candidates.length)).toEqual([3, 3, 3, 1])
    expect(bits(r.solved, 3)).toBe('110')
    expect(gf2Candidates([fromBits('110')], 3).map((x) => bits(x, 3))).toEqual(['001', '110', '111'])
    expect(orthogonalOutcomes(3, fromBits('110')).map((z) => bits(z, 3))).toEqual(['000', '001', '110', '111'])
    expect(orthogonalOutcomes(3, fromBits('011')).map((z) => bits(z, 3))).toEqual(['000', '011', '100', '111'])
    close(simonExpectedRuns(2), 2)
    expect(simonExpectedRuns(3)).toBeCloseTo(3.333, 3)
    expect(simonExpectedRuns(4)).toBeCloseTo(4.476, 3)
    expect(simonExpectedRuns(5)).toBeCloseTo(5.543, 3)
    const solver = simonRun(4, fromBits('1011'), 1)
    expect(bits(solver.solved, 4)).toBe('1011')
    expect(solver.steps.filter((s) => s.fresh).map((s) => s.candidates.length)).toEqual([7, 3, 1])
  })

  it('part 06: n = 10, k = 32 gives 0.5 and 0.393; 38 and 1206 for half a chance; n = 5, k = 4 gives 0.25 and 0.190', () => {
    close(collisionApprox(10, 32), 0.5)
    expect(collisionProbability(10, 32)).toBeCloseTo(0.393, 3)
    expect(queriesForCollision(10, 0.5)).toBe(38)
    expect(queriesForCollision(20, 0.5)).toBe(1206)
    expect(simonExpectedRuns(20)).toBeCloseTo(20.607, 3)
    expect(simonExpectedRuns(10)).toBeCloseTo(10.6, 1)
    close(collisionApprox(5, 4), 0.25)
    expect(collisionProbability(5, 4)).toBeCloseTo(0.190, 3)
  })

  it('part 07: 40.607 against 1,234,604 at n = 40; 32.607 against 77,163 at n = 32', () => {
    expect(simonExpectedRuns(40)).toBeCloseTo(40.607, 3)
    expect(queriesForCollision(40, 0.5)).toBe(1234604)
    expect(simonExpectedRuns(32)).toBeCloseTo(32.607, 3)
    expect(queriesForCollision(32, 0.5)).toBe(77163)
  })

  it('the quiz: 20 reads of 30, 6 queries, 8 outcomes, 3.333 runs, 0.125', () => {
    expect(orRandomQueries(30, 1 / 3)).toBe(20)
    expect(bvClassicalQueries(6)).toBe(6)
    expect(orthogonalOutcomes(4, 5)).toHaveLength(8)
    expect(simonExpectedRuns(3)).toBeCloseTo(3.333, 3)
    close(collisionApprox(10, 16), 0.125)
  })
})
