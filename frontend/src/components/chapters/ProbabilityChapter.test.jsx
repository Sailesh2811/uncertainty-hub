/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Probability for Quantum.
 *
 * Two groups. The first pins every number the worked examples, self checks
 * and captions quote, on the same lib/toolkit/probability.js the figures and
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
import ProbabilityChapter from './ProbabilityChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  PRESETS, sum, normalise, isDistribution, mean, variance, pmMean, pmVariance, sampleSeeded, frequencies,
  runningFrequency, standardError, shotsFor, band95, zScore, marginals, productOf, independenceGap,
  isIndependent, conditionalAGivenB, readoutPosterior, READOUT, twoPaths, deg,
} from '../../lib/toolkit/probability.js'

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

const LESSON = 'probability_for_quantum'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('ProbabilityChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ProbabilityChapter page={i} />)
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
      const { container, unmount } = render(<ProbabilityChapter page={i} />)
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
    const first = render(<ProbabilityChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ProbabilityChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/statevector-simulator-from-scratch"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs, with a numeric drill on every question', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('beginner')
    expect(json.chapter).toMatch(/ProbabilityChapter\.jsx/)
    expect(json.simulation.type).toBe('probability_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      expect(typeof q.drill.answer).toBe('number')
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const d = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill.answer)
    close(d[0], 1 - 0.45 - 0.05 - 0.05)
    close(d[1], pmMean(0.9))
    expect(Math.abs(d[2] - standardError(0.5, 1000))).toBeLessThan(0.0001)
    expect(d[3]).toBe(shotsFor(0.5, 0.01))
    close(d[4], marginals([0.4, 0.1, 0.2, 0.3]).b[1])
    expect(Math.abs(d[5] - readoutPosterior({ prior: 0.5, ...READOUT }).posterior)).toBeLessThan(0.0005)
    close(d[6], twoPaths(0.6, 0.3, 0).quantum)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: p(11) = 0.45, agree 0.90; 0.6, 0.3, 0.2, 0 adds to 1.1', () => {
    const p = [0.45, 0.05, 0.05, 1 - 0.45 - 0.05 - 0.05]
    close(p[3], 0.45)
    expect(isDistribution(p)).toBe(true)
    close(p[0] + p[3], 0.9)
    close(sum([0.6, 0.3, 0.2, 0]), 1.1)
    expect(isDistribution([0.6, 0.3, 0.2, 0])).toBe(false)
    expect(isDistribution(normalise([0.6, 0.3, 0.2, 0]))).toBe(true)
  })

  it('part 02: p(+1) = 0.8 gives mean 0.6, variance 0.64, sd 0.8; two fair bits count mean 1, variance 0.5', () => {
    close(pmMean(0.8), 0.6)
    close(pmVariance(0.8), 0.64)
    close(Math.sqrt(pmVariance(0.8)), 0.8)
    close(pmMean(0.5), 0)
    close(pmVariance(0.5), 1)
    close(mean([0, 1, 1, 2], PRESETS.uniform.p), 1)
    close(variance([0, 1, 1, 2], PRESETS.uniform.p), 0.5)
  })

  it('part 03: seed 1 at p = 0.3 gives 0.4, 0.29, 0.279, 0.2966; uniform 1,000 shots 255, 250, 259, 236', () => {
    const run = runningFrequency([0.7, 0.3], 1, [10, 100, 1000, 10000], 1)
    expect(run.map((r) => r.f)).toEqual([0.4, 0.29, 0.279, 0.2966])
    const counts = sampleSeeded(PRESETS.uniform.p, 1000, 1)
    expect(counts).toEqual([255, 250, 259, 236])
    const gaps = frequencies(counts).map((f) => Math.abs(f - 0.25))
    close(Math.max(...gaps), 0.014)
    expect(standardError(0.25, 1000)).toBeCloseTo(0.0137, 4)
    // 10,000 fair shots scatter by about 50; exactly 5,000 is under 1%.
    close(Math.sqrt(10000 * 0.25), 50)
    let logC = 0
    for (let k = 1; k <= 5000; k += 1) logC += Math.log(5000 + k) - Math.log(k)
    expect(Math.exp(logC - 10000 * Math.log(2))).toBeLessThan(0.01)
  })

  it('part 04: 0.0158, band 0.468 to 0.532, 540 is 2.5 SE out, 2,500 shots for 0.01, 4,000 for 0.008', () => {
    expect(standardError(0.5, 1000)).toBeCloseTo(0.0158, 4)
    const [lo, hi] = band95(0.5, 1000)
    expect(lo).toBeCloseTo(0.468, 3)
    expect(hi).toBeCloseTo(0.532, 3)
    expect(0.54).toBeGreaterThan(hi)
    expect(zScore(0.54, 0.5, 1000)).toBeCloseTo(2.5, 1)
    expect(shotsFor(0.5, 0.01)).toBe(2500)
    expect(shotsFor(0.5, 0.005)).toBe(10000)
    close(standardError(0.5, 4000), standardError(0.5, 1000) / 2)
  })

  it('part 05: marginals 0.5, 0.5 and 0.6, 0.4; product 0.30 against 0.40; the Bell pair needs 0.25', () => {
    const t = [0.4, 0.1, 0.2, 0.3]
    const { a, b } = marginals(t)
    close(a[0], 0.5)
    close(a[1], 0.5)
    close(b[0], 0.6)
    close(b[1], 0.4)
    close(productOf(t)[0], 0.3)
    close(independenceGap(t), 0.1)
    close(productOf(PRESETS.bell.p)[0], 0.25)
    expect(isIndependent(PRESETS.bell.p)).toBe(false)
    close(PRESETS.biased.p[3], 0.12)
    close(PRESETS.biased.p[0], 0.42)
    expect(isIndependent(PRESETS.biased.p)).toBe(true)
  })

  it('part 06: p(a = 1 | b = 1) is 0.75 and 1 for Bell; Bayes gives 0.46, 0.978 and 0.833', () => {
    close(conditionalAGivenB([0.4, 0.1, 0.2, 0.3], 1, 1), 0.75)
    close(conditionalAGivenB(PRESETS.bell.p, 1, 1), 1)
    const r = readoutPosterior({ prior: 0.5, ...READOUT })
    close(r.joint1, 0.45)
    close(r.joint0, 0.01)
    close(r.read1, 0.46)
    expect(r.posterior).toBeCloseTo(0.978, 3)
    const low = readoutPosterior({ prior: 0.1, ...READOUT })
    close(low.read1, 0.108)
    expect(low.posterior).toBeCloseTo(0.833, 3)
  })

  it('part 07: two paths of ½ give 1, 0.5, 0 against 0.5; 0.6 and 0.3 give 0.81, 0.09, 0.45', () => {
    close(twoPaths(0.5, 0.5, 0).quantum, 1)
    close(twoPaths(0.5, 0.5, deg(90)).quantum, 0.5)
    close(twoPaths(0.5, 0.5, deg(180)).quantum, 0)
    close(twoPaths(0.5, 0.5, deg(180)).classical, 0.5)
    close(twoPaths(0.6, 0.3, 0).quantum, 0.81)
    close(twoPaths(0.6, 0.3, deg(180)).quantum, 0.09)
    close(twoPaths(0.6, 0.3, 0).classical, 0.45)
    close(twoPaths(0.6, 0.3, 0).cross, 0.36)
  })

  it('part 08: 10,000 shots give 0.005 at p = 0.5', () => {
    expect(shotsFor(0.5, 0.005)).toBe(10000)
  })
})
