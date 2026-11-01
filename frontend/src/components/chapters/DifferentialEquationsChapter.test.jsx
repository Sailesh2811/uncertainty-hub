/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Differential Equations.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps and captions quote, on the same
 * lib/toolkit/differentialEquations.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DifferentialEquationsChapter from './DifferentialEquationsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  decay, halfTime, stepDecay, decayError, integrate, oscillatorRhs, freeAmplitude, period, energy, regime,
  criticalGamma, characteristicRoots, dampedOmega, qFactor, steadyAmplitude, phaseLag, halfPowerPoints,
  lcOmega, rabiP1, rabiMax, piPulseTime, deg,
} from '../../lib/toolkit/differentialEquations.js'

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

const LESSON = 'differential_equations'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('DifferentialEquationsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DifferentialEquationsChapter page={i} />)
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
      const { container, unmount } = render(<DifferentialEquationsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, pointing on to the wave equation, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<DifferentialEquationsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<DifferentialEquationsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/wave_equation"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Kreyszig')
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
    expect(json.chapter).toMatch(/DifferentialEquationsChapter\.jsx/)
    expect(json.simulation.type).toBe('oscillator_lab')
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
    const d = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill)
    const near = (i, v) => expect(Math.abs(d[i].answer - v)).toBeLessThanOrEqual(d[i].tolerance)
    near(0, decay(1, 100, 50))
    near(1, stepDecay(0.5))
    near(2, freeAmplitude(3, 8, 2).C)
    near(3, criticalGamma(10))
    near(4, qFactor(10, 0.5))
    near(5, steadyAmplitude(10, 1, 1, 10) / steadyAmplitude(10, 1, 1, 0))
    near(6, piPulseTime(2 * Math.PI * 10e6) * 1e9)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 5 exp(−2t) solves dx/dt = −2x; exp(−t) solves x\'\' + 3x\' + 2x = 0', () => {
    const t = 0.7
    const x = 5 * Math.exp(-2 * t)
    close((5 * Math.exp(-2 * (t + 1e-6)) - 5 * Math.exp(-2 * (t - 1e-6))) / 2e-6, -2 * x, 6)
    close(1 - 3 + 2, 0)
    close(decay(1.5, 1, 1), 1.5 * Math.exp(-1))
  })

  it('part 02: T1 = 100 µs gives 0.607 at 50 µs, half at 69.3 µs, 0.050 at 300 µs, 0.135 at 2 T1', () => {
    expect(decay(1, 100, 50)).toBeCloseTo(0.607, 3)
    expect(halfTime(100)).toBeCloseTo(69.3, 1)
    expect(decay(1, 100, 300)).toBeCloseTo(0.05, 3)
    expect(decay(1, 1, 2)).toBeCloseTo(0.135, 3)
    expect(Math.exp(-1)).toBeCloseTo(0.368, 3)
  })

  it('part 03: Euler 0.5, 0.25, error 0.118; 0.3487 and 0.0192 at h = 0.1; 0.0094 at 0.05; RK4 3e−7; a 64% growth', () => {
    const one = integrate((_t, y) => [-y[0]], [1], 0.5, 0.5, 'euler').at(-1).y[0]
    close(one, 0.5)
    close(stepDecay(0.5), 0.25)
    expect(decayError(0.5)).toBeCloseTo(0.118, 3)
    expect(stepDecay(0.1)).toBeCloseTo(0.3487, 4)
    expect(decayError(0.1)).toBeCloseTo(0.0192, 4)
    expect(decayError(0.05)).toBeCloseTo(0.0094, 4)
    const rk = decayError(0.1, 1, 'rk4')
    expect(rk).toBeGreaterThan(2.5e-7)
    expect(rk).toBeLessThan(3.5e-7)
    expect(decayError(0.5, 1, 'rk4')).toBeLessThan(0.0003)
    const end = integrate(oscillatorRhs({ w0: 1 }), [1, 0], 0.1, 10, 'euler').at(-1).y
    expect(Math.hypot(end[0], end[1])).toBeCloseTo(1.64, 2)
  })

  it('part 04: x(0) = 3, v(0) = 8, ω0 = 2 give C = 5, φ = 53.1°, T = 3.14 s, energy 50; x(0) = 0 gives C = 4', () => {
    const r = freeAmplitude(3, 8, 2)
    close(r.A, 3)
    close(r.B, 4)
    close(r.C, 5)
    expect(deg(r.phi)).toBeCloseTo(53.1, 1)
    expect(period(2)).toBeCloseTo(3.14, 2)
    close(energy(3, 8, 2), 50)
    close(freeAmplitude(0, 8, 2).C, 4)
    close(deg(freeAmplitude(0, 8, 2).phi), 90)
  })

  it('part 05: ω0 = 10 gives −0.5 ± 9.987i and Q = 10 at γ = 1, critical 20, roots −5 and −20 at 25, Q = 20 at 0.5', () => {
    const [u] = characteristicRoots(10, 1)
    close(u.re, -0.5)
    expect(u.im).toBeCloseTo(9.987, 3)
    expect(dampedOmega(10, 1)).toBeCloseTo(9.987, 3)
    close(qFactor(10, 1), 10)
    close(criticalGamma(10), 20)
    expect(regime(10, 20)).toBe('critical')
    const [a, b] = characteristicRoots(10, 25)
    close(a.re, -5)
    close(b.re, -20)
    expect(regime(10, 25)).toBe('over')
    close(characteristicRoots(10, 20)[0].re, -10)
    close(qFactor(10, 0.5), 20)
    expect(regime(10, 0.5)).toBe('under')
  })

  it('part 06: static 0.01, peak 0.1 (Q = 10), lag 90°, half power at 9.51 and 10.51; width 0.5 gives Q = 20', () => {
    close(steadyAmplitude(10, 1, 1, 0), 0.01)
    close(steadyAmplitude(10, 1, 1, 10), 0.1)
    close(deg(phaseLag(10, 1, 10)), 90)
    const [lo, hi] = halfPowerPoints(10, 1)
    expect(lo).toBeCloseTo(9.51, 2)
    expect(hi).toBeCloseTo(10.51, 2)
    close(hi - lo, 1)
    const [lo2, hi2] = halfPowerPoints(10, 0.5)
    close(10 / (hi2 - lo2), 20)
  })

  it('part 07: 1 nH and 0.5 pF give 4.47e10 rad/s and 7.12 GHz; Q = 7,000; 1/κ = 159 ns; π pulses of 50 and 100 ns', () => {
    const w = lcOmega(1e-9, 0.5e-12)
    expect(w / 1e10).toBeCloseTo(4.47, 2)
    expect(w / (2 * Math.PI) / 1e9).toBeCloseTo(7.12, 2)
    close(7e9 / 1e6, 7000)
    expect(1 / (2 * Math.PI * 1e6) * 1e9).toBeCloseTo(159, 0)
    const O = 2 * Math.PI * 10e6
    close(piPulseTime(O) * 1e9, 50)
    close(rabiP1(50e-9, O), 1)
    close(rabiMax(O, O), 0.5)
    close(piPulseTime(2 * Math.PI * 5e6) * 1e9, 100)
  })

  it('part 08: ω0 = 10 and Q = 50 give γ = 0.2, the width', () => {
    const [lo, hi] = halfPowerPoints(10, 0.2)
    close(hi - lo, 0.2)
    close(qFactor(10, 0.2), 50)
  })
})
