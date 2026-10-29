/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Potentials in One Dimension.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps, captions and quiz quote, on the same
 * lib/qm/potentials1d.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OneDimensionalPotentialsChapter from './OneDimensionalPotentialsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C_E, H_EV_FS, ME, cOf, wellEnergy, wellProbability, photonWavelength, sloshPeriod, sloshMeanX, z0Of, boundCount,
  finiteWellRoots, finiteWellStates, outsideProbability, stepRT, barrierT, barrierTThick, kappaOf, transparentEnergy,
  gridWellEnergy, solveGrid,
} from '../../lib/qm/potentials1d.js'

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

const LESSON = 'one_dimensional_potentials'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

/** Rounds like the chapter: to `d` decimals. */
const r = (x, d) => Number(x.toFixed(d))

describe('OneDimensionalPotentialsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OneDimensionalPotentialsChapter page={i} />)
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
      const { container, unmount } = render(<OneDimensionalPotentialsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover first and the exit panel, pointing on to the oscillator, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OneDimensionalPotentialsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OneDimensionalPotentialsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_harmonic_oscillator"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Griffiths')
    expect(last.container.textContent).toContain('Shankar')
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
    expect(json.chapter).toMatch(/OneDimensionalPotentialsChapter\.jsx/)
    expect(json.simulation.type).toBe('potential_well_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const E = (n, L = 1) => wellEnergy(n, L)

  it('part 01: ħ²/2m = 0.0381; E = 0.376 at k = π; one phase turn 11.0 fs', () => {
    expect(r(C_E, 4)).toBe(0.0381)
    expect(r(C_E * Math.PI ** 2, 3)).toBe(0.376)
    expect(r(Math.PI ** 2, 3)).toBe(9.87)
    expect(r(H_EV_FS / E(1), 1)).toBe(11.0)
  })

  it('part 02: 0.376, 1.504, 3.384 eV; 1.128 eV at 1099 nm; 5 nm gives 0.0150; middle third 0.609 and 0.196', () => {
    expect([1, 2, 3].map((n) => r(E(n), 3))).toEqual([0.376, 1.504, 3.384])
    expect(r(E(2) - E(1), 3)).toBe(1.128)
    expect(r(photonWavelength(E(2) - E(1)), 0)).toBe(1099)
    expect(r(E(1, 5), 4)).toBe(0.015)
    // kT at 300 K, 0.026 eV.
    expect(r((1.380649e-23 * 300) / 1.602176634e-19, 3)).toBe(0.026)
    expect(r(wellProbability(1, 1 / 3, 2 / 3, 1), 3)).toBe(0.609)
    expect(r(wellProbability(2, 1 / 3, 2 / 3, 1), 3)).toBe(0.196)
  })

  it('part 03: period 3.67 fs; 32/9π² = 0.360; ⟨x⟩ from 0.320 to 0.680; 14.7 fs at 2 nm; E1 0.0940 and gap 0.282', () => {
    expect(r(sloshPeriod(1), 2)).toBe(3.67)
    expect(r(H_EV_FS, 3)).toBe(4.136)
    expect(r(32 / (9 * Math.PI ** 2), 3)).toBe(0.36)
    expect(r(sloshMeanX(0, 1), 3)).toBe(0.32)
    expect(r(sloshMeanX(sloshPeriod(1) / 2, 1), 3)).toBe(0.68)
    expect(r(sloshPeriod(2), 1)).toBe(14.7)
    expect(r(E(1, 2), 4)).toBe(0.094)
    expect(r(E(2, 2) - E(1, 2), 3)).toBe(0.282)
  })

  it('part 04: z0 = 2.56, 2 states at z 1.12 and 2.15, E 0.191 and 0.703; 3 at 2 eV, 6 at 10 eV, 1 at 0.1 eV (0.064); third state above 1.50 eV', () => {
    const z0 = z0Of(1, 0.5)
    expect(r(z0, 2)).toBe(2.56)
    expect(r(z0 / (Math.PI / 2), 2)).toBe(1.63)
    expect(boundCount(z0)).toBe(2)
    expect(finiteWellRoots(z0).map((z) => r(z, 2))).toEqual([1.12, 2.15])
    expect(finiteWellStates(1, 0.5).map((s) => r(s.E, 3))).toEqual([0.191, 0.703])
    expect(finiteWellStates(2, 0.5)).toHaveLength(3)
    expect(finiteWellStates(10, 0.5)).toHaveLength(6)
    expect(finiteWellStates(0.1, 0.5)).toHaveLength(1)
    expect(r(finiteWellStates(0.1, 0.5)[0].E, 3)).toBe(0.064)
    const threshold = C_E * (2 * Math.PI) ** 2
    expect(r(threshold, 2)).toBe(1.5)
    expect(finiteWellStates(threshold - 0.01, 0.5)).toHaveLength(2)
    expect(finiteWellStates(threshold + 0.01, 0.5)).toHaveLength(3)
  })

  it('part 05: κ 4.61 and 1/κ 0.217; second 2.79 and 0.358; outside 5.8% and 29.3%; at 10 eV 0.298 eV and 0.3%', () => {
    const [s1, s2] = finiteWellStates(1, 0.5)
    expect(r(1 - s1.E, 3)).toBe(0.809)
    expect(r(s1.kappa, 2)).toBe(4.61)
    expect(r(s1.depth, 3)).toBe(0.217)
    expect(r(s2.kappa, 2)).toBe(2.79)
    expect(r(s2.depth, 3)).toBe(0.358)
    expect(r(100 * outsideProbability(s1, 0.5), 1)).toBe(5.8)
    expect(r(100 * outsideProbability(s2, 0.5), 1)).toBe(29.3)
    const deep = finiteWellStates(10, 0.5)[0]
    expect(r(deep.E, 3)).toBe(0.298)
    expect(r(100 * outsideProbability(deep, 0.5), 1)).toBe(0.3)
  })

  it('part 06: R = 0.029 and T = 0.971 at 2V0; 0.146 at 1.25 V0; the ratios in the worked example', () => {
    expect(r(stepRT(2, 1).R, 3)).toBe(0.029)
    expect(r(stepRT(2, 1).T, 3)).toBe(0.971)
    expect(r(stepRT(1.25, 1).R, 3)).toBe(0.146)
    expect(r(Math.SQRT1_2, 3)).toBe(0.707)
    // A drop of the same size reflects equally.
    const k1 = 1
    const k2 = Math.SQRT2
    expect(((k1 - k2) / (k1 + k2)) ** 2).toBeCloseTo(stepRT(2, 1).R, 12)
  })

  it('part 07: κ 5.12, κw 2.56, sinh 6.44, T 0.0235, thick 0.0238, 1.42 × 10⁻⁴ at 1 nm (166 times), 0.309 against 0.266, 0.909 at 3 eV', () => {
    const k = kappaOf(2, 1)
    expect(r(k, 2)).toBe(5.12)
    expect(r(k * 0.5, 2)).toBe(2.56)
    expect(r(Math.sinh(k * 0.5), 2)).toBe(6.44)
    expect(r(Math.sinh(k * 0.5) ** 2, 1)).toBe(41.5)
    expect(r(barrierT(1, 2, 0.5), 4)).toBe(0.0235)
    expect(r(barrierTThick(1, 2, 0.5), 4)).toBe(0.0238)
    expect(r(100 * (barrierTThick(1, 2, 0.5) / barrierT(1, 2, 0.5) - 1), 1)).toBe(1.2)
    expect(r(Math.exp(-2 * k * 0.5), 5)).toBe(0.00596)
    expect(r(1 / Math.exp(-2 * k * 0.5), 0)).toBe(168)
    expect(Number(barrierT(1, 2, 1).toExponential(2))).toBe(1.42e-4)
    expect(r(barrierT(1, 2, 0.5) / barrierT(1, 2, 1), 0)).toBe(166)
    expect(r(barrierTThick(1, 2, 0.25), 3)).toBe(0.309)
    expect(r(barrierT(1, 2, 0.25), 3)).toBe(0.266)
    expect(r(barrierT(3, 2, 0.5), 3)).toBe(0.909)
    expect(r(transparentEnergy(1, 2, 0.5), 2)).toBe(3.5)
    expect(r(Math.exp(2), 1)).toBe(7.4)
    // STM: 4 eV, κ = 10.2 per nm, 7.8 times per 0.1 nm.
    expect(r(kappaOf(4, 0), 1)).toBe(10.2)
    expect(r(Math.exp(2 * kappaOf(4, 0) * 0.1), 1)).toBe(7.8)
    // A proton: κ 43 times larger, κw about 110.
    const ratio = Math.sqrt(C_E / cOf(1836.15267343 * ME))
    expect(r(ratio, 0)).toBe(43)
    expect(Math.round(k * 0.5 * ratio / 10) * 10).toBe(110)
  })

  it('part 08: 9.22 eV, 0.0405, 0.3735, −0.68%, −0.19% at 20, −0.008% at 100; the 400-point finite well', () => {
    const h = 1 / 11
    expect(r(h, 4)).toBe(0.0909)
    expect(r((2 * C_E) / (h * h), 2)).toBe(9.22)
    expect(r(1 - Math.cos(Math.PI / 11), 4)).toBe(0.0405)
    expect(r(gridWellEnergy(1, 1, 10), 4)).toBe(0.3735)
    expect(r(E(1), 4)).toBe(0.376)
    const pct = (N) => r(100 * (gridWellEnergy(1, 1, N) / E(1) - 1), 3)
    expect(pct(10)).toBe(-0.678)
    expect(r(pct(20), 2)).toBe(-0.19)
    expect(r(pct(100), 3)).toBe(-0.008)
    const g = solveGrid((x) => (Math.abs(x) < 0.5 ? -1 : 0), -2, 2, 400, 3).map((s) => r(s.E + 1, 3))
    expect(g).toEqual([0.191, 0.705, 1.111])
  })
})

describe('the quiz agrees with the module', () => {
  const quiz = () => JSON.parse(readFileSync(contentPath(), 'utf8')).quiz

  it('every quoted value', () => {
    const q = quiz()
    expect(q[1].answer).toBe(`${r(wellEnergy(1, 1), 3)} eV`)
    expect(q[5].answer).toBe(`About ${r(stepRT(2, 1).R, 3)}`)
    expect(Math.abs(1 / Math.exp(-5.12) - 170)).toBeLessThan(5)
  })
})
