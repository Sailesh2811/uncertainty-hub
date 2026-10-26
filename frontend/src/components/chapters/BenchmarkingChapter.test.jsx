/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at RB, XEB and Quantum Volume.
 *
 * Two groups. The first pins every number the worked examples, self checks
 * and captions quote, on the same lib/quantum/benchmarking.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BenchmarkingChapter from './BenchmarkingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  directError, spamA, twirl, rotX, avgFidelityOf, overRotationError, repeatedInfidelity, errorFromP,
  simulateRB, interleavedEstimate, predictedFidelity, xebRun, layerFidelity, avgFromProcess, processFromAvg,
  qvTest, quantumVolume, fidelityNeeded, QV_ASYMPTOTE,
} from '../../lib/quantum/benchmarking.js'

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

const LESSON = 'benchmarking'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('BenchmarkingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<BenchmarkingChapter page={i} />)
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
      const { container, unmount } = render(<BenchmarkingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<BenchmarkingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<BenchmarkingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/transpile-and-run-on-ibm"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/BenchmarkingChapter\.jsx/)
    expect(json.simulation.type).toBe('benchmark_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: one direct run shows 0.040 for r = 0.001, 0.0392 for a perfect gate; coherent repeats 23% against 0.17%', () => {
    expect(directError(0.001, 0.02)).toBeCloseTo(0.0401, 4)
    expect(0.96 ** 2).toBeCloseTo(0.9216, 12)
    expect(0.9216 * 0.998).toBeCloseTo(0.9198, 4)
    expect(directError(0, 0.02)).toBeCloseTo(0.0392, 4)
    expect(spamA(0.02)).toBeCloseTo(0.4608, 12)
    expect(repeatedInfidelity(100, { theta: 0.01 })).toBeCloseTo(0.23, 2)
    expect(repeatedInfidelity(100, { rDep: overRotationError(0.01) })).toBeCloseTo(0.0017, 4)
  })

  it('part 02: 0.1 rad twirls to p = 0.99667, F = 0.99833, r = 0.00167; a 1% flip gives 0.00667', () => {
    const T = twirl(rotX(0.1))
    expect(Math.cos(0.1)).toBeCloseTo(0.995, 5)
    expect(T[0][0]).toBeCloseTo(0.99667, 5)
    expect(avgFidelityOf(T)).toBeCloseTo(0.99833, 5)
    expect(overRotationError(0.1)).toBeCloseTo(0.00167, 5)
    const flip = [[1, 0, 0], [0, 0.98, 0], [0, 0, 0.98]]
    expect(twirl(flip)[0][0]).toBeCloseTo(0.98667, 5)
    expect(errorFromP(twirl(flip)[0][0])).toBeCloseTo(0.00667, 5)
  })

  it('part 03: Fig. 3 at its start fits p = 0.99598, r = 0.00201, A = 0.445 against 0.442; d = 4 at p = 0.98 is 0.015', () => {
    const res = simulateRB({ noise: { rDep: 0.002, theta: 0 }, eps: 0.03, seed: 1 })
    expect(res.fit.p).toBeCloseTo(0.99598, 5)
    expect(res.fit.r).toBeCloseTo(0.00201, 5)
    expect(Math.abs(res.fit.r - 0.002) / 0.002).toBeLessThan(0.005)
    expect(res.fit.A).toBeCloseTo(0.445, 3)
    expect(spamA(0.03)).toBeCloseTo(0.442, 3)
    expect(errorFromP(0.98, 4)).toBeCloseTo(0.015, 12)
  })

  it('part 04: p = 0.996, p_int = 0.994 give 0.0010 within 0 to 0.0040', () => {
    expect(0.994 / 0.996).toBeCloseTo(0.997992, 6)
    const e = interleavedEstimate(0.996, 0.994)
    expect(e.r).toBeCloseTo(0.0010, 4)
    expect(e.E).toBeCloseTo(0.0030, 4)
    expect(e.low).toBe(0)
    expect(e.high).toBeCloseTo(0.0040, 4)
  })

  it('part 05: six qubits, depth 8 predicts 0.775 and measures 0.808 ± 0.030', () => {
    expect(0.999 ** 54).toBeCloseTo(0.947, 3)
    expect(0.99 ** 20).toBeCloseTo(0.818, 3)
    expect(predictedFidelity(54, 20, 0.001, 0.01)).toBeCloseTo(0.775, 3)
    const r = xebRun({ n: 6, depth: 8, e2: 0.01 })
    expect(r.xeb).toBeCloseTo(0.808, 3)
    expect(r.xebErr).toBeCloseTo(0.030, 3)
  })

  it('part 06: 200 CNOTs at 0.5% give 0.367; chains of 10 and 100; F_avg and F_e', () => {
    expect(0.995 ** 200).toBeCloseTo(0.367, 3)
    const ten = layerFidelity({ N: 10, f2: 0.99, f1: 0.999 })
    expect(ten.LF).toBeCloseTo(0.895, 3)
    expect(ten.eplg).toBeCloseTo(0.0122, 4)
    const hundred = layerFidelity({ N: 100, f2: 0.995 })
    expect(hundred.LF).toBeCloseTo(0.609, 3)
    expect(hundred.eplg).toBeCloseTo(0.005, 9)
    expect(processFromAvg(0.992, 4)).toBeCloseTo(0.99, 12)
    expect(avgFromProcess(0.99, 4)).toBeCloseTo(0.992, 12)
    expect(0.99 ** 50).toBeCloseTo(0.605, 3)
    expect(0.98 ** 5).toBeCloseTo(0.904, 3)
    expect(0.99 ** 50 * 0.98 ** 5).toBeCloseTo(0.547, 3)
  })

  it('part 07: width 5 passes at 0.672, width 6 fails at 0.611, QV 32 at 1% and 8 at 2%', () => {
    expect(QV_ASYMPTOTE).toBeCloseTo(0.847, 3)
    expect(fidelityNeeded(0.85)).toBeCloseTo(0.476, 3)
    const five = qvTest({ n: 5, e2: 0.01 })
    expect(five.f).toBeCloseTo(0.740, 3)
    expect(five.hIdeal).toBeCloseTo(0.849, 3)
    expect(five.h).toBeCloseTo(0.758, 3)
    expect(five.sigma).toBeCloseTo(0.043, 3)
    expect(five.lower).toBeCloseTo(0.672, 3)
    const six = qvTest({ n: 6, e2: 0.01 })
    expect(six.f).toBeCloseTo(0.581, 3)
    expect(six.lower).toBeCloseTo(0.611, 3)
    expect(quantumVolume({ e2: 0.01 }).qv).toBe(32)
    expect(quantumVolume({ e2: 0.02 }).qv).toBe(8)
  })
})
