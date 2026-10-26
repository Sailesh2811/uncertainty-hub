/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Entanglement Swapping and Purification.
 *
 * Two groups. The first pins every number the worked examples quote against
 * lib/quantum/repeaterMath.js, the module the figures and the lab draw from.
 * The second is the ordinary chapter invariants: every page renders with no
 * em dash, figures are numbered across the whole chapter, the registry and
 * the page list agree, and the JSON keeps only what the practice page needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumRepeatersChapter from './QuantumRepeatersChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  swapOutcomes, swapWerner, wernerParameter, chainFidelity, convolve, bbpssw, dejmps, werner, purifyTrace,
  roundsToReach, heraldedLink, bothReady, idleDecayFactor, simulateTwoLinks, nestedRepeater, costExponent,
} from '../../lib/quantum/repeaterMath.js'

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

const LESSON = 'quantum_repeaters'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('QuantumRepeatersChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumRepeatersChapter page={i} />)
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
      const { container, unmount } = render(<QuantumRepeatersChapter page={i} />)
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
    const first = render(<QuantumRepeatersChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumRepeatersChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/QuantumRepeatersChapter\.jsx/)
    expect(json.simulation.type).toBe('repeater_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the numeric drills agree with the module', () => {
    const drills = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill).filter(Boolean)
    const want = [0.25, swapWerner(0.9, 0.8), bbpssw(0.8).fidelity, bbpssw(0.8).success, bothReady(0.1)]
    expect(drills).toHaveLength(want.length)
    drills.forEach((d, i) => expect(Math.abs(d.answer - want[i])).toBeLessThanOrEqual(d.tolerance / 2))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: four outcomes at 0.25; Ψ− is corrected by X then Z', () => {
    const out = swapOutcomes()
    out.forEach((o) => expect(o.probability).toBeCloseTo(0.25, 9))
    expect(out[3]).toMatchObject({ outcome: 'Ψ−', correction: 'X then Z' })
    expect(out[3].fidelity).toBeCloseTo(1, 9)
  })

  it('part 02: 0.90 with 0.80 gives 0.7267; w = 0.8667 × 0.7333 = 0.6356; 0.9 with 0.9 gives 0.8133', () => {
    expect(swapWerner(0.9, 0.8)).toBeCloseTo(0.7267, 4)
    expect(wernerParameter(0.9) * wernerParameter(0.8)).toBeCloseTo(0.6356, 4)
    expect(swapWerner(0.9, 0.9)).toBeCloseTo(0.8133, 4)
    expect(chainFidelity(0.95, 8)).toBeCloseTo(0.682, 3)
    expect(chainFidelity(0.95, 16)).toBeCloseTo(0.499, 3)
    expect(convolve([0.9, 0, 0.1, 0], [0.9, 0, 0.1, 0])[0]).toBeCloseTo(0.82, 9)
  })

  it('part 03: N = 0.7689, F\' = 0.8382; 1/2 is fixed with N = 5/9; 5 rounds and 76 pairs to 0.95', () => {
    expect(bbpssw(0.8).success).toBeCloseTo(0.7689, 4)
    expect(bbpssw(0.8).fidelity).toBeCloseTo(0.8382, 4)
    expect(bbpssw(0.5).fidelity).toBeCloseTo(0.5, 9)
    expect(bbpssw(0.5).success).toBeCloseTo(5 / 9, 9)
    expect(roundsToReach('bbpssw', 0.8, 0.95)).toBe(5)
    expect(Math.round(purifyTrace('bbpssw', 0.8, 5)[5].pairs)).toBe(76)
  })

  it('part 04: second round 0.7446 and 0.9436 against 0.8736; 4 rounds (32 pairs) against 10 (2917)', () => {
    const r1 = dejmps(werner(0.8)).weights
    expect(r1[0] + r1[3]).toBeCloseTo(0.8497, 4)
    expect(r1[1] + r1[2]).toBeCloseTo(0.1503, 4)
    expect(dejmps(r1).success).toBeCloseTo(0.7446, 4)
    expect(dejmps(r1).weights[0]).toBeCloseTo(0.9436, 4)
    expect(bbpssw(bbpssw(0.8).fidelity).fidelity).toBeCloseTo(0.8736, 4)
    expect(roundsToReach('dejmps', 0.8, 0.99)).toBe(4)
    expect(roundsToReach('bbpssw', 0.8, 0.99)).toBe(10)
    expect(Math.round(purifyTrace('dejmps', 0.8, 4)[4].pairs)).toBe(32)
    expect(Math.round(purifyTrace('bbpssw', 0.8, 10)[10].pairs)).toBe(2917)
  })

  it('part 05: 50 km gives 14.74 attempts (7.37 ms), simulated 14.62, keeps 0.679, swaps to 0.694', () => {
    const { p, attemptSeconds } = heraldedLink(50)
    expect(p).toBeCloseTo(0.1, 9)
    expect(bothReady(p)).toBeCloseTo(14.74, 2)
    expect(bothReady(p) * attemptSeconds * 1000).toBeCloseTo(7.37, 2)
    expect(simulateTwoLinks(p).meanMax).toBeCloseTo(14.62, 2)
    const x = Math.exp(-attemptSeconds / 0.01)
    expect(x).toBeCloseTo(0.951, 3)
    const g = idleDecayFactor(p, x)
    expect(g).toBeCloseTo(0.679, 3)
    expect(swapWerner(0.95, 0.25 + 0.7 * g)).toBeCloseTo(0.694, 3)
    expect(swapWerner(0.95, 0.95)).toBeCloseTo(0.903, 3)
  })

  it('part 06: five levels, two rounds: 10.0 pairs at level 1, about 104,000 in all, F 0.945; m = 0 ends at 0.497', () => {
    const n = nestedRepeater({ f0: 0.95, levels: 5, rounds: 2, protocol: 'bbpssw', memoryMs: 1000, segmentKm: 25 })
    expect(n.trace[1].afterSwap).toBeCloseTo(0.903, 3)
    expect(n.trace[1].fidelity).toBeCloseTo(0.949, 3)
    expect(n.trace[1].pairs).toBeCloseTo(10.0, 1)
    expect(Math.round(n.rawPairs / 1000)).toBe(104)
    expect(n.fidelity).toBeCloseTo(0.945, 3)
    expect(1 / heraldedLink(25).p).toBeCloseTo(3.16, 2)
    expect(Math.log10(n.directAttempts)).toBeCloseTo(16, 9)
    expect(costExponent(10.1)).toBeCloseTo(3.3, 1)
    const bare = nestedRepeater({ f0: 0.95, levels: 4, rounds: 0, protocol: 'bbpssw', memoryMs: 1000, segmentKm: 25 })
    expect(bare.fidelity).toBeCloseTo(0.497, 3)
  })
})
