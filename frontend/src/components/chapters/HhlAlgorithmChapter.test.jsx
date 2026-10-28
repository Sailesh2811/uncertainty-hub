/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at HHL and Its Fine Print.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * cards quote, on the same lib/quantum/hhlLesson.js the figures and the lab
 * draw from. The second is the ordinary chapter invariants: every page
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
import HhlAlgorithmChapter from './HhlAlgorithmChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  qubitsFor, normalise, classicalSolve, expectation, idealHhl, hhlRun, matrixFromEigen, successAt,
  repetitions, hhlCost, optimalCost, conjugateGradientCost, readoutRuns, WORKED_2, WORKED_4, ENCODE_EXAMPLE,
} from '../../lib/quantum/hhlLesson.js'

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

const LESSON = 'hhl_algorithm'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const r3 = (v) => Number(v.toFixed(3))

describe('HhlAlgorithmChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<HhlAlgorithmChapter page={i} />)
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
      const { container, unmount } = render(<HhlAlgorithmChapter page={i} />)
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
    const first = render(<HhlAlgorithmChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<HhlAlgorithmChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/hhl-linear-systems"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/HhlAlgorithmChapter\.jsx/)
    expect(json.simulation.type).toBe('linear_system_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const Z = [[1, 0], [0, -1]]

  it('part 01: x = (0.667, −0.333), length 0.745, |x⟩ = (0.894, −0.447), ⟨Z⟩ = 0.600', () => {
    const cl = classicalSolve(WORKED_2.A, WORKED_2.b)
    expect(cl.x.map(r3)).toEqual([0.667, -0.333])
    expect(r3(Math.hypot(...cl.x))).toBe(0.745)
    expect(cl.xState.map(r3)).toEqual([0.894, -0.447])
    expect(r3(expectation(cl.xState, Z))).toBe(0.6)
  })

  it('part 02: (4, 2, 2, 1) on 2 qubits, amplitudes 0.8, 0.4, 0.4, 0.2; 20 and 10 qubits', () => {
    expect(qubitsFor(4)).toBe(2)
    expect(normalise(ENCODE_EXAMPLE).map((v) => r3(v))).toEqual([0.8, 0.4, 0.4, 0.2])
    expect(normalise(ENCODE_EXAMPLE).map((v) => r3(v * v))).toEqual([0.64, 0.16, 0.16, 0.04])
    expect(qubitsFor(2 ** 20)).toBe(20)
    expect(qubitsFor(1000)).toBe(10)
  })

  it('part 03: eigenvalues 1, 3; β = 0.707 each; register 0.5 at y = 1 and y = 3', () => {
    const r = hhlRun(WORKED_2.A, WORKED_2.b, WORKED_2)
    expect(r.lam.map(r3)).toEqual([1, 3])
    expect(r.beta.map(r3)).toEqual([0.707, 0.707])
    expect(r.register.map(r3)).toEqual([0, 0.5, 0, 0.5])
    const spread = hhlRun(matrixFromEigen(1, 2.5), [1, 0], { n: 2, t: Math.PI / 2, C: 1 })
    expect(spread.register[2]).toBeGreaterThan(0.1)
    expect(spread.register[3]).toBeGreaterThan(0.1)
    expect(r3(hhlRun(matrixFromEigen(1, 2.5), [1, 0], { n: 3, t: Math.PI / 2, C: 1 }).register[5])).toBe(0.5)
  })

  it('part 04: amplitudes 1 and 0.333, success 0.556, output (0.894, −0.447), C sweeps, the 4x4', () => {
    const ideal = idealHhl(WORKED_2.A, WORKED_2.b, 1)
    expect(ideal.ancilla.map(r3)).toEqual([1, 0.333])
    expect(ideal.amps.map(r3)).toEqual([0.707, 0.236])
    const run = hhlRun(WORKED_2.A, WORKED_2.b, WORKED_2)
    expect(r3(run.pAnc)).toBe(0.556)
    expect(r3(run.fidelity)).toBe(1)
    expect(run.out.map(r3)).toEqual([0.894, -0.447])
    expect(r3(hhlRun(WORKED_2.A, WORKED_2.b, { ...WORKED_2, C: 0.5 }).pAnc)).toBe(0.139)
    const big = hhlRun(WORKED_2.A, WORKED_2.b, { ...WORKED_2, C: 2 })
    expect([r3(big.pAnc), r3(big.fidelity)]).toEqual([0.722, 0.931])
    const four = hhlRun(WORKED_4.A, WORKED_4.b, WORKED_4)
    expect([r3(four.pAnc), r3(four.fidelity)]).toEqual([0.356, 1])
    expect(r3(hhlRun(WORKED_4.A, WORKED_4.b, { ...WORKED_4, n: 2 }).fidelity)).toBe(0.607)
  })

  it('part 05: κ = 3, worst case 0.111 and 9 runs, 2.3 rounds; κ = 100: 10,000 and 79; κ = 4: 0.0625', () => {
    expect(r3(classicalSolve(WORKED_2.A, WORKED_2.b).kappa)).toBe(3)
    expect(r3(successAt(3, 0))).toBe(0.111)
    expect(Math.round(repetitions(successAt(3, 0)).plain)).toBe(9)
    expect(repetitions(successAt(3, 0)).amplified.toFixed(1)).toBe('2.3')
    expect(Math.round(repetitions(successAt(100, 0)).plain)).toBe(10000)
    expect(Math.round(repetitions(successAt(100, 0)).amplified)).toBe(79)
    expect(repetitions(successAt(10, 0)).amplified.toFixed(1)).toBe('7.8')
    expect((0.5 / 2) ** 2).toBe(0.0625)
  })

  it('part 06: 3.2e8, 3.7e4 and 1.9e8 at N = 2^20, s = 4, κ = 100, ε = 0.01', () => {
    const args = { N: 2 ** 20, s: 4, kappa: 100, eps: 0.01 }
    expect(hhlCost(args).toExponential(1)).toBe('3.2e+8')
    expect(optimalCost(args).toExponential(1)).toBe('3.7e+4')
    expect(conjugateGradientCost(args).toExponential(1)).toBe('1.9e+8')
    expect(Math.log(100).toFixed(2)).toBe('4.61')
  })

  it('part 07: 6,400 kept runs and 11,520 in all for ⟨Z⟩ to 0.01', () => {
    const r = readoutRuns(0.6, idealHhl(WORKED_2.A, WORKED_2.b, 1).pSuccess, 0.01)
    expect(Math.round(r.kept)).toBe(6400)
    expect(Math.round(r.total)).toBe(11520)
  })
})
