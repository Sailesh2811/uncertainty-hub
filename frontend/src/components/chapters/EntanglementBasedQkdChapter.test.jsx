/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at E91 and Device Independence.
 *
 * The first group is the ordinary chapter invariants. The second pins every
 * number the worked examples, self checks, figures and quiz quote, on the
 * same lib/quantum/e91.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import EntanglementBasedQkdChapter from './EntanglementBasedQkdChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { densityOf, PAIRS, blochOf, binaryEntropy, maxDiff } from '../../lib/quantum/densityMatrix.js'
import {
  bobConditional, bb84Ket, siftedError, wernerQber, CLASSICAL_SOURCE, monogamyBound, eveBound, diRate, diRateRaw,
  bb84Rate, wernerPoint, DI_WERNER_V, DI_WERNER_Q, BB84_THRESHOLD_Q, lossyPoint, DI_ETA_THRESHOLD, chsh,
  correlator, CHSH_ANGLES, TSIRELSON, noisyBell,
} from '../../lib/quantum/e91.js'
import { DETECTION_THRESHOLD } from '../../lib/quantum/bellInequality.js'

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

const LESSON = 'entanglement_based_qkd'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('EntanglementBasedQkdChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<EntanglementBasedQkdChapter page={i} />)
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
      const { container, unmount } = render(<EntanglementBasedQkdChapter page={i} />)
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
    const first = render(<EntanglementBasedQkdChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<EntanglementBasedQkdChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/EntanglementBasedQkdChapter\.jsx/)
    expect(json.simulation.type).toBe('e91_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const bell = densityOf(PAIRS['Φ+'])

  it('part 01: matching bases give E = 1, mismatched E = 0; half the rounds survive sifting', () => {
    close(correlator(bell, 0, 0), 1)
    close(correlator(bell, 90, 90), 1)
    close(correlator(bell, 0, 90), 0)
    close(siftedError(bell, 0), 0)
  })

  it('part 02: Bob holds the BB84 state; v = 0.9 gives Bloch length 0.9 and Q = 0.05; v = 0.8 gives 0.10', () => {
    for (const [basis, angle] of [['Z', 0], ['X', 90]]) {
      for (const x of [0, 1]) {
        const { p, rho } = bobConditional(bell, angle, x)
        close(p, 0.5)
        expect(maxDiff(rho, densityOf(bb84Ket(x, basis)))).toBeLessThan(1e-12)
      }
    }
    const b = blochOf(bobConditional(noisyBell(0.9), 90, 0).rho)
    close(b.x, 0.9)
    close(siftedError(noisyBell(0.9), 90), 0.05)
    close(wernerQber(0.8), 0.1)
  })

  it('part 03: the classical source has Q_Z = 0, Q_X = 0.5, average 0.25, S = 1.414', () => {
    close(siftedError(CLASSICAL_SOURCE, 0), 0)
    close(siftedError(CLASSICAL_SOURCE, 90), 0.5)
    close((siftedError(CLASSICAL_SOURCE, 0) + siftedError(CLASSICAL_SOURCE, 90)) / 2, 0.25)
    expect(chsh(CLASSICAL_SOURCE, CHSH_ANGLES)).toBeCloseTo(1.414, 3)
    close(siftedError(noisyBell(0.9), 0), 0.05)
  })

  it('part 04: monogamy leaves 0 at 2√2, 1.32 at 2.5, 2 at 2', () => {
    close(monogamyBound(TSIRELSON), 0, 6)
    expect(monogamyBound(2.5)).toBeCloseTo(1.32, 2)
    close(monogamyBound(2), 2)
  })

  it('part 05: a sixth of rounds are key, two thirds test; Φ+ gives Q = 0 and S = 2.828', () => {
    close(0.5 * (1 / 3), 1 / 6)
    close(chsh(bell, CHSH_ANGLES), TSIRELSON)
    close(correlator(noisyBell(0.6), 0, 0), 0.6)
    expect(correlator(bell, 0, 45)).toBeCloseTo(0.707, 3)
  })

  it('part 06: v = 0.9 gives S 2.546, h(Q) 0.286, Eve 0.489, r 0.225, BB84 0.427; thresholds 7.1% and 11.0%', () => {
    const { S, Q } = wernerPoint(0.9)
    expect(S).toBeCloseTo(2.546, 3)
    expect((S / 2) ** 2 - 1).toBeCloseTo(0.620, 3)
    expect(Math.sqrt((S / 2) ** 2 - 1)).toBeCloseTo(0.787, 3)
    expect(binaryEntropy(Q)).toBeCloseTo(0.286, 3)
    expect(eveBound(S)).toBeCloseTo(0.489, 3)
    expect(diRate(S, Q)).toBeCloseTo(0.225, 3)
    expect(bb84Rate(Q)).toBeCloseTo(0.427, 3)
    expect(DI_WERNER_V).toBeCloseTo(0.857, 3)
    expect(100 * DI_WERNER_Q).toBeCloseTo(7.1, 1)
    expect(TSIRELSON * DI_WERNER_V).toBeCloseTo(2.42, 2)
    expect(100 * BB84_THRESHOLD_Q).toBeCloseTo(11.0, 1)
    close(eveBound(2), 1)
    close(diRate(2, 0), 0)
  })

  it('part 07: η = 0.95 gives 2.558, 0.0475, 0.2757 + 0.4735, r 0.251; η = 0.90 gives 2.311, 0.09, −0.18; thresholds 0.923 and 0.828', () => {
    const p = lossyPoint(1, 0.95)
    expect(p.S).toBeCloseTo(2.558, 3)
    close(p.Q, 0.0475)
    expect(binaryEntropy(p.Q)).toBeCloseTo(0.2757, 4)
    expect(eveBound(p.S)).toBeCloseTo(0.4735, 4)
    expect((1 + Math.sqrt((p.S / 2) ** 2 - 1)) / 2).toBeCloseTo(0.899, 3)
    expect(p.rate).toBeCloseTo(0.251, 3)
    const q = lossyPoint(1, 0.9)
    expect(q.S).toBeCloseTo(2.311, 3)
    close(q.Q, 0.09)
    expect(binaryEntropy(0.09)).toBeCloseTo(0.436, 3)
    expect(eveBound(q.S)).toBeCloseTo(0.742, 3)
    expect(diRateRaw(q.S, q.Q)).toBeCloseTo(-0.18, 2)
    expect(DI_ETA_THRESHOLD).toBeCloseTo(0.923, 3)
    expect(DETECTION_THRESHOLD).toBeCloseTo(0.828, 3)
  })

  it('the quiz: Q 0.03, average 0.25, S_AC 1.114, r 0.534 (BB84 0.611), S 2.687 with Q 2.5% and r 0.539', () => {
    close(wernerQber(0.94), 0.03)
    expect(monogamyBound(2.6)).toBeCloseTo(1.114, 3)
    expect(binaryEntropy(0.03)).toBeCloseTo(0.194, 3)
    expect(eveBound(2.7)).toBeCloseTo(0.272, 3)
    expect(diRate(2.7, 0.03)).toBeCloseTo(0.534, 3)
    expect(bb84Rate(0.03)).toBeCloseTo(0.611, 3)
    const w = wernerPoint(0.95)
    expect(w.S).toBeCloseTo(2.687, 3)
    close(w.Q, 0.025)
    expect(diRate(w.S, w.Q)).toBeCloseTo(0.539, 3)

    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    const drills = quiz.filter((q) => q.drill).map((q) => q.drill.answer)
    expect(drills).toEqual([0.03, 0.25, 1.114, 0.534, 2.687])
  })
})
