/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Light and Matter.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/optics/lightMatter.js the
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
import LightMatterChapter from './LightMatterChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  lorentz, rabiFromField, intensityOfField, rabiMax, generalisedRabi, rabiP1, exactTwoLevel, exactResonance,
  blochSiegert, steadyPop, powerWidth, satIntensity, dressedEnergies, dressedWeight, collapseTime, revivalTime,
  revivalPeak, TAU, fmt,
} from '../../lib/optics/lightMatter.js'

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

const LESSON = 'light_matter_interaction'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const EA0 = 1.602176634e-19 * 5.29177210903e-11
const RB_GAMMA = TAU * 6.065e6

describe('LightMatterChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LightMatterChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LightMatterChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  }, 30000)

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<LightMatterChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<LightMatterChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/master_equation"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/LightMatterChapter\.jsx/)
    expect(json.simulation.type).toBe('light_matter_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(lorentz(0.5, 1).absorption, 0.5)
    close(lorentz(Math.sqrt(3) / 2, 1).absorption, 0.25)
    expect(quiz[1].answer).toBe(String(rabiMax(1, 1)))
    expect(quiz[3].answer).toContain(fmt(1 + blochSiegert(0.1, 1), 4))
    expect(quiz[4].answer).toBe(String(steadyPop(3, 0, 1)))
    expect(quiz[5].answer).toBe(`${dressedEnergies(3, 1).splitting}g`)
    expect(revivalTime(1, 16)).toBeCloseTo(25.13, 2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: A = 0.5, D = −0.5 at γ/2; 0.2 and −0.4 at γ; a tenth at 3γ/2', () => {
    close(lorentz(0.5, 1).absorption, 0.5)
    close(lorentz(0.5, 1).dispersion, -0.5)
    close(lorentz(1, 1).absorption, 0.2)
    close(lorentz(1, 1).dispersion, -0.4)
    close(lorentz(1.5, 1).absorption, 0.1)
  })

  it('part 02: d = e a0 in 1 kV/m gives 12.8 MHz, 132.7 mW/cm², a 39 ns π pulse; 128 MHz and 13.3 W/cm² at 10 kV/m', () => {
    expect(EA0).toBeCloseTo(8.48e-30, 32)
    expect(rabiFromField(EA0, 1e3)).toBeCloseTo(8.04e7, -6)
    expect(fmt(rabiFromField(EA0, 1e3) / TAU / 1e6, 1)).toBe('12.8')
    expect(fmt(intensityOfField(1e3) / 10, 1)).toBe('132.7')
    expect(fmt(intensityOfField(1e3), 0)).toBe('1327')
    expect(Math.round((Math.PI / rabiFromField(EA0, 1e3)) * 1e9)).toBe(39)
    expect(Math.round(rabiFromField(EA0, 1e4) / TAU / 1e6)).toBe(128)
    expect(fmt(intensityOfField(1e4) / 1e4, 1)).toBe('13.3')
  })

  it('part 03: peaks ½ at Δ = Ω and ⅕ at 2Ω; a 50 ns π pulse at 10 MHz, 35.4 ns detuned; 0.1 at Δ = 3Ω', () => {
    close(rabiMax(1, 1), 0.5)
    close(rabiMax(1, 2), 0.2)
    close(rabiMax(1, 3), 0.1)
    close(generalisedRabi(1, 2), Math.sqrt(5))
    const omega = TAU * 10e6
    expect((Math.PI / omega) * 1e9).toBeCloseTo(50, 9)
    const wp = generalisedRabi(omega, omega)
    expect((Math.PI / wp) * 1e9).toBeCloseTo(35.36, 2)
    close(rabiP1(Math.PI / wp, omega, omega), 0.5)
  })

  it('part 04: wobble 0.025 and 0.074; resonance 1.0025 and 1.0216 against 1.0225; shift 2.5 × 10⁻⁸ of Ω at 10⁻⁷', () => {
    for (const [r, gapWant, resWant] of [[0.1, '0.025', '1.0025'], [0.3, '0.074', '1.0216']]) {
      const pts = exactTwoLevel({ w0: 1, w: 1, Omega: r, tEnd: Math.PI / r, steps: 120 })
      let gap = 0
      for (const p of pts) gap = Math.max(gap, Math.abs(p.pe - rabiP1(p.t, r, 0)))
      expect(fmt(gap)).toBe(gapWant)
      expect(fmt(exactResonance({ w0: 1, Omega: r, span: r * r * 0.6 + 0.002, points: 13, steps: 1200 }).w, 4)).toBe(resWant)
    }
    close(blochSiegert(0.1, 1), 0.0025)
    expect(fmt(1 + blochSiegert(0.3, 1), 4)).toBe('1.0225')
    close(blochSiegert(1e-7, 1) / 1e-7, 2.5e-8, 15)
  })

  it('part 05: a quarter at s = 1, 0.476 at s = 20, s = 4 for 40%; rubidium 1.67 mW/cm², s = 5.99, 0.428, 1.63 × 10⁷, ceiling 1.91 × 10⁷', () => {
    close(steadyPop(1, 0, 1), 0.25)
    expect(fmt(steadyPop(20, 0, 1))).toBe('0.476')
    close(steadyPop(4, 0, 1), 0.4)
    expect(RB_GAMMA / 1e7).toBeCloseTo(3.81, 2)
    const Isat = satIntensity(RB_GAMMA, 780.241e-9) / 10
    expect(fmt(Isat, 2)).toBe('1.67')
    const s = 10 / Isat
    expect(fmt(s, 2)).toBe('5.99')
    expect(fmt(steadyPop(s, 0, 1))).toBe('0.428')
    expect(fmt(RB_GAMMA * steadyPop(s, 0, 1) / 1e7, 2)).toBe('1.63')
    expect(fmt(RB_GAMMA / 2 / 1e7, 2)).toBe('1.91')
  })

  it('part 06: widths 1.05, 2, 3.32 Γ with peaks 0.045, 0.375, 0.455; 0.1875 at Δ = Γ; 16.0 MHz; three times at s = 8', () => {
    expect(fmt(powerWidth(0.1, 1), 2)).toBe('1.05')
    expect(fmt(steadyPop(0.1, 0, 1))).toBe('0.045')
    close(powerWidth(3, 1), 2)
    close(steadyPop(3, 0, 1), 0.375)
    expect(fmt(powerWidth(10, 1), 2)).toBe('3.32')
    expect(fmt(steadyPop(10, 0, 1))).toBe('0.455')
    close(steadyPop(3, 1, 1), 0.1875)
    const s = 10 / (satIntensity(RB_GAMMA, 780.241e-9) / 10)
    expect(fmt(powerWidth(s, 6.065), 1)).toBe('16.0')
    close(powerWidth(8, 1), 3)
  })

  it('part 07: 2g, 2√2 g, 2√3 g, 4g; 2.83 g and 0.854 at δ = 2g; period 1.57/g with three photons; 3 times at n = 8', () => {
    close(dressedEnergies(0, 1).splitting, 2)
    close(dressedEnergies(1, 1).splitting, 2 * Math.SQRT2)
    close(dressedEnergies(2, 1).splitting, 2 * Math.sqrt(3))
    close(dressedEnergies(3, 1).splitting, 4)
    expect(fmt(dressedEnergies(0, 1, 2).splitting, 2)).toBe('2.83')
    expect(fmt(dressedWeight(0, 1, 2))).toBe('0.854')
    expect(fmt(Math.PI / 2, 2)).toBe('1.57')
    close(Math.sqrt(9), 3)
  })

  it('part 08: collapse 1.41/g and 1.46/g, revival 25.1/g with its peak at 25.98/g, and 1.4/g and 37.7/g at n̄ = 36', () => {
    expect(fmt(Math.SQRT2, 2)).toBe('1.41')
    expect(fmt(collapseTime(1, 16), 2)).toBe('1.46')
    expect(fmt(revivalTime(1, 16), 1)).toBe('25.1')
    expect(fmt(revivalPeak(1, 16).t, 2)).toBe('25.98')
    expect(fmt(TAU * Math.sqrt(17), 2)).toBe('25.91')
    expect(fmt(collapseTime(1, 36), 1)).toBe('1.4')
    expect(fmt(revivalTime(1, 36), 1)).toBe('37.7')
  })
})
