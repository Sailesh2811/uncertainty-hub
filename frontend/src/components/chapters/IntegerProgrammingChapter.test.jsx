/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Integer Programming.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/optimisation/integer.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import IntegerProgrammingChapter from './IntegerProgrammingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  EXAMPLE, XY, KNAPSACK, solveLP, show, toNum, roundings, integerPoints, branchAndBound, fixedCostProblem,
  assignmentProblem, cuttingPlanes, gomoryCut, branchAndCut, knapsackProblem, knapsackDP, knapsackGreedy,
} from '../../lib/optimisation/integer.js'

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

const LESSON = 'integer_programming'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const f2 = (v) => Number(v.toFixed(2))

describe('IntegerProgrammingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<IntegerProgrammingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<IntegerProgrammingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit, pointing on to nonlinear optimisation, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<IntegerProgrammingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<IntegerProgrammingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/nonlinear_optimisation"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/optimisation_applications"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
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
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/IntegerProgrammingChapter\.jsx/)
    expect(json.simulation.type).toBe('branch_bound_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(roundings().nearestFeasible).toBe(false)
    expect(q[0].answer).toContain(`${5 * 2 + 9 * 4}`)
    expect(q[1].answer).toBe(`It is at most ${Math.floor(toNum(solveLP(EXAMPLE).z))}`)
    expect(Math.floor(25.8)).toBe(25)
    const z10 = toNum(solveLP(fixedCostProblem(10)).z)
    const z40 = toNum(solveLP(fixedCostProblem(40)).z)
    expect(q[3].answer).toBe(`Only the LP bound, from ${z10} to ${z40}; the integer answer stays ${branchAndBound(fixedCostProblem(40)).best.z}`)
    expect(q[5].question).toContain(`depth-first solved ${branchAndBound(knapsackProblem()).count} nodes and best-first ${branchAndBound(knapsackProblem(), { order: 'best' }).count}`)
    expect(q[6].answer).toBe(String(knapsackDP().cells))
    expect(q[6].options).toContain(String(2 ** KNAPSACK.values.length))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: the setup model, LP (10, 2, 1, 1/5) worth 22, answer 20 in 3 nodes; M = 40 gives 47 and 7 nodes', () => {
    const lp = solveLP(fixedCostProblem(10))
    expect(lp.x.map(show)).toEqual(['10', '2', '1', '1/5'])
    expect(4 * 10 + 5 * 2 - 20 - 40 / 5).toBe(22)
    expect(branchAndBound(fixedCostProblem(10))).toMatchObject({ count: 3, best: { z: 20, x: [10, 0, 1, 0] } })
    expect(toNum(solveLP(fixedCostProblem(40)).z)).toBe(47)
    expect(branchAndBound(fixedCostProblem(40)).count).toBe(7)
    expect(40 - 20).toBe(20)
  })

  it('part 02: (2.25, 3.75) at 41.25, roundings 34 and 39, optimum (0, 5) at 40, 25 points, gap 1.25; assignment 9 in one node', () => {
    const r = roundings()
    expect(r.lp).toEqual([2.25, 3.75])
    expect(r.z).toBe(41.25)
    expect(r.out.filter((o) => o.feasible).map((o) => [o.p, o.z])).toEqual([[[2, 3], 34], [[3, 3], 39]])
    expect(integerPoints().best).toEqual({ p: [0, 5], z: 40 })
    expect(integerPoints().pts).toHaveLength(25)
    expect(r.z - 40).toBe(1.25)
    expect(-toNum(solveLP(assignmentProblem()).z)).toBe(9)
    expect(branchAndBound(assignmentProblem()).count).toBe(1)
    expect(Math.floor(87.6)).toBe(87)
  })

  it('part 03: the depth-first tree, node by node', () => {
    const n = branchAndBound(EXAMPLE, { order: 'depth', names: XY }).nodes
    expect(n).toHaveLength(9)
    expect(n.map((x) => x.branch)).toEqual(['root', 'x ≤ 2', 'y ≤ 3', 'y ≥ 4', 'x ≤ 1', 'y ≤ 4', 'y ≥ 5', 'x ≥ 2', 'x ≥ 3'])
    expect(f2(n[1].z)).toBe(41.11)
    expect(n[1].x[1]).toBeCloseTo(35 / 9, 12)
    expect(n[2]).toMatchObject({ status: 'integer', z: 34, x: [2, 3] })
    expect(n[3]).toMatchObject({ status: 'branched', z: 41, x: [1.8, 4] })
    expect(f2(n[4].z)).toBe(40.56)
    expect(f2(n[4].x[1])).toBe(4.44)
    expect(n[5]).toMatchObject({ status: 'integer', z: 37, x: [1, 4] })
    expect(n[6]).toMatchObject({ status: 'integer', z: 40, x: [0, 5] })
    expect(n[7].status).toBe('infeasible')
    expect(n[7].bounds).toEqual([{ j: 0, op: '<=', k: 2 }, { j: 1, op: '>=', k: 4 }, { j: 0, op: '>=', k: 2 }])
    expect(n[8]).toMatchObject({ status: 'pruned', z: 39 })
  })

  it('part 04: knapsack root 27.57 from items 1, 2, 3 and 5/7 of item 5; depth-first 23 nodes with 19, 25, 27; best-first 5', () => {
    const g = knapsackGreedy()
    expect(g.x.slice(0, 3)).toEqual([1, 1, 1])
    expect(g.x[4]).toBeCloseTo(5 / 7, 12)
    expect(f2(g.z)).toBe(27.57)
    expect(f2(12 * 5 / 7)).toBe(8.57)
    expect(KNAPSACK.values.map((v, i) => f2(v / KNAPSACK.weights[i]))).toEqual([2.25, 2, 2, 1.67, 1.71, 1.67])
    const d = branchAndBound(knapsackProblem(), { order: 'depth' })
    expect(d.count).toBe(23)
    expect(d.nodes.filter((x) => x.status === 'integer').map((x) => x.z)).toEqual([19, 25, 27])
    expect(d.nodes.findIndex((x) => x.z === 27 && x.status === 'integer') + 1).toBe(23)
    expect(d.nodes.filter((x) => x.bounds.some((b) => b.j === 4 && b.op === '<='))).toHaveLength(21)
    const b = branchAndBound(knapsackProblem(), { order: 'best' })
    expect(b.count).toBe(5)
    expect(b.nodes.findIndex((x) => x.z === 27 && x.status === 'integer') + 1).toBe(3)
    expect(b.nodes.slice(3).map((x) => [x.status, f2(x.z)])).toEqual([['pruned', 27.33], ['pruned', 27]])
    expect(knapsackDP().chosen).toEqual([0, 1, 4])
  })

  it('part 05: the first cut from the tableau, and three cuts to (0, 5)', () => {
    const lp = solveLP(EXAMPLE)
    const { T, basis, N } = lp.tableau
    const rowX = T[basis.indexOf(0)]
    expect([rowX[2], rowX[3], rowX[N]].map(show)).toEqual(['9/4', '-1/4', '9/4'])
    expect(gomoryCut(lp)).toEqual({ a: [-4, -7], b: -35 })
    expect(4 * 2.25 + 7 * 3.75).toBe(35.25)
    expect([4 * 0 + 7 * 5, 4 * 3 + 7 * 3]).toEqual([35, 33])
    const cp = cuttingPlanes(EXAMPLE)
    expect(cp.rounds.map((r) => r.z)).toEqual([41.25, 41, 40.5, 40])
    expect(cp.rounds[1].x.map(f2)).toEqual([2.33, 3.67])
    expect(cp.rounds[2].x).toEqual([2.5, 3.5])
    expect(cp.rounds[3].x).toEqual([0, 5])
    expect(cp.rounds.slice(1, 3).map((r) => r.cut)).toEqual([{ a: [-3, -5], b: -25 }, { a: [-2, -3], b: -15 }])
  })

  it('part 06: root cuts on the knapsack, depth-first 23, 5, 3, 1 and best-first 5, 7, 3, 1', () => {
    const depth = [0, 1, 2, 3].map((k) => branchAndCut(knapsackProblem(), k))
    expect(depth.map((r) => r.count)).toEqual([23, 5, 3, 1])
    expect(depth.map((r) => f2(r.rootZ))).toEqual([27.57, 27.33, 27, 27])
    expect([0, 1, 2, 3].map((k) => branchAndCut(knapsackProblem(), k, { order: 'best' }).count)).toEqual([5, 7, 3, 1])
    const two = depth[2].nodes
    expect(two[1]).toMatchObject({ status: 'integer', z: 27 })
    expect(two[2].status).toBe('pruned')
    expect(f2(two[2].z)).toBe(26.78)
  })

  it('part 07: the table, 90 cells, best(2, 7) = 15, the QUBO needs 10 binary variables', () => {
    const dp = knapsackDP()
    expect(dp.cells).toBe(90)
    expect(dp.value).toBe(27)
    expect(dp.table[1].slice(0, 6)).toEqual([0, 0, 0, 0, 9, 9])
    expect(dp.table[1][14]).toBe(9)
    expect(dp.table[2][7]).toBe(15)
    expect(KNAPSACK.values.length + Math.ceil(Math.log2(KNAPSACK.capacity + 1))).toBe(10)
    expect(50 * 1001).toBe(50050)
  })
})
