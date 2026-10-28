/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at GHZ Probes and Spin Squeezing.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * self checks quote, on lib/quantum/entangledProbes.js, the module the
 * figures and the lab draw from. The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered
 * across the whole chapter, the registry and the page list agree, and the
 * JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import EntangledProbesChapter from './EntangledProbesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  ghzCircuitState, parityOfState, decodeProbability, fringePeriod, ghzDeltaPhi, productDeltaPhi,
  ghzVisibility, qubitCoherence, optimalRunTime, bestFrequencyError, crossoverTime, ladderEstimate,
  seededRng, circDist, twistedMoments, principalVariances, winelandXi2, toDb, optimalTwist, squeezingSlope,
} from '../../lib/quantum/entangledProbes.js'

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

const LESSON = 'entangled_probes'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('EntangledProbesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<EntangledProbesChapter page={i} />)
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
      const { container, unmount } = render(<EntangledProbesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice && i < 3) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<EntangledProbesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<EntangledProbesChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/EntangledProbesChapter\.jsx/)
    expect(json.simulation.type).toBe('entangled_probe_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('quotes in its numeric drills the numbers the module gives', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const drills = json.quiz.map((q) => q.drill).filter(Boolean)
    const answers = drills.map((d) => d.answer)
    expect(answers).toContain(Number((5 * 0.1).toFixed(3)))
    expect(answers).toContain(Number(fringePeriod(8).toFixed(3)))
    expect(answers).toContain(Number(twistedMoments(100, 0).Vzz.toFixed(3)))
    expect(answers).toContain(Number((-toDb(0.25)).toFixed(2)))
    expect(answers).toContain(Number(ghzVisibility(10, 1, -Math.log(0.95)).toFixed(3)))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: four qubits at φ = 0.2 gather 0.8; parity 0.697 against 0.980', () => {
    const psi = ghzCircuitState(4, 0.2)
    expect(Math.atan2(psi[15][1], psi[15][0])).toBeCloseTo(0.8, 12)
    expect(parityOfState(psi)).toBeCloseTo(0.697, 3)
    expect(parityOfState(ghzCircuitState(1, 0.2))).toBeCloseTo(0.980, 3)
    expect(decodeProbability(4, 0.2)).toBeCloseTo((1 + Math.cos(0.8)) / 2, 12)
  })

  it('part 02: N = 8 gives 0.125 against 0.354, a ratio of 8, period 0.785; N = 4 period 1.571', () => {
    expect(ghzDeltaPhi(8)).toBeCloseTo(0.125, 12)
    expect(productDeltaPhi(8)).toBeCloseTo(0.354, 3)
    expect((productDeltaPhi(8) / ghzDeltaPhi(8)) ** 2).toBeCloseTo(8, 9)
    expect(fringePeriod(8)).toBeCloseTo(0.785, 3)
    expect(fringePeriod(4)).toBeCloseTo(1.571, 3)
  })

  it('part 03: γ = 10, N = 10, T = 1 s: 50 ms and 5 ms, visibility 0.607, δω 2.332 either way', () => {
    expect(optimalRunTime(10, 10, false)).toBeCloseTo(0.05, 12)
    expect(optimalRunTime(10, 10, true)).toBeCloseTo(0.005, 12)
    expect(qubitCoherence(10, 0.05)).toBeCloseTo(0.607, 3)
    expect(ghzVisibility(10, 10, 0.005)).toBeCloseTo(0.607, 3)
    expect(bestFrequencyError(10, 10, 1, false)).toBeCloseTo(2.332, 3)
    expect(bestFrequencyError(10, 10, 1, true)).toBeCloseTo(2.332, 3)
  })

  it('part 03 self check: crossover 1.485 ms; 0.278 against 0.391 at 1 ms, 1.378 against 0.477 at 3 ms', () => {
    expect(crossoverTime(8, 0.1)).toBeCloseTo(1.485, 3)
    expect(ghzDeltaPhi(8, ghzVisibility(8, 0.1, 1))).toBeCloseTo(0.278, 3)
    expect(productDeltaPhi(8, qubitCoherence(0.1, 1))).toBeCloseTo(0.391, 3)
    expect(ghzDeltaPhi(8, ghzVisibility(8, 0.1, 3))).toBeCloseTo(1.378, 3)
    expect(productDeltaPhi(8, qubitCoherence(0.1, 3))).toBeCloseTo(0.477, 3)
  })

  it('part 04: seed 1 at φ = 2.00 gives 1.837, 1.963, 1.963, 1.974, error 0.026 after 720 uses', () => {
    const L = ladderEstimate(2.0, { stages: 4, shots: 24, rng: seededRng(1) })
    expect(L.map((s) => s.estimate.toFixed(3))).toEqual(['1.837', '1.963', '1.963', '1.974'])
    expect(L[1].theta).toBeCloseTo(3.927, 3)
    expect(L[1].candidates.map((c) => c.toFixed(3))).toEqual(['1.963', '5.105'])
    expect(circDist(L[1].candidates[0], L[0].estimate)).toBeCloseTo(0.13, 2)
    expect(circDist(L[1].candidates[1], L[0].estimate)).toBeCloseTo(3.02, 2)
    expect(L[3].error).toBeCloseTo(0.026, 3)
    expect(L[3].uses).toBe(720)
  })

  it('part 05: N = 100 has ⟨Jx⟩ = 50, Var 25, angle 0.1; N = 400 has Var 100, angle 0.05', () => {
    const m = twistedMoments(100, 0)
    expect(m.jx).toBeCloseTo(50, 9)
    expect(m.Vzz).toBeCloseTo(25, 9)
    expect(m.Vyy).toBeCloseTo(25, 9)
    expect(Math.sqrt(m.Vzz) / m.jx).toBeCloseTo(0.1, 9)
    const m4 = twistedMoments(400, 0)
    expect(m4.Vyy).toBeCloseTo(100, 6)
    expect(Math.sqrt(m4.Vyy) / m4.jx).toBeCloseTo(0.05, 9)
    expect(winelandXi2(100, m)).toBeCloseTo(1, 9)
  })

  it('part 06: N = 100, μ = 0.10: ⟨Jx⟩ 44.18, Vmin 1.229 at −12.3°, ξ² 0.063 (−12.0 dB), bare Jz 1.281', () => {
    const m = twistedMoments(100, 0.1)
    const p = principalVariances(m)
    expect(m.jx).toBeCloseTo(44.18, 2)
    expect(p.min).toBeCloseTo(1.229, 3)
    expect((p.theta * 180) / Math.PI).toBeCloseTo(-12.3, 1)
    expect(winelandXi2(100, m)).toBeCloseTo(0.063, 3)
    expect(toDb(winelandXi2(100, m))).toBeCloseTo(-12.0, 1)
    expect(winelandXi2(100, m, m.Vzz)).toBeCloseTo(1.281, 3)
    expect(1 / winelandXi2(100, m)).toBeCloseTo(16, 0)
  })

  it('part 06: the optimum is μ = 0.101, ξ² 0.063 at N = 100 and 0.012 (−19.2 dB) at 1000; slopes −0.69 and −0.72', () => {
    const o = optimalTwist(100)
    expect(o.mu).toBeCloseTo(0.101, 3)
    expect(o.xi2).toBeCloseTo(0.063, 3)
    const big = optimalTwist(1000)
    expect(big.xi2).toBeCloseTo(0.012, 3)
    expect(big.dB).toBeCloseTo(-19.2, 1)
    expect(squeezingSlope(10, 100)).toBeCloseTo(-0.69, 2)
    expect(squeezingSlope(100, 1000)).toBeCloseTo(-0.72, 2)
  })

  it('parts 06 and 07: ξ² = 0.25 is −6.02 dB and δφ 0.05 at N = 100; 3 dB is ξ² 0.501, a gain of 2.0 and 1.41', () => {
    expect(toDb(0.25)).toBeCloseTo(-6.02, 2)
    expect(Math.sqrt(0.25) / 10).toBeCloseTo(0.05, 12)
    const xi2 = 10 ** (-3 / 10)
    expect(xi2).toBeCloseTo(0.501, 3)
    expect(1 / xi2).toBeCloseTo(2.0, 1)
    expect(Math.sqrt(1 / xi2)).toBeCloseTo(1.41, 2)
  })
})
