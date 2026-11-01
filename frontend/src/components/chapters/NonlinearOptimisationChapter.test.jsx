/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Nonlinear Optimisation.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/optimisation/nonlinear.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NonlinearOptimisationChapter from './NonlinearOptimisationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  quadratic, rosenbrock, descend, runMethod, QUAD_START, ROSEN_START, gdRate, momentumParams,
  momentumRate, predictedSteps, curvatureAt, doubleWell, expMinusTwoX, newton1d, lagrangeCircle,
  KKT_PROBLEM, KKT_CANDIDATES, kktCheck, splitOptimum, dualAscent, dualCurvature, penaltyRun,
  augmentedRun, EQ_PROBLEM, expectedImprovement, bayesOpt, randomSearch, trueMinimum, successRate,
} from '../../lib/optimisation/nonlinear.js'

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

const LESSON = 'nonlinear_optimisation'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<NonlinearOptimisationChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('NonlinearOptimisationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NonlinearOptimisationChapter page={i} />)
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
      const { container, unmount } = render(<NonlinearOptimisationChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to Optimisation in Practice, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<NonlinearOptimisationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<NonlinearOptimisationChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/optimisation_applications"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/NonlinearOptimisationChapter\.jsx/)
    expect(json.simulation.type).toBe('descent_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(String(gdRate(50)))
    const it2 = newton1d(expMinusTwoX, 0, 5)
    expect(it2[4].error / it2[3].error ** 2).toBeCloseTo(0.5, 1)
    expect(q[1].answer).toBe('About 10⁻⁶')
    expect(q[3].question).toContain('−2')
    close(kktCheck(KKT_PROBLEM, KKT_CANDIDATES.corner).mu[2], -2)
    expect(q[5].explanation).toContain(`${Math.round(penaltyRun([1000])[0].condition)} at ρ = 1,000`)
    expect(q[6].explanation).toContain(expectedImprovement(-0.5, 0.3, -0.7).toFixed(4))
    expect(q[6].explanation).toContain(expectedImprovement(-0.6, 0.05, -0.7).toFixed(5))
  })

  it('quotes the module numbers in its text', () => {
    const t = allText()
    for (const s of [
      '132 steps', '1,375', '71 to 709', '95 steps', '620', '34,374', '14,446', '3,241', '21 steps',
      '0.7358', '0.0426', '0.571', '0.0132', '0.00133', '668', '1.92', 'λ = 4/3', '−0.779', '−0.776',
      '20 of 20', '0.0429', '0.00024', '2/1.75 = 1.14',
    ]) expect(t, s).toContain(s)
  }, 30000)
})

describe('the numbers the chapter quotes', () => {
  it('part 01: the double well, and Rosenbrock is not convex', () => {
    expect(doubleWell.minima[1].toFixed(2)).toBe('1.22')
    close(doubleWell.f(doubleWell.minima[1]), -2.25)
    close(doubleWell.d2(0), -6)
    close(doubleWell.d2(doubleWell.minima[1]), 12)
    expect((1 / Math.SQRT2).toFixed(2)).toBe('0.71')
    const a = curvatureAt(rosenbrock, [0, 1]).eigenvalues
    expect([Math.round(a[0]), Math.round(a[1])]).toEqual([-398, 200])
    const b = curvatureAt(rosenbrock, ROSEN_START).eigenvalues
    expect([b[0].toFixed(1), Math.round(b[1]).toLocaleString('en-US')]).toEqual(['23.6', '1,506'])
  })

  it('part 02: 132 and 1,375 steps; 71 and 709 with the best step; 13,809 at κ = 1,000', () => {
    expect(descend(quadratic(10), QUAD_START, { method: 'gd', step: 0.1 }).iterations).toBe(132)
    expect((Math.log(1e-6) / Math.log(0.9)).toFixed(1)).toBe('131.1')
    expect(Math.log(1e6).toFixed(2)).toBe('13.82')
    expect((-Math.log(0.9)).toFixed(4)).toBe('0.1054')
    expect(descend(quadratic(100), QUAD_START, { method: 'gd', step: 0.01 }).iterations).toBe(1375)
    expect(descend(quadratic(10), QUAD_START, { method: 'gd', step: 2 / 11 }).iterations).toBe(71)
    expect(descend(quadratic(100), QUAD_START, { method: 'gd', step: 2 / 101 }).iterations).toBe(709)
    expect(predictedSteps(gdRate(1000))).toBe(13809)
  })

  it('part 03: momentum α = 0.0331, β = 0.669, rate 0.818, 95 steps against 1,375; predicted 69', () => {
    const p = momentumParams(100)
    expect(p.step.toFixed(4)).toBe('0.0331')
    expect(p.beta.toFixed(3)).toBe('0.669')
    expect(momentumRate(100).toFixed(3)).toBe('0.818')
    expect(predictedSteps(momentumRate(100))).toBe(69)
    expect(runMethod('momentum', quadratic(100), QUAD_START).iterations).toBe(95)
    expect(runMethod('line', quadratic(100), QUAD_START).iterations).toBe(620)
    expect(runMethod('newton', quadratic(100), QUAD_START).iterations).toBe(1)
  })

  it('part 04: Newton on eˣ − 2x', () => {
    const it = newton1d(expMinusTwoX, 0, 5)
    expect(it.map((p) => p.error.toPrecision(3)).slice(0, 4)).toEqual(['0.693', '0.307', '0.0426', '0.000895'])
    expect(it[4].error.toExponential(1)).toBe('4.0e-7')
    expect(it[5].error.toExponential(0)).toBe('8e-14')
    expect((Math.E - 2).toFixed(3)).toBe('0.718')
    expect(((Math.E - 2) / Math.E).toFixed(3)).toBe('0.264')
    expect((it[2].error / it[1].error ** 2).toFixed(2)).toBe('0.45')
    expect((it[3].error / it[2].error ** 2).toFixed(2)).toBe('0.49')
    expect(runMethod('newton', rosenbrock, ROSEN_START, { maxIter: 100 }).iterations).toBe(21)
  })

  it('part 05: Lagrange and the KKT worked example', () => {
    expect(lagrangeCircle()).toMatchObject({ x: 0.5, y: 0.5, lambda: 1, fStar: 0.5 })
    const a = kktCheck(KKT_PROBLEM, [1.5, 0.5])
    expect(KKT_PROBLEM.grad([1.5, 0.5])).toEqual([-1, -1])
    expect(a.satisfied).toBe(true)
    close(a.mu[0], 1)
    close(a.f, 0.5)
    const c = kktCheck(KKT_PROBLEM, [2, 0])
    close(c.f, 1)
    close(c.mu[2], -2)
    // x + y ≤ 4 leaves (2, 1) feasible.
    expect(2 + 1).toBeLessThanOrEqual(4)
    close(KKT_PROBLEM.f([2, 1]), 0)
  })

  it('part 06: price 4, outputs 4, 2, 1, cost 14; 8, 28, 55 rounds; never at 1.2', () => {
    expect(splitOptimum()).toEqual({ y: 4, x: [4, 2, 1], cost: 14 })
    close(dualCurvature(), 1.75)
    const h = dualAscent(undefined, { step: 0.5 })
    expect(h.history.slice(1, 4).map((r) => r.y.toFixed(2))).toEqual(['3.50', '3.94', '3.99'])
    expect(h.iterations).toBe(8)
    expect(dualAscent(undefined, { step: 0.25 }).iterations).toBe(28)
    expect(dualAscent(undefined, { step: 1 }).history[1].y).toBe(7)
    expect(dualAscent(undefined, { step: 1 }).iterations).toBe(55)
    expect(dualAscent(undefined, { step: 1.2 }).iterations).toBeNull()
    expect(splitOptimum({ a: [1, 2, 4], b: 14 }).y).toBe(8)
  })

  it('part 07: penalty and augmented Lagrangian numbers', () => {
    const p = penaltyRun([1, 10, 100, 1000])
    expect(p.map((r) => r.violation.toPrecision(3))).toEqual(['0.571', '0.118', '0.0132', '0.00133'])
    expect(p[0].condition.toFixed(1)).toBe('2.1')
    expect(p[1].condition.toFixed(1)).toBe('7.8')
    expect(Math.round(p[3].condition)).toBe(668)
    const a = augmentedRun(10, { iters: 6 })
    expect(a.map((r) => r.violation.toPrecision(3))).toEqual(['0.118', '0.0138', '0.00163', '0.000192', '0.0000225', '0.00000265'])
    expect((1 / (a[1].violation / a[0].violation)).toFixed(1)).toBe('8.5')
    expect(a[0].x.toFixed(4)).toBe('0.5882')
    expect(a[0].y.toFixed(4)).toBe('0.2941')
    expect(a[0].lambda.toFixed(3)).toBe('1.176')
    expect(a[1].lambda.toFixed(3)).toBe('1.315')
    close(EQ_PROBLEM.lambdaStar, 4 / 3)
    close(a[5].lambda, 4 / 3, 4)
  })

  it('part 08: the test function, seed 2, 20 seeds, and the EI example', () => {
    const t = trueMinimum()
    expect(t.f.toFixed(3)).toBe('-0.779')
    expect(t.x.toFixed(2)).toBe('1.83')
    expect(Math.min(...bayesOpt({ budget: 10, seed: 2 }).Y).toFixed(3)).toBe('-0.776')
    expect(Math.min(...randomSearch({ budget: 10, seed: 2 }).Y).toFixed(3)).toBe('-0.715')
    expect(successRate({ budget: 10 })).toEqual({ bo: 20, rs: 3, seeds: 20 })
    expect(successRate({ budget: 6 })).toEqual({ bo: 1, rs: 2, seeds: 20 })
    expect(expectedImprovement(-0.5, 0.3, -0.7).toFixed(4)).toBe('0.0429')
    expect(expectedImprovement(-0.6, 0.05, -0.7).toFixed(5)).toBe('0.00024')
    expect(Math.round(expectedImprovement(-0.5, 0.3, -0.7) / expectedImprovement(-0.6, 0.05, -0.7))).toBeGreaterThan(170)
  }, 30000)
})
