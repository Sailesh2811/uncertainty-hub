/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Optimisation in Practice.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs. The second pins every number the worked examples, self
 * checks, captions, the recap and the quiz quote, on the same
 * lib/optimisation/applications.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OptimisationApplicationsChapter from './OptimisationApplicationsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  CONT, markowitz, frontierConstants, FIVE, CARD, cardinalitySolve, basketNames, qaoaRun, shotsFor,
  annealPortfolio, quboToIsing, quboValue, isingValue, cities, distances, tspExact, twoOptRuns, tspQubo,
  annealTsp, capacityExact, openNames, CUSTOMERS, energies,
} from '../../lib/optimisation/applications.js'
import { weight } from '../../lib/quantum/portfolio.js'
import { spaces, solverRows } from './figures/oaShared.js'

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

const LESSON = 'optimisation_applications'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const f = (v, d = 2) => v.toFixed(d)
const pc = (v, d = 2) => (100 * v).toFixed(d)
const hits = (D) => {
  const opt = tspExact(D).length
  return twoOptRuns(D, 20, 1).filter((L) => Math.abs(L - opt) < 1e-9).length
}

describe('OptimisationApplicationsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OptimisationApplicationsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 60000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OptimisationApplicationsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 60000)

  it('puts the cover first and the exit, ending the elective on its capstone, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OptimisationApplicationsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OptimisationApplicationsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('so does the Optimization Problems elective')
    expect(last.container.querySelector('a[href="/projects/portfolio-optimization-quantum-finance"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/qaoa"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
    last.unmount()
  }, 30000)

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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/OptimisationApplicationsChapter\.jsx/)
    expect(json.simulation.type).toBe('optimisation_case_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(Number(q[0].answer)).toBe(CONT.mu.length + 1)
    expect(basketNames(cardinalitySolve(0.01).best).join(' + ')).toBe('TECH + GOLD + BOND')
    expect(q[1].answer).toContain(f(cardinalitySolve(0.1).minimalLam, 3))
    expect(q[2].answer).toBe(String(tspExact(distances(cities(6, 1))).distinct))
    expect(q[3].answer).toBe(String(tspQubo(distances(cities(6, 1)), 1).vars))
    const two = capacityExact(2)
    expect(openNames(two.open)).toEqual(['Centre'])
    expect(q[4].answer).toContain(f(two.cost))
    expect(q[4].answer).toContain(f(60 * 2 + capacityExact(1).serve))
    expect(q[5].question).toContain(f(qaoaRun(0.1, 1, 'x').pBest, 3))
    expect(q[6].question).toContain(f(qaoaRun(0.03, 1, 'x').ratio, 3))
    expect(q[6].question).toContain(f(qaoaRun(1, 1, 'x').ratio, 3))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 10, 12, 60, 1,701 and 6.1 × 10¹⁶ candidates; about two years at a billion a second', () => {
    expect(spaces().map((s) => Math.round(s.count))).toEqual([10, 12, 60, 1701, 60822550204416000])
    expect((60822550204416000 / 1e9 / (365.25 * 24 * 3600)).toFixed(1)).toBe('1.9')
  })

  it('part 02: q = 5 weights and risk; q = 1 shorts BOND; q = 10 holds 0.575; least risk 4.33% at 4.10%', () => {
    const m5 = markowitz(5)
    expect(m5.w.map((v) => f(v, 3))).toEqual(['0.222', '0.177', '0.220', '0.381'])
    expect(pc(m5.ret)).toBe('6.50')
    expect(pc(m5.risk)).toBe('6.21')
    const m1 = markowitz(1)
    expect(f(m1.w[3], 3)).toBe('-1.173')
    expect(pc(m1.ret)).toBe('15.20')
    expect(pc(m1.risk)).toBe('23.67')
    expect(f(markowitz(10).w[3], 3)).toBe('0.575')
    const fc = frontierConstants()
    expect(pc(fc.b / fc.a)).toBe('4.33')
    expect(pc(Math.sqrt(1 / fc.a))).toBe('4.10')
    expect(CONT.names).toEqual(['TECH', 'BANK', 'GOLD', 'BOND'])
    expect(CONT.mu).toEqual([0.12, 0.09, 0.05, 0.03])
  })

  it('part 03: 32 baskets, 10 valid; −0.0650 and −0.0892; threshold 0.02425; greedy agrees', () => {
    const E0 = energies(FIVE, { ...CARD, lam: 0 })
    expect([...Array(32).keys()].filter((k) => weight(k) === 2)).toHaveLength(10)
    expect(f(E0[0b10010], 4)).toBe('-0.0650')
    expect(f(E0[0b11001], 4)).toBe('-0.0892')
    const s = cardinalitySolve(0.1)
    expect(f(s.minimalLam, 5)).toBe('0.02425')
    expect(f(s.minimalLam, 4)).toBe('0.0243')
    expect(basketNames(s.bestFeasible)).toEqual(['BANK', 'BOND'])
    expect(s.greedy).toBe(s.bestFeasible)
  })

  it('part 04: 12 tours, 13.48 and 17.94; 2-opt 20 of 20, and 11 of 20 for seed 2 with 23.90 against 23.58', () => {
    const D1 = distances(cities(5, 1))
    const e1 = tspExact(D1)
    expect(e1.distinct).toBe(12)
    expect(f(e1.length)).toBe('13.48')
    expect(f(e1.worst)).toBe('17.94')
    expect(hits(D1)).toBe(20)
    const D2 = distances(cities(5, 2))
    expect(hits(D2)).toBe(11)
    expect(f(tspExact(D2).length)).toBe('23.58')
    expect([...new Set(twoOptRuns(D2, 20, 1).map((v) => f(v)))].sort()).toEqual(['23.58', '23.90'])
    expect((0.45 ** 10).toFixed(4)).toBe('0.0003')
  })

  it('part 05: 110 units; North and South at 82.20 with North at 60 of 60; Centre 88.82; switch at about 1.66; 210 valid', () => {
    expect(CUSTOMERS.reduce((s, c) => s + c.demand, 0)).toBe(110)
    const one = capacityExact(1)
    expect(openNames(one.open)).toEqual(['North', 'South'])
    expect(f(one.cost)).toBe('82.20')
    expect(f(one.fixed)).toBe('60.00')
    expect(f(one.serve)).toBe('22.20')
    expect(one.load[0]).toBe(60)
    expect(one.feasible).toBe(210)
    const two = capacityExact(2)
    expect(f(two.serve)).toBe('38.82')
    expect(f(two.cost)).toBe('138.82')
    expect(f(120 + one.serve)).toBe('142.20')
    expect(((two.serve - one.serve) / 10).toFixed(2)).toBe('1.66')
    expect(openNames(capacityExact(1.6).open)).toEqual(['North', 'South'])
    expect(openNames(capacityExact(1.7).open)).toEqual(['Centre'])
  })

  it('part 06: the worked Ising form, 25 variables, 120 valid of 33,554,432; the penalty sweep', () => {
    const Q = [[-1, 2], [0, -1]]
    const iso = quboToIsing(Q)
    expect(iso.c).toBe(-0.5)
    expect(iso.h).toEqual([0, 0])
    expect(iso.J[0][1]).toBe(0.5)
    for (const [x, e] of [[[0, 0], 0], [[1, 1], 0], [[1, 0], -1], [[0, 1], -1]]) {
      expect(quboValue(Q, x)).toBe(e)
      expect(isingValue(iso, x.map((b) => 1 - 2 * b))).toBe(e)
    }
    expect(tspQubo(distances(cities(5, 1)), 1).vars).toBe(25)
    expect(2 ** 25).toBe(33554432)
    expect(12 * 5 * 2).toBe(120)
    const D = distances(cities(5, 1))
    const rows = [0.5, 0.75, 1, 2, 4].map((A) => annealTsp(D, A, 40, 1))
    expect(rows.map((r) => r.feasible)).toEqual([0, 34, 40, 40, 40])
    expect(rows.map((r) => r.optimal)).toEqual([0, 13, 6, 4, 2])
  })

  it('part 07: 0.100 and 44; annealing 0.29 and 14; QAOA X 0.028, 0.076; XY 0.134, 0.195; ratios', () => {
    const rows = solverRows(0.1)
    expect(rows.map((r) => f(r.p, 3))).toEqual(['0.100', '0.290', '0.028', '0.076', '0.134', '0.195'])
    expect(rows.map((r) => shotsFor(r.p))).toEqual([44, 14, 162, 59, 32, 22])
    expect(f(qaoaRun(0.1, 1, 'x').feasible, 2)).toBe('0.31')
    expect(f(qaoaRun(0.1, 2, 'x').feasible, 2)).toBe('0.65')
    expect(annealPortfolio(0.03, 100, 1)).toMatchObject({ hits: 36, feasible: 70 })
    expect(f(qaoaRun(0.03, 1, 'x').ratio, 3)).toBe('0.715')
    expect(f(qaoaRun(1, 1, 'x').ratio, 3)).toBe('0.874')
    expect(f(qaoaRun(0.03, 1, 'x').pBest, 2)).toBe('0.03')
    expect(f(qaoaRun(1, 1, 'x').pBest, 2)).toBe('0.03')
  })
})
