/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Limits of Measurement.
 *
 * Two groups. The first pins every number the worked examples, traps and self
 * checks quote, on the same lib/quantum/metrology.js the figures and the lab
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
import QuantumLimitsChapter from './QuantumLimitsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { KETS, PAULI, matScale, rhoFromBloch } from '../../lib/quantum/densityMatrix.js'
import {
  estimatorStats, mleRamsey, ramseyFisher, crbWidth, qfiPure, qfiMixed, qfiTilted, totalJz, plusProduct, ghzKet,
  sql, heisenberg, deltaGhz, deltaProduct, PRODUCT_PEAK, BOUND_PEAK, deltaOmegaProduct, deltaOmegaBound,
  DEPHASING_GAIN, infoGhz,
} from '../../lib/quantum/metrology.js'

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

const LESSON = 'quantum_limits'
const P = Math.PI

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('QuantumLimitsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumLimitsChapter page={i} />)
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
      const { container, unmount } = render(<QuantumLimitsChapter page={i} />)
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
    const first = render(<QuantumLimitsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumLimitsChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/QuantumLimitsChapter\.jsx/)
    expect(json.simulation.type).toBe('limits_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const drills = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill).filter(Boolean)
    const [f, crb, qfi, ratio, gain] = drills.map((d) => d.answer)
    expect(ramseyFisher(0.8, P / 2)).toBeCloseTo(f, 9)
    expect(crbWidth(400, 1)).toBeCloseTo(crb, 9)
    expect(qfiTilted(P / 2, 0.6)).toBeCloseTo(qfi, 9)
    expect(sql(100) / heisenberg(100)).toBeCloseTo(ratio, 9)
    expect(DEPHASING_GAIN).toBeCloseTo(gain, 3)
  })
})

describe('the numbers the chapter quotes', () => {
  const HZ = matScale(PAULI.Z, 0.5)

  it('part 01: four shots at 60°, and k = 70 of 100 at C = 0.9', () => {
    const s = estimatorStats(4, 1, P / 3)
    expect(s.pmf[4]).toBeCloseTo(0.32, 2)
    expect(s.mean).toBeCloseTo(0.884, 3)
    expect((s.mean * 180) / P).toBeCloseTo(50.6, 1)
    expect(s.bias).toBeCloseTo(-0.164, 3)
    expect(s.variance).toBeCloseTo(0.447, 3)
    expect(s.mse).toBeCloseTo(0.473, 3)
    expect(mleRamsey(70, 100, 0.9)).toBeCloseTo(1.110, 3)
    expect((mleRamsey(70, 100, 0.9) * 180) / P).toBeCloseTo(63.6, 1)
  })

  it('part 02: C = 0.8 gives 0.640, 0.471, 0.308', () => {
    expect(ramseyFisher(0.8, P / 2)).toBeCloseTo(0.640, 3)
    expect(ramseyFisher(0.8, P / 4)).toBeCloseTo(0.471, 3)
    expect(ramseyFisher(0.8, P / 6)).toBeCloseTo(0.308, 3)
    expect(ramseyFisher(1, (10 * P) / 180)).toBe(1)
  })

  it('part 03: C = 0.9 at 60°, the ratios to the bound, and the biased trap', () => {
    const F = ramseyFisher(0.9, P / 3)
    expect(F).toBeCloseTo(0.762, 3)
    expect(1 / (100 * F)).toBeCloseTo(0.0131, 4)
    expect(crbWidth(100, F)).toBeCloseTo(0.115, 3)
    const ratio = (N) => estimatorStats(N, 0.9, P / 3).variance * N * F
    expect(ratio(10)).toBeCloseTo(1.231, 3)
    expect(ratio(100)).toBeCloseTo(1.024, 3)
    expect(ratio(1000)).toBeCloseTo(1.002, 3)
    expect(estimatorStats(100, 0.9, P / 3).bias).toBeCloseTo(-0.004, 3)
    expect(estimatorStats(10, 0.9, P / 3).bias).toBeCloseTo(-0.047, 3)
    const t = estimatorStats(4, 1, 0.2)
    expect(t.pmf[4]).toBeCloseTo(0.96, 2)
    expect(t.variance).toBeCloseTo(0.042, 3)
    expect(t.bias).toBeCloseTo(-0.159, 3)
    expect(crbWidth(10000, 1)).toBeCloseTo(0.01, 12)
  })

  it('part 04: |+⟩ gives 1, 30° gives 0.25, the equator gives C², and 0.6 gives 0.36', () => {
    expect(qfiPure(KETS['|+>'], HZ)).toBeCloseTo(1, 12)
    expect(qfiTilted(P / 6)).toBeCloseTo(0.25, 12)
    expect(qfiMixed(rhoFromBloch({ x: 0.7, y: 0, z: 0 }), HZ)).toBeCloseTo(ramseyFisher(0.7, P / 2), 8)
    expect(qfiTilted(P / 2, 0.6)).toBeCloseTo(0.36, 12)
    expect(crbWidth(100, 0.36)).toBeCloseTo(0.167, 3)
  })

  it('parts 05 and 06: 100 qubits give 0.1 and 0.01; N = 10 gives 0.316 and 0.1', () => {
    expect(qfiPure(plusProduct(4), totalJz(4))).toBeCloseTo(4, 9)
    expect(qfiPure(ghzKet(4), totalJz(4))).toBeCloseTo(16, 9)
    expect(sql(100)).toBeCloseTo(0.1, 12)
    expect(heisenberg(100)).toBeCloseTo(0.01, 12)
    expect(4 * 50 ** 2).toBe(10000)
    expect(sql(10)).toBeCloseTo(0.316, 3)
  })

  it('part 07: the product peak, the bound, the worked example and the trap', () => {
    expect(PRODUCT_PEAK()).toBeCloseTo(0.184, 3)
    expect(infoGhz(1 / 8, 4)).toBeCloseTo(PRODUCT_PEAK(), 12)
    expect(BOUND_PEAK()).toBe(0.5)
    expect(deltaOmegaProduct(1e4, 1, 100)).toBeCloseTo(0.233, 3)
    expect(deltaOmegaBound(1e4, 1, 100)).toBeCloseTo(0.141, 3)
    expect(DEPHASING_GAIN).toBeCloseTo(1.649, 3)
    expect(1 - 1 / DEPHASING_GAIN).toBeCloseTo(0.39, 2)
    expect(deltaGhz(100, 0.01)).toBeCloseTo(0.027, 3)
    expect(deltaProduct(100, 0.01)).toBeCloseTo(0.101, 3)
  })
})
