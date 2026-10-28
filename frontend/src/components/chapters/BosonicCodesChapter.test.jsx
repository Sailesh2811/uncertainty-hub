/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Cat and GKP Codes.
 *
 * Every page renders without an em or en dash, figures run 1..8 across the
 * chapter, the cover and the exit panel sit where they belong, the JSON keeps
 * what a research lesson needs (open questions, no quiz), and every number the
 * worked examples and captions quote is recomputed from lib/quantum/bosonic.js.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BosonicCodesChapter from './BosonicCodesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  SQRT_PI, poisson, cat, photonDistribution, meanPhotons, annihilate, dot, norm2, transmissivity,
  fockFidelity, coherentFidelity, storedFidelity, coherent, densityOf, applyLoss, parityOf, catPhaseFlip,
  bitFlipScale, deltaFromDb, gkpQuadratureError, gkpLogicalError, effectiveSigma, gkpDecode,
  catRepetition, wignerAt, psiCat,
} from '../../lib/quantum/bosonic.js'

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

const LESSON = 'bosonic_codes'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', `${LESSON}.json`,
)

describe('BosonicCodesChapter', () => {
  it('renders every page without an em or en dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<BosonicCodesChapter page={i} />)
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
      const { container, unmount } = render(<BosonicCodesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<BosonicCodesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<BosonicCodesChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.innerHTML).toContain('/projects/cluster-state-mbqc')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('leaves the JSON with what a research lesson needs and no quiz', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('research')
    expect(json.simulation.type).toBe('bosonic_code_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.summary.content.length).toBeGreaterThan(200)
    expect(json.open_questions.length).toBeGreaterThanOrEqual(4)
    for (const q of json.open_questions) {
      expect(q.question.length).toBeGreaterThan(20)
      expect(q.importance.length).toBeGreaterThan(80)
    }
    for (const key of ['theory', 'quiz', 'core_principles', 'overview', 'workflow']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: |α|² = 4 gives P(0) = 0.0183, P(3) = P(4) = 0.195, mean 4, spread 2', () => {
    expect(poisson(4, 0).toFixed(4)).toBe('0.0183')
    expect(poisson(4, 4).toFixed(3)).toBe('0.195')
    expect(poisson(4, 3).toFixed(3)).toBe('0.195')
    expect(meanPhotons(coherent(2)).toFixed(3)).toBe('4.000')
  })

  it('part 02: κt = 0.1 gives η 0.905, fidelities 0.905, 0.670 and 0.991', () => {
    expect(transmissivity(0.1).toFixed(3)).toBe('0.905')
    expect(fockFidelity(4, 0.1).toFixed(3)).toBe('0.670')
    expect(Math.sqrt(transmissivity(0.1)).toFixed(3)).toBe('0.951')
    expect((4 * (1 - Math.sqrt(transmissivity(0.1))) ** 2).toFixed(4)).toBe('0.0095')
    expect(coherentFidelity(4, 0.1).toFixed(3)).toBe('0.991')
    expect(storedFidelity(coherent(2), 0.1).toFixed(3)).toBe('0.991')
    expect((2 * Math.sqrt(transmissivity(0.1))).toFixed(3)).toBe('1.902')
  })

  it('part 03: cat bars 0.037, 0.293, 0.391; mean 4.00; a|C+⟩ ∝ |C−⟩; parity 0.677 and flip 0.161 at κt 0.05; W(0, 0) = ±0.318', () => {
    const d = photonDistribution(cat(2, 1))
    expect([d[0], d[2], d[4]].map((x) => x.toFixed(3))).toEqual(['0.037', '0.293', '0.391'])
    expect(meanPhotons(cat(2, 1)).toFixed(2)).toBe('4.00')
    expect(meanPhotons(cat(2, -1)).toFixed(2)).toBe('4.00')
    const a = annihilate(cat(2, 1))
    expect(dot(a, cat(2, -1)) / Math.sqrt(norm2(a))).toBeCloseTo(1, 9)
    expect(parityOf(applyLoss(densityOf(cat(2, 1)), 0.05)).toFixed(3)).toBe('0.677')
    expect(catPhaseFlip(4, 0.05).toFixed(3)).toBe('0.161')
    expect(wignerAt(psiCat(2, 1), 0, 0).toFixed(3)).toBe('0.318')
    expect(wignerAt(psiCat(2, -1), 0, 0).toFixed(3)).toBe('-0.318')
  })

  it('part 04: bit-flip scales and phase flips at κt = 0.01, one decade per 1.15 photons', () => {
    expect([2, 4, 8].map((n) => bitFlipScale(n).toExponential(2))).toEqual(['1.83e-2', '3.35e-4', '1.13e-7'])
    expect([2, 4, 8].map((n) => catPhaseFlip(n, 0.01).toFixed(4))).toEqual(['0.0188', '0.0382', '0.0736'])
    expect(Math.round(catPhaseFlip(8, 0.01) / bitFlipScale(8) / 1e4)).toBe(65)
    expect((Math.LN10 / 2).toFixed(2)).toBe('1.15')
    expect(bitFlipScale(2) / bitFlipScale(8)).toBeGreaterThan(1e5)
    expect((catPhaseFlip(8, 0.01) / catPhaseFlip(2, 0.01)).toFixed(1)).toBe('3.9')
  })

  it('part 05: spacing 3.545, offset 1.772, 10 dB is Δ 0.316 and peak spread 0.224; 6 dB is 0.354', () => {
    expect((2 * SQRT_PI).toFixed(3)).toBe('3.545')
    expect(SQRT_PI.toFixed(3)).toBe('1.772')
    expect((SQRT_PI / 2).toFixed(3)).toBe('0.886')
    expect(deltaFromDb(10).toFixed(3)).toBe('0.316')
    expect((deltaFromDb(10) / Math.SQRT2).toFixed(3)).toBe('0.224')
    expect((deltaFromDb(6) / Math.SQRT2).toFixed(3)).toBe('0.354')
    expect((SQRT_PI / 2 / (deltaFromDb(6) / Math.SQRT2)).toFixed(1)).toBe('2.5')
    expect(Math.round(SQRT_PI / 2 / (deltaFromDb(10) / Math.SQRT2))).toBe(4)
  })

  it('part 06: σ = 0.3 gives 0.00314 and 0.00626, σ = 0.4 gives 0.0267 and 0.0527; 10 dB alone 1.48e−4; u = 0.9 flips', () => {
    expect((SQRT_PI / 2 / 0.3).toFixed(2)).toBe('2.95')
    expect(gkpQuadratureError(0.3).toFixed(5)).toBe('0.00314')
    expect(gkpLogicalError(0.3).toFixed(5)).toBe('0.00626')
    expect(gkpLogicalError(0.3).toFixed(4)).toBe('0.0063')
    expect(gkpQuadratureError(0.4).toFixed(4)).toBe('0.0267')
    expect(gkpLogicalError(0.4).toFixed(4)).toBe('0.0527')
    expect(Math.round(gkpLogicalError(0.4) / gkpLogicalError(0.3))).toBe(8)
    const s = effectiveSigma(0, deltaFromDb(10))
    expect(s.toFixed(3)).toBe('0.224')
    expect(gkpLogicalError(s).toExponential(2)).toBe('1.48e-4')
    expect(gkpDecode(0.9)).toMatchObject({ m: 1, flip: true })
    expect((SQRT_PI - 0.9).toFixed(2)).toBe('0.87')
  })

  it('part 07: d = 5 at |α|² = 6 gives 0.00167 against 0.0563; at |α|² = 2 bit flips 0.0916', () => {
    const one = catRepetition({ nbar: 6, kappaT: 0.01, d: 1 })
    const five = catRepetition({ nbar: 6, kappaT: 0.01, d: 5 })
    expect(one.total.toFixed(4)).toBe('0.0563')
    expect(Math.exp(-12).toExponential(1)).toBe('6.1e-6')
    expect(five.logicalZ.toFixed(5)).toBe('0.00164')
    expect(five.total.toFixed(5)).toBe('0.00167')
    expect(Math.round(one.total / five.total)).toBe(34)
    expect(catRepetition({ nbar: 2, kappaT: 0.01, d: 5 }).logicalX.toFixed(4)).toBe('0.0916')
    // Longer codes put the best cat size further out.
    const best = (d) => {
      const ns = Array.from({ length: 20 }, (_, i) => 0.5 * (i + 1))
      return ns.reduce((b, n) => (catRepetition({ nbar: n, kappaT: 0.01, d }).total < catRepetition({ nbar: b, kappaT: 0.01, d }).total ? n : b), ns[0])
    }
    expect(best(3)).toBeLessThan(best(7))
    expect(best(1)).toBeLessThanOrEqual(best(3))
  })
})
