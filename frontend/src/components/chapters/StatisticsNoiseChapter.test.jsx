/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Statistics and Noise.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and recap quote, on the same
 * lib/toolkit/statisticsNoise.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StatisticsNoiseChapter from './StatisticsNoiseChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  H, KB, fmt, normalCdf, within, probBetween, expBetween, sumOf, sdOfMean, addInQuadrature, interval95,
  intervalRuns, cltSums, standardise, fractionIn, describe as stats, boltzmann, partition, ratio, tempOf,
  excitedPopulation, meanPhotons, oscillatorEnergyOverKT, johnsonVrms, volts, noiseTrace, psd, psdSlope,
  allanCurve, adevWhite, adevWalk, bestAveraging,
} from '../../lib/toolkit/statisticsNoise.js'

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

const LESSON = 'statistics_and_noise'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const F = 5e9

describe('StatisticsNoiseChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<StatisticsNoiseChapter page={i} />)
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
      const { container, unmount } = render(<StatisticsNoiseChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel, with the capstone, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<StatisticsNoiseChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<StatisticsNoiseChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('Further reading')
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
    expect(json.chapter).toMatch(/StatisticsNoiseChapter\.jsx/)
    expect(json.simulation.type).toBe('noise_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(8)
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
    const d = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill)
    const ok = (i, v) => expect(Math.abs(d[i].answer - v)).toBeLessThanOrEqual(d[i].tolerance)
    ok(0, probBetween(90, 110, 100, 5))
    ok(1, addInQuadrature(3, 4))
    ok(2, sdOfMean(10, 100))
    ok(3, sumOf(48, 0.5, 1 / 12).sd)
    ok(4, boltzmann([0, Math.log(4)])[1])
    ok(5, meanPhotons(F, 300))
    ok(6, johnsonVrms(300, 50, 1e6) * 1e6)
    ok(7, adevWhite(4, 100))
    close(ratio(F, 300), 0.0008, 4)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0.865 within 2 T1, 0.050 after 3 T1; uniform mean ½ and variance 1/12', () => {
    expect(expBetween(0, 2)).toBeCloseTo(0.865, 3)
    expect(Math.exp(-3)).toBeCloseTo(0.050, 3)
    const n = 100000
    let m = 0
    let m2 = 0
    for (let i = 0; i < n; i += 1) { const x = (i + 0.5) / n; m += x / n; m2 += (x * x) / n }
    close(m, 0.5, 6)
    close(m2 - m * m, 1 / 12, 6)
  })

  it('part 02: 0.683, 0.954, 0.997; 1.96 for 95%; misread 0.023 at 2σ, about 1 in 740 at 3σ', () => {
    expect(within(1)).toBeCloseTo(0.683, 3)
    expect(within(2)).toBeCloseTo(0.954, 3)
    expect(within(3)).toBeCloseTo(0.997, 3)
    expect(within(1.96)).toBeCloseTo(0.95, 3)
    expect(1 - normalCdf(2)).toBeCloseTo(0.023, 3)
    expect(1 / (1 - normalCdf(3))).toBeCloseTo(741, 0)
  })

  it('part 03: 3 and 4 give 5, 6 and 8 give 10; interval 4.94 to 5.10 of half width 0.078; 19 of 20 cover', () => {
    close(addInQuadrature(3, 4), 5)
    close(addInQuadrature(6, 8), 10)
    close(sdOfMean(0.2, 25), 0.04)
    const [lo, hi] = interval95(5.02, 0.2, 25)
    expect(lo).toBeCloseTo(4.94, 2)
    expect(hi).toBeCloseTo(5.10, 2)
    expect(hi - 5.02).toBeCloseTo(0.078, 3)
    close(sdOfMean(0.2, 100), sdOfMean(0.2, 25) / 2)
    expect(intervalRuns({ mu: 5, sigma: 0.2, n: 25, runs: 20, seed: 1 }).filter((r) => r.covers)).toHaveLength(19)
  })

  it('part 04: exponential skew 2.03 to 0.36 and inside ±1 0.869 to 0.692; 12 uniforms mean 6, σ 1; 48 give σ 2', () => {
    const z = (n) => standardise(cltSums('exponential', n, 10000, 1), 'exponential', n)
    expect(stats(z(1)).skew.toFixed(2)).toBe('2.03')
    expect(stats(z(30)).skew.toFixed(2)).toBe('0.36')
    expect(fractionIn(z(1), -1, 1).toFixed(3)).toBe('0.869')
    expect(fractionIn(z(30), -1, 1).toFixed(3)).toBe('0.692')
    expect((2 / Math.sqrt(30)).toFixed(2)).toBe('0.37')
    expect(sumOf(12, 0.5, 1 / 12)).toEqual({ mean: 6, sd: 1 })
    close(sumOf(48, 0.5, 1 / 12).sd, 2)
    close(sumOf(48, 0.5, 1 / 12).mean, 24)
  })

  it('part 05: hf/k 0.240 K; 6.2 × 10⁻⁶ at 20 mK, 0.4998 at 300 K; 0.083 and 0.100 at 100 mK, 3.7 at 1 K; 0.25 gives 0.2', () => {
    expect(H).toBe(6.62607015e-34)
    expect(KB).toBe(1.380649e-23)
    expect(tempOf(F)).toBeCloseTo(0.240, 3)
    expect(ratio(F, 0.02).toFixed(1)).toBe('12.0')
    expect(fmt(excitedPopulation(F, 0.02), 2)).toBe('6.2 × 10⁻⁶')
    expect(excitedPopulation(F, 300).toFixed(4)).toBe('0.4998')
    const x = ratio(F, 0.1)
    const p = boltzmann(Array.from({ length: 200 }, (_, n) => n * x))
    expect(p[1].toFixed(3)).toBe('0.083')
    expect(meanPhotons(F, 0.1).toFixed(3)).toBe('0.100')
    expect(meanPhotons(F, 1).toFixed(1)).toBe('3.7')
    close(partition([0, Math.log(4)]), 1.25)
    close(boltzmann([0, Math.log(4)])[1], 0.2)
    // The cover's "colder than about 50 mK": under 1% excited there.
    expect(excitedPopulation(F, 0.05)).toBeLessThan(0.01)
  })

  it('part 06: 1.000 kT at 300 K; 6 × 10⁻⁶ hf at 20 mK; 0.91 µV, 0.11 µV, 9.1 µV; ten times for a hundred times the band', () => {
    expect(oscillatorEnergyOverKT(ratio(F, 300)).toFixed(3)).toBe('1.000')
    expect(meanPhotons(F, 0.02)).toBeCloseTo(6e-6, 6)
    expect(4 * KB * 300 * 50 * 1e6).toBeCloseTo(8.28e-13, 15)
    expect(volts(johnsonVrms(300, 50, 1e6))).toBe('0.91 µV')
    expect(volts(johnsonVrms(4, 50, 1e6))).toBe('0.11 µV')
    expect(volts(johnsonVrms(300, 50, 1e8))).toBe('9.1 µV')
    close(johnsonVrms(300, 50, 1e8) / johnsonVrms(300, 50, 1e6), 10)
    expect((0.91 * Math.sqrt(4 / 300)).toFixed(2)).toBe('0.11')
  })

  it('part 07: slopes −0.04, −1.11, −1.99; drift 2.01 kHz at 1 s, lowest 0.232 kHz at 128 s; 173 s and 0.21 kHz', () => {
    const s = (k) => psdSlope(psd(noiseTrace(k, 4096, 1))).toFixed(2)
    expect(s('white')).toBe('-0.04')
    expect(s('flicker')).toBe('-1.11')
    expect(s('walk')).toBe('-1.99')
    const c = allanCurve(noiseTrace('drift', 4096, 1))
    expect(c[0].adev.toFixed(2)).toBe('2.01')
    const best = c.reduce((a, b) => (b.adev < a.adev ? b : a))
    expect(best.tau).toBe(128)
    expect(best.adev.toFixed(3)).toBe('0.232')
    expect(Math.round(bestAveraging(2, 0.02))).toBe(173)
    expect(adevWhite(2, 173).toFixed(2)).toBe('0.15')
    expect((0.02 * Math.sqrt(173 / 3)).toFixed(2)).toBe('0.15')
    expect(Math.hypot(adevWhite(2, 173), adevWalk(0.02, 173)).toFixed(2)).toBe('0.21')
    close(adevWhite(4, 100), 0.4)
  })

  it('part 08: ±0.1 kHz at σ 0.5 kHz needs 97 readings', () => {
    expect(Math.ceil((1.96 * 0.5 / 0.1) ** 2)).toBe(97)
  })
})
