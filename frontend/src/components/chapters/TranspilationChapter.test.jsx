/**
 * @vitest-environment jsdom
 *
 * The chapter test for Coupling Maps, SWAPs and Heavy Hex.
 *
 * The first group pins every number the worked examples, captions and recap
 * quote against lib/quantum/routing.js, the module the figures and the lab
 * draw from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TranspilationChapter from './TranspilationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  LESSON_MAPS, graphStats, swapCost, ringMap, distances, lineMap, routeGreedy, sabreLayout, routeLesson,
  ghzCircuit, qftCircuit, heavyHexMap, allToAllMap, gridMap, successEstimate, ILLUSTRATIVE, transpile,
  qaoaTriangle, optimize, unroll, CIRCUITS,
} from '../../lib/quantum/routing.js'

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

const LESSON = 'transpilation_and_routing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('TranspilationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TranspilationChapter page={i} />)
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
      const { container, unmount } = render(<TranspilationChapter page={i} />)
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
    const first = render(<TranspilationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<TranspilationChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/TranspilationChapter\.jsx/)
    expect(json.simulation.type).toBe('routing_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: degree and diameter of the five 27-qubit maps', () => {
    const s = (k) => graphStats(LESSON_MAPS[k]())
    expect([s('line').maxDegree, s('line').diameter]).toEqual([2, 26])
    expect(s('ring').diameter).toBe(13)
    expect([s('grid').maxDegree, s('grid').diameter]).toEqual([4, 9])
    expect([s('heavyhex').maxDegree, s('heavyhex').diameter]).toEqual([3, 12])
    expect(s('heavyhex').degreeCounts).toEqual({ 1: 6, 2: 13, 3: 8 })
    expect(s('heavyhex').meanDegree.toFixed(2)).toBe('2.07')
    expect(s('all').diameter).toBe(1)
    expect(graphStats(gridMap(121)).diameter).toBe(20)
    expect(distances(ringMap(27))[0][20]).toBe(7)
  })

  it('part 02: d = 5 costs 4 SWAPs, 13 CNOTs, 0.937; d = 7 costs 19', () => {
    expect(swapCost(5)).toEqual({ swaps: 4, cnots: 13 })
    expect((0.995 ** 13).toFixed(3)).toBe('0.937')
    expect(swapCost(7).cnots).toBe(19)
  })

  it('part 03: 7 SWAPs or none; GHZ 5 on heavy hex 2 or none', () => {
    const path = { n: 5, gates: [[0, 2], [2, 4], [4, 1], [1, 3]].map((q) => ({ name: 'cx', qubits: q })) }
    expect(routeGreedy(path, lineMap(5)).swaps).toBe(7)
    expect(routeGreedy(path, lineMap(5), [0, 3, 1, 4, 2]).swaps).toBe(0)
    expect(sabreLayout(path, lineMap(5))).toEqual([0, 3, 1, 4, 2])
    expect(distances(heavyHexMap())[3][4]).toBe(3)
    expect(routeLesson(ghzCircuit(5), heavyHexMap(), { layout: 'trivial', router: 'greedy' }).swaps).toBe(2)
    expect(routeLesson(ghzCircuit(5), heavyHexMap()).swaps).toBe(0)
  })

  it('part 04: QFT 6 routed three ways on a line and on heavy hex', () => {
    const q = qftCircuit(6)
    const r = (m, layout, router) => routeLesson(q, m, { layout, router })
    expect(['greedy', 'sabre'].map((x) => r(LESSON_MAPS.line(), 'trivial', x).swaps)).toEqual([20, 16])
    expect(r(LESSON_MAPS.line(), 'sabre', 'sabre').swaps).toBe(11)
    const hh = heavyHexMap()
    expect([r(hh, 'trivial', 'greedy').twoQ, r(hh, 'trivial', 'sabre').twoQ, r(hh, 'sabre', 'sabre').twoQ]).toEqual([87, 72, 54])
    expect([r(hh, 'trivial', 'greedy').swaps, r(hh, 'trivial', 'sabre').swaps, r(hh, 'sabre', 'sabre').swaps]).toEqual([19, 14, 8])
  })

  it('part 05: six-qubit circuits on four chips; heavy hex 0.763 against grid 0.798', () => {
    expect(routeLesson(qftCircuit(6), gridMap(27))).toMatchObject({ swaps: 5, twoQ: 45 })
    expect(routeLesson(CIRCUITS.random(6), heavyHexMap()).swaps).toBe(9)
    expect((0.995 ** 54).toFixed(3)).toBe('0.763')
    expect((0.995 ** 45).toFixed(3)).toBe('0.798')
  })

  it('part 06: 0.749 × 0.815 = 0.610; all to all 0.747; greedy 0.502; SABRE trivial 0.513; 1% gives 0.465', () => {
    const hh = routeLesson(qftCircuit(6), heavyHexMap())
    const e = successEstimate(hh, ILLUSTRATIVE)
    expect([e.gate.toFixed(3), e.idle.toFixed(3), e.total.toFixed(3)]).toEqual(['0.749', '0.815', '0.610'])
    expect(successEstimate(routeLesson(qftCircuit(6), allToAllMap(27)), ILLUSTRATIVE).total.toFixed(3)).toBe('0.747')
    const greedy = routeLesson(qftCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'greedy' })
    expect(successEstimate(greedy, ILLUSTRATIVE).total.toFixed(3)).toBe('0.502')
    const sabreT = routeLesson(qftCircuit(6), heavyHexMap(), { layout: 'trivial', router: 'sabre' })
    expect(sabreT.depth).toBe(96)
    expect(successEstimate(sabreT, ILLUSTRATIVE).total.toFixed(3)).toBe('0.513')
    expect(successEstimate(hh, { ...ILLUSTRATIVE, e2: 0.01 }).total.toFixed(3)).toBe('0.465')
    expect((0.99 ** 40).toFixed(3)).toBe('0.669')
    expect((0.995 ** 40).toFixed(3)).toBe('0.818')
  })

  it('part 07: QAOA on a triangle, 9, 39, 42, 40, 34 gates; H H vanishes', () => {
    const t = transpile(qaoaTriangle(), lineMap(3), { layout: 'trivial', router: 'greedy' })
    expect(t.stages.map((s) => s.total)).toEqual([9, 39, 42, 40, 34, 34])
    expect(t.stages.map((s) => s.twoQ)).toEqual([3, 6, 9, 7, 7, 7])
    expect(t.stages[2].depth).toBe(22)
    expect(t.stages[5].depth).toBe(18)
    expect(optimize(unroll([{ name: 'h', qubits: [0] }, { name: 'h', qubits: [0] }]))).toEqual([])
  })
})
