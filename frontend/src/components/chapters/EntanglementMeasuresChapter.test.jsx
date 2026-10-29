/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Measuring Entanglement.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/info/entanglementMeasures.js the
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
import EntanglementMeasuresChapter from './EntanglementMeasuresChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  phiPlus, partialPair, classicalCoins, werner, dampedHalf, deg, ptEigenvalues, negativity, logNegativity,
  isPpt, entanglementEntropy, concurrence, eofFromC, chshMax, fidelityPhiPlus, witnessValue, applyLocal,
  filterOnce, bbpsswRound, distill, partialTrace, vonNeumann, binaryEntropy,
} from '../../lib/info/entanglementMeasures.js'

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

const LESSON = 'entanglement_measures'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to3 = (v) => Number(v.toFixed(3))

describe('EntanglementMeasuresChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<EntanglementMeasuresChapter page={i} />)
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
      const { container, unmount } = render(<EntanglementMeasuresChapter page={i} />)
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
    const first = render(<EntanglementMeasuresChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<EntanglementMeasuresChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/quantum_channel_capacity"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/EntanglementMeasuresChapter\.jsx/)
    expect(json.simulation.type).toBe('entanglement_measure_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    expect(isPpt(classicalCoins())).toBe(true)
    expect(isPpt(werner(0.6))).toBe(false)
    expect(Math.round(1000 * binaryEntropy(0.75))).toBe(811)
    close(negativity(werner(0.5)), 0.125)
    close(concurrence(dampedHalf(0.36)), 0.8, 6)
    close(fidelityPhiPlus(werner(0.6)), 0.7)
    close(chshMax(werner(0.6)), 2 * Math.SQRT2 * 0.6, 7)
    close(bbpsswRound(0.5).F, 0.5)
    expect(bbpsswRound(0.5).success).toBeCloseTo(0.556, 3)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: Φ+, the coins and I/4 all have qubit A at I/2, entropy 1', () => {
    for (const r of [phiPlus(), classicalCoins(), werner(0)]) {
      const a = partialTrace(r, 'A')
      close(a[0][0][0], 0.5)
      close(a[0][1][0], 0)
      close(vonNeumann(a), 1)
    }
    expect(isPpt(phiPlus())).toBe(false)
    expect(isPpt(werner(0))).toBe(true)
  })

  it('part 02: at θ = 60° C is 0.866, 0.217 after depolarizing, 0 after measuring; fidelity 0.933 to 0.033', () => {
    const r = partialPair(deg(60))
    expect(to3(concurrence(r))).toBe(0.866)
    expect(to3(concurrence(applyLocal(r, 'unitary')))).toBe(0.866)
    expect(to3(concurrence(applyLocal(r, 'depolarize')))).toBe(0.217)
    expect(to3(concurrence(applyLocal(r, 'measure')))).toBe(0)
    expect(to3(fidelityPhiPlus(r))).toBe(0.933)
    expect(to3(fidelityPhiPlus(applyLocal(r, 'unitary')))).toBe(0.033)
    const f = filterOnce(deg(60))
    close(f.success, 0.5)
    expect(to3(f.before)).toBe(0.811)
    close(f.afterAverage, 0.5)
  })

  it('part 03: θ = 60° gives 0.75, 0.25, E = 0.811; θ = 30° gives 0.933, 0.355 and C = 0.5', () => {
    const r = partialPair(deg(60))
    expect(to3(entanglementEntropy(r))).toBe(0.811)
    close(Math.cos(deg(30)) ** 2, 0.75)
    expect(Math.round(1000 * entanglementEntropy(r))).toBe(811)
    const q = partialPair(deg(30))
    expect(to3(Math.cos(deg(15)) ** 2)).toBe(0.933)
    expect(to3(entanglementEntropy(q))).toBe(0.355)
    expect(to3(concurrence(q))).toBe(0.5)
    expect(to3(negativity(partialPair(deg(90))))).toBe(0.5)
  })

  it('part 04: Werner v = 0.5 has 0.375 three times and −0.125; N 0.125, EN 0.322; the coins 0, 0, 0.5, 0.5', () => {
    expect(ptEigenvalues(werner(0.5)).map(to3)).toEqual([-0.125, 0.375, 0.375, 0.375])
    expect(to3(logNegativity(werner(0.5)))).toBe(0.322)
    expect(ptEigenvalues(classicalCoins()).map(to3)).toEqual([0, 0, 0.5, 0.5])
    close(negativity(classicalCoins()), 0)
    expect(ptEigenvalues(phiPlus()).map(to3)).toEqual([-0.5, 0.5, 0.5, 0.5])
    close(ptEigenvalues(werner(1 / 3))[0], 0)
  })

  it('part 05: damping 0.36 gives C 0.8, EF 0.722, S 2.263; 0.5 gives S 2 and C 0.707; 0.75 gives 0.5 and 0.355', () => {
    expect(to3(concurrence(dampedHalf(0.36)))).toBe(0.8)
    expect(to3(eofFromC(0.8))).toBe(0.722)
    expect(to3(1 - eofFromC(0.8))).toBe(0.278)
    expect(to3(chshMax(dampedHalf(0.36)))).toBe(2.263)
    expect(to3(chshMax(dampedHalf(0.5)))).toBe(2)
    expect(to3(concurrence(dampedHalf(0.5)))).toBe(0.707)
    expect(to3(concurrence(dampedHalf(0.75)))).toBe(0.5)
    expect(to3(eofFromC(0.5))).toBe(0.355)
  })

  it('part 06: v = 0.6 gives F 0.7, witness −0.2, N 0.2, C 0.4, EF 0.250, S 1.697; v = 0.3 gives 0.475 and +0.025', () => {
    const r = werner(0.6)
    expect(to3(fidelityPhiPlus(r))).toBe(0.7)
    expect(to3(witnessValue(r))).toBe(-0.2)
    expect(to3(negativity(r))).toBe(0.2)
    expect(to3(concurrence(r))).toBe(0.4)
    expect(to3(eofFromC(concurrence(r)))).toBe(0.25)
    expect(to3((1 + Math.sqrt(1 - 0.16)) / 2)).toBe(0.958)
    expect(to3(chshMax(r))).toBe(1.697)
    expect(to3(fidelityPhiPlus(werner(0.3)))).toBe(0.475)
    expect(to3(witnessValue(werner(0.3)))).toBe(0.025)
    expect(isPpt(werner(0.3))).toBe(true)
  })

  it('part 07: F = 0.75 gives 0.788, success 0.722, 0.361 kept; five rounds 0.923 and about 1 in 100', () => {
    const one = bbpsswRound(0.75)
    expect(to3(one.F)).toBe(0.788)
    expect(to3(one.success)).toBe(0.722)
    const run = distill(0.75, 5)
    expect(to3(run[1].yield)).toBe(0.361)
    expect(to3(run[5].F)).toBe(0.923)
    expect(Math.round(1 / run[5].yield)).toBe(101)
    close(distill(0.5, 5)[5].F, 0.5)
  })

  it('part 08: eigenvalues −0.2, 0.3, 0.4, 0.5 give N 0.2 and EN 0.485', () => {
    expect(to3(Math.log2(1 + 2 * 0.2))).toBe(0.485)
  })
})
