/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Adiabatic Computing and Annealing.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * recap quote, on the same lib/quantum/adiabatic.js the figures and the lab
 * draw from. The second is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter, the
 * registry and the page list agree, and the JSON keeps what the practice page
 * needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdiabaticComputingChapter from './AdiabaticComputingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  landauZener, landauZenerSimulated, ising3Problem, spectrum, minimumGap, adiabaticTimeScale, successProbability,
  searchGap, SEARCH_T90, thermalGroundProbability, chooseOneQubo, quboMinimum, quboTable, CHOOSE_WEIGHTS,
  partitionCosts, partitionProblem, trotterSuccess,
} from '../../lib/quantum/adiabatic.js'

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

const LESSON = 'adiabatic_computing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

describe('AdiabaticComputingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<AdiabaticComputingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 120000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<AdiabaticComputingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  }, 120000)

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<AdiabaticComputingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<AdiabaticComputingChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/AdiabaticComputingChapter\.jsx/)
    expect(json.simulation.type).toBe('adiabatic_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('quiz drills agree with the maths module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const drills = json.quiz.map((q) => q.drill).filter(Boolean)
    expect(drills[0].answer).toBeCloseTo(landauZener(0.5, 2), 3)
    expect(drills[1].answer).toBeCloseTo(searchGap(400, 0.5), 6)
    expect(drills[2].answer).toBeCloseTo(1 / 0.1 ** 2, 6)
    const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, 4)
    expect(drills[3].answer).toBe(quboMinimum(Q, offset).value)
  })
})

describe('the numbers the chapter quotes', () => {
  const p = ising3Problem()

  it('part 01: a = 0.5 gives 0.208 at v = 1 (formula and simulation), 0.043 at v = 0.5, 0.0019 at a = 1', () => {
    expect(landauZener(0.5, 1)).toBeCloseTo(0.208, 3)
    expect(landauZenerSimulated(0.5, 1)).toBeCloseTo(0.208, 3)
    expect(landauZener(0.5, 0.5)).toBeCloseTo(0.043, 3)
    expect(landauZener(1, 1)).toBeCloseTo(0.0019, 4)
  })

  it('part 02: ground energy −3 at s = 0 and −2 at s = 1; 000 costs 2, 111 costs 3', () => {
    const sp = spectrum(p, 11)
    expect(sp.levels[0][0]).toBeCloseTo(-3, 9)
    expect(sp.levels[10][0]).toBeCloseTo(-2, 9)
    expect(p.costs[0]).toBe(2)
    expect(p.costs[7]).toBe(3)
    expect(p.costs[2]).toBe(-2)
    expect([p.costs[4], p.costs[5], p.costs[6]]).toEqual([-1, -1, -1])
  })

  it('part 03: Δ_min 0.481 at 0.664, coupling 1.158, scale 5.0, success 0.471 / 0.702 / 0.946 / 0.996', () => {
    const mg = minimumGap(p)
    expect(mg.gap).toBeCloseTo(0.481, 3)
    expect(mg.s).toBeCloseTo(0.664, 3)
    expect(Math.max(...spectrum(p).coupling)).toBeCloseTo(1.158, 3)
    expect(adiabaticTimeScale(p)).toBeCloseTo(5.0, 1)
    expect(successProbability(p, 5)).toBeCloseTo(0.471, 3)
    expect(successProbability(p, 10)).toBeCloseTo(0.702, 3)
    expect(successProbability(p, 10, 'adapted')).toBeCloseTo(0.949, 3)
    expect(successProbability(p, 20)).toBeCloseTo(0.946, 3)
    expect(successProbability(p, 40)).toBeCloseTo(0.996, 3)
  })

  it('part 04: N = 256 has gap 0.0625; 749 linear, 54 local, ratio 14', () => {
    expect(searchGap(256, 0.5)).toBeCloseTo(0.0625, 9)
    const row = SEARCH_T90.find((r) => r.N === 256)
    expect(Math.round(row.linear)).toBe(749)
    expect(Math.round(row.adapted)).toBe(54)
    expect(Math.round(row.linear / row.adapted)).toBe(14)
  })

  it('part 05: thermal readout 0.947 at kT 0.25, 0.693 at 0.5, 0.417 at 1', () => {
    expect(thermalGroundProbability(p.costs, 0.25)).toBeCloseTo(0.947, 3)
    expect(thermalGroundProbability(p.costs, 0.5)).toBeCloseTo(0.693, 3)
    expect(thermalGroundProbability(p.costs, 1)).toBeCloseTo(0.417, 3)
  })

  it('part 06: P = 4 gives Q₁₁ = −7, 8 off the diagonal, minimum −3 at 100, 110 at −1; partition next cost 4, gap 0.055', () => {
    const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, 4)
    expect([Q[0][0], Q[1][1], Q[2][2], Q[0][1], offset]).toEqual([-7, -6, -5, 8, 4])
    expect(quboMinimum(Q, offset)).toEqual({ value: -3, argmin: ['100'] })
    expect(quboTable(Q, offset).find((r) => r.bits.join('') === '110').value).toBe(-1)
    const two = chooseOneQubo(CHOOSE_WEIGHTS, 2)
    expect(quboMinimum(two.Q, two.offset).argmin).toEqual(['100', '110'])
    const c = partitionCosts([2, 3, 4, 5, 6])
    expect(Math.min(...c.filter((x) => x > 0))).toBe(4)
    expect(minimumGap(partitionProblem()).gap).toBeCloseTo(0.055, 3)
  })

  it('part 07: twenty layers give 0.913, ten give 0.138, continuous 0.946', () => {
    expect(trotterSuccess(p, 20, 20)).toBeCloseTo(0.913, 3)
    expect(trotterSuccess(p, 20, 10)).toBeCloseTo(0.138, 3)
    expect(trotterSuccess(p, 20, 100)).toBeCloseTo(0.944, 3)
  })
})
