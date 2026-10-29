/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Measurement Theory.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/sensing/measurementTheory.js the
 * figures and the lab draw from. The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered across
 * the whole chapter, the registry and the page list agree, and the JSON keeps
 * what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MeasurementTheoryChapter from './MeasurementTheoryChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  deg, overlapOf, helstromSuccess, zGuessSuccess, unambiguous, unambiguousPovm, trinePovm, trineProjectiveBest,
  weakUpdate, coherenceFactor, signCorrect, stepSigma, effectiveSigma, learnTime, ensembleCoherence, trajectories,
  freeMassNoise, sqlFreeMass, optimalImprecision, repeatProbability, HBAR,
} from '../../lib/sensing/measurementTheory.js'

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

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'quantum_measurement_theory'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const to3 = (v) => Number(v.toFixed(3))

describe('MeasurementTheoryChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MeasurementTheoryChapter page={i} />)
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
      const { container, unmount } = render(<MeasurementTheoryChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<MeasurementTheoryChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<MeasurementTheoryChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/states_of_light"]')).not.toBeNull()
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/MeasurementTheoryChapter\.jsx/)
    expect(json.simulation.type).toBe('measurement_theory_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(Number(q[0].answer)).toBe(to3(helstromSuccess(overlapOf(deg(90)))))
    expect(Number(q[2].answer)).toBeCloseTo(unambiguous(0.6).success, 9)
    expect(Number(q[3].answer)).toBe(to3(coherenceFactor(1)))
    expect(Number(q[4].answer)).toBe(0.8)
    expect(sqlFreeMass(4, 1) / sqlFreeMass(1, 1)).toBeCloseTo(0.5, 9)
    expect(repeatProbability('qnd', 1, 1)).toBe(1)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: |0⟩ and |+⟩ overlap 0.707, Z guess 0.750, best 0.854; 120° apart gives 0.933', () => {
    expect(to3(overlapOf(deg(90)))).toBe(0.707)
    expect(to3(zGuessSuccess(deg(90)))).toBe(0.75)
    expect(to3(helstromSuccess(overlapOf(deg(90))))).toBe(0.854)
    expect(to3(overlapOf(deg(120)))).toBe(0.5)
    expect(to3(helstromSuccess(0.5))).toBe(0.933)
    expect(helstromSuccess(overlapOf(deg(180)))).toBeCloseTo(1, 9)
  })

  it('part 02: never-wrong weight 0.586, success 0.293, unsure 0.707, E? on the edge; trine 0.667 against 0.622', () => {
    const P = unambiguousPovm(deg(90))
    expect(to3(P.weight)).toBe(0.586)
    expect(to3(P.given1.one)).toBe(0.293)
    expect(to3(P.given1.unsure)).toBe(0.707)
    expect(P.given1.two).toBeCloseTo(0, 9)
    expect(P.minEig).toBeCloseTo(0, 9)
    expect(to3(trinePovm().success)).toBe(0.667)
    expect(to3(trineProjectiveBest().success)).toBe(0.622)
    expect(unambiguous(0.5).success).toBeCloseTo(0.5, 9)
  })

  it('part 03: σ = 0.5 gives 0.977 and 0.135; σ = 2 gives 0.691 and 0.882; σ = 1 gives 0.841 and 0.607', () => {
    expect(to3(signCorrect(0.5))).toBe(0.977)
    expect(to3(coherenceFactor(0.5))).toBe(0.135)
    expect(to3(signCorrect(2))).toBe(0.691)
    expect(to3(coherenceFactor(2))).toBe(0.882)
    expect(to3(signCorrect(1))).toBe(0.841)
    expect(to3(coherenceFactor(1))).toBe(0.607)
  })

  it('part 04: x = 1 at σ = 2 gives factor 1.649, P(0) 0.622, ⟨σz⟩ 0.245, coherence 0.485, average 0.441; x = 0 changes nothing', () => {
    expect(to3(Math.exp(0.5))).toBe(1.649)
    const u = weakUpdate(0.5, 1, 2)
    expect(to3(u.p0)).toBe(0.622)
    expect(to3(u.z)).toBe(0.245)
    expect(to3(u.coherence)).toBe(0.485)
    expect(to3(0.5 * coherenceFactor(2))).toBe(0.441)
    expect(weakUpdate(0.5, 0, 2).p0).toBeCloseTo(0.5, 12)
  })

  it('part 05: step σ 7.07, learnt by 0.5 µs (0.841), 0.977 by 2 µs, coherence 0.184 at 1 µs; seeded run 0.495 and 0.194; θ0 = 60° gives 0.75 and 0.785', () => {
    expect(to3(stepSigma(1, 0.01))).toBe(7.071)
    expect(learnTime(1)).toBe(0.5)
    expect(to3(signCorrect(effectiveSigma(1, 0.5)))).toBe(0.841)
    expect(to3(signCorrect(effectiveSigma(1, 2)))).toBe(0.977)
    expect(to3(ensembleCoherence(deg(90), 1, 1))).toBe(0.184)
    const r = trajectories({ theta0: deg(90), seed: 1 })
    expect(r.fractionUp).toBe(0.495)
    const i1 = r.times.findIndex((t) => Math.abs(t - 1) < 1e-9)
    expect(to3(r.coherence[i1])).toBe(0.194)
    const r60 = trajectories({ theta0: deg(60), seed: 1 })
    expect(to3(r60.bornUp)).toBe(0.75)
    expect(r60.fractionUp).toBe(0.785)
  })

  it('part 06: a 1 nm imprecision kicks by 5.27e-26 kg m/s, 5.27e-14 m/s for 1 ng; halving Δx doubles the kick', () => {
    const dp = HBAR / (2 * 1e-9)
    expect(Number((dp * 1e26).toFixed(2))).toBe(5.27)
    expect(Number((dp / 1e-12 * 1e14).toFixed(2))).toBe(5.27)
    expect((HBAR / (2 * 0.5e-9)) / dp).toBeCloseTo(2, 12)
  })

  it('part 07: 40 kg over 10 ms gives 2.64e-38, SQL 1.62e-19, best imprecision 1.15e-19, 7.07 at ten times; 1 ng over 1 ms gives 3.25e-13', () => {
    expect(Number((HBAR * 0.01 / 40 * 1e38).toFixed(2))).toBe(2.64)
    expect(Number((sqlFreeMass(40, 0.01) * 1e19).toFixed(2))).toBe(1.62)
    expect(Number((optimalImprecision(40, 0.01) * 1e19).toFixed(2))).toBe(1.15)
    const a = optimalImprecision(40, 0.01)
    expect(Number((freeMassNoise({ m: 40, tau: 0.01, dx: 10 * a }).total / sqlFreeMass(40, 0.01)).toFixed(2))).toBe(7.07)
    expect(Number((freeMassNoise({ m: 40, tau: 0.01, dx: a / 10 }).total / sqlFreeMass(40, 0.01)).toFixed(2))).toBe(7.07)
    expect(Number((sqlFreeMass(1e-12, 1e-3) * 1e13).toFixed(2))).toBe(3.25)
    // About a ten-thousandth of a proton's width (diameter about 1.7 × 10⁻¹⁵ m).
    expect(sqlFreeMass(40, 0.01) / 1.7e-15).toBeCloseTo(1e-4, 4)
  })

  it('part 08: 36° of precession repeats with 0.905, then 0.5 at 250 ns and 0 at 500 ns', () => {
    const w = 2 * Math.PI
    expect(Number((w * 0.1).toFixed(3))).toBe(0.628)
    expect(to3(repeatProbability('non', w, 0.1))).toBe(0.905)
    expect(to3(Math.cos(deg(36)))).toBe(0.809)
    expect(repeatProbability('non', w, 0.25)).toBeCloseTo(0.5, 12)
    expect(repeatProbability('non', w, 0.5)).toBeCloseTo(0, 12)
  })

  it('part 09: σ = 0.25 keeps exp(−8) = 0.000335', () => {
    expect(Number(coherenceFactor(0.25).toFixed(6))).toBe(0.000335)
  })
})
