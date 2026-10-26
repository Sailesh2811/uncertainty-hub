/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at From Raw Bits to a Secret Key.
 *
 * The first group is the ordinary chapter invariants. The second pins every
 * number the worked examples, self checks and captions quote, on the same
 * lib/quantum/qkdPipeline.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QkdInPracticeChapter from './QkdInPracticeChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  h, cascadeEfficiency, meanEfficiency, binaryCost, cascadeBlockSize, extractableBits, secretFractionF,
  finiteKeyLength, finiteFraction, minimumBlock, poisson, multiPhoton, linkObservables, singlePhoton,
  decoyRate, optimalMu, maxDistance, F_CASCADE, formatSci, GYS,
} from '../../lib/quantum/qkdPipeline.js'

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

const LESSON = 'qkd_in_practice'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('QkdInPracticeChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QkdInPracticeChapter page={i} />)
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
      const { container, unmount } = render(<QkdInPracticeChapter page={i} />)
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
    const first = render(<QkdInPracticeChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QkdInPracticeChapter page={pages.length - 1} />)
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/QkdInPracticeChapter\.jsx/)
    expect(json.simulation.type).toBe('key_pipeline_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const run = cascadeEfficiency(10000, 0.03, { seed: 1 })

  it('part 01: blocks of 24, 417 of them; passes fix 164, 134 (67 reopened), 2, 0; 2,239 parities', () => {
    expect(cascadeBlockSize(0.03)).toBe(24)
    expect(run.passes[0].blocks).toBe(417)
    expect(run.passes.map((p) => p.fixed)).toEqual([164, 134, 2, 0])
    expect(run.passes[0].errorsLeft).toBe(136)
    expect(run.passes[1].reopened).toBe(67)
    expect(run.passes[1].errorsLeft).toBe(2)
    expect(run.leaked).toBe(2239)
    expect(binaryCost(32)).toBe(5)
    expect(cascadeBlockSize(3 / 48)).toBe(12)
  })

  it('part 02: h(0.03) = 0.194, limit 1,944, f = 1.152, five-seed mean 1.16; 50,000 at 2% leaks 8,486', () => {
    expect(h(0.03)).toBeCloseTo(0.194, 3)
    expect(Math.round(10000 * h(0.03))).toBe(1944)
    expect(run.f).toBeCloseTo(1.152, 3)
    expect(meanEfficiency(10000, 0.03).f).toBeCloseTo(F_CASCADE, 2)
    expect(Math.round(50000 * h(0.02))).toBe(7072)
    expect(Math.round(1.2 * 50000 * h(0.02))).toBe(8486)
    const f1 = cascadeEfficiency(10000, 0.01, { seed: 1 }).f
    const f10 = cascadeEfficiency(10000, 0.1, { seed: 1 }).f
    expect(Math.round((f1 - 1) * 100)).toBe(13)
    expect(Math.round((f10 - 1) * 100)).toBe(23)
  })

  it('part 03: 933 bits from 1,000; r = 0.611 at f = 1 and 0.580 at f = 1.16', () => {
    expect(extractableBits(1000, 1e-10)).toBe(933)
    expect(secretFractionF(0.03, 1)).toBeCloseTo(0.611, 3)
    expect(secretFractionF(0.03, 1.16)).toBeCloseTo(0.580, 3)
  })

  it('part 04: the block gives 4,232 bits, 5,817 without finite terms; no key below 696', () => {
    const L = finiteKeyLength({ n: 10000, q: 0.03, leak: run.leaked })
    expect(L.delta).toBeCloseTo(0.0339, 4)
    expect(h(L.qPhase)).toBeCloseTo(0.343, 3)
    expect(Math.round(L.phase)).toBe(3429)
    expect(L.length).toBe(4232)
    expect(Math.round(10000 - 10000 * h(0.03) - run.leaked)).toBe(5817)
    expect(minimumBlock(0.03)).toBe(696)
    expect(finiteFraction(1000, 0.03)).toBeCloseTo(0.098, 3)
    expect(finiteFraction(1e4, 0.03)).toBeCloseTo(0.42, 2)
    expect(finiteFraction(1e6, 0.03)).toBeCloseTo(0.563, 3)
  })

  it('part 05: μ = 0.1 gives 0.905, 0.0905, 0.00468 (4.9%); Δ = 3.48 at 25 km; 23% at μ = 0.5', () => {
    expect(poisson(0.1, 0)).toBeCloseTo(0.905, 3)
    expect(poisson(0.1, 1)).toBeCloseTo(0.0905, 4)
    expect(multiPhoton(0.1)).toBeCloseTo(0.00468, 5)
    expect(multiPhoton(0.1) / (1 - poisson(0.1, 0))).toBeCloseTo(0.049, 3)
    expect(multiPhoton(0.5) / (1 - poisson(0.5, 0))).toBeCloseTo(0.23, 2)
    expect(multiPhoton(0.5)).toBeCloseTo(0.090, 3)
    const { Q } = linkObservables(25, 0.1)
    expect(Q).toBeCloseTo(1.34e-3, 5)
    expect(multiPhoton(0.1) / Q).toBeCloseTo(3.48, 2)
    expect(linkObservables(0, 0.1).Q).toBeLessThan(multiPhoton(0.1))
    expect(linkObservables(0, 0.5).Q).toBeLessThan(multiPhoton(0.5))
  })

  it('part 06: the 50 km example', () => {
    const mu = 0.479
    const { eta, Q, E } = linkObservables(50, mu)
    const { Y1, e1, Q1 } = singlePhoton(50, mu)
    expect(eta).toBeCloseTo(4.01e-3, 5)
    expect(Q).toBeCloseTo(1.92e-3, 5)
    expect(E).toBeCloseTo(0.0334, 4)
    expect(Y1).toBeCloseTo(4.01e-3, 5)
    expect(e1).toBeCloseTo(0.0332, 4)
    expect(Q1).toBeCloseTo(1.19e-3, 5)
    expect(Q1 / Q).toBeCloseTo(0.62, 2)
    expect(h(E)).toBeCloseTo(0.211, 3)
    expect(h(e1)).toBeCloseTo(0.210, 3)
    expect(Q * GYS.f * h(E)).toBeCloseTo(4.95e-4, 6)
    expect(Q1 * (1 - h(e1))).toBeCloseTo(9.40e-4, 6)
    expect(formatSci(decoyRate(50, mu))).toBe('2.23 × 10⁻⁴')
    expect(optimalMu(50, true).mu).toBeCloseTo(0.479, 3)
    expect(optimalMu(50, false).rate).toBeLessThanOrEqual(0)
  })

  it('part 07: 0 km rates and the two ranges', () => {
    const d = optimalMu(0, true)
    const g = optimalMu(0, false)
    expect(d.mu).toBeCloseTo(0.486, 3)
    expect(formatSci(d.rate)).toBe('2.55 × 10⁻³')
    expect(g.mu).toBeCloseTo(0.026, 3)
    expect(formatSci(g.rate)).toBe('1.53 × 10⁻⁴')
    expect(Math.round(d.rate / g.rate)).toBe(17)
    const dMax = maxDistance(true)
    const gMax = maxDistance(false)
    expect(dMax).toBeCloseTo(142.2, 1)
    expect(gMax).toBeCloseTo(40.2, 1)
    expect(dMax / gMax).toBeCloseTo(3.5, 1)
  })
})
