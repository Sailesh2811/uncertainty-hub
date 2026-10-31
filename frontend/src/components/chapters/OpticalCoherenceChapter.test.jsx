/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Optical Coherence.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/optics/coherence.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OpticalCoherenceChapter from './OpticalCoherenceChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { histogramFor, OC_HIST } from './figures/ocShared.js'
import {
  g1Mag, linewidth, coherenceTime, dNuFromDLambda, g2Thermal, g2Emitter, g2EmitterWeak, excitedSteady,
  gkZero, g2TwoLevelIntensity, g2WithBackground, discZero, masToRad, homCoincidence, homDipWidth, g2TheoryBin, C_LIGHT,
} from '../../lib/optics/coherence.js'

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

const LESSON = 'optical_coherence'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('OpticalCoherenceChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OpticalCoherenceChapter page={i} />)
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
      const { container, unmount } = render(<OpticalCoherenceChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6])
  }, 30000)

  it('puts the cover on the first page and the exit panel, pointing on to light and matter, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OpticalCoherenceChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OpticalCoherenceChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/light_matter_interaction"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Gerry and P. L. Knight')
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
    expect(json.chapter).toMatch(/OpticalCoherenceChapter\.jsx/)
    expect(json.simulation.type).toBe('coherence_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(g1Mag('lorentzian', 1, 1).toFixed(2))
    expect(q[1].answer).toBe(`${Math.round(coherenceTime('lorentzian', 1e6) * 1e9)} ns`)
    expect(q[2].answer).toMatch(/g2/)
    expect(q[3].answer).toBe((1 + 0.37 ** 2).toFixed(2))
    close(g2Emitter(0, 1), 0)
    expect(q[4].answer).toMatch(/ground state/)
    expect(q[5].answer).toMatch(/^g2\(0\) = 0\.2/)
    expect(q[6].answer).toBe(homCoincidence(0, 1, 0.9).toFixed(2))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0.37 and 0.21 at τc; half visibility at 0.693 and 0.664 ps; 0.208 mm', () => {
    expect(g1Mag('lorentzian', 1, 1)).toBeCloseTo(0.368, 3)
    expect(g1Mag('gaussian', 1, 1)).toBeCloseTo(0.208, 3)
    expect(Math.LN2).toBeCloseTo(0.693, 3)
    close(g1Mag('lorentzian', Math.LN2, 1), 0.5)
    const tg = Math.sqrt((2 * Math.LN2) / Math.PI)
    expect(tg).toBeCloseTo(0.664, 3)
    close(g1Mag('gaussian', tg, 1), 0.5)
    expect(C_LIGHT * Math.LN2 * 1e-12 * 1e3).toBeCloseTo(0.208, 3)
    // Self check: 0.37 at 2 ps is τc = 2 ps.
    close(g1Mag('lorentzian', 2, 2), Math.exp(-1))
  })

  it('part 02: Δν τc = 0.318 and 0.664; the LED and the 1 MHz laser', () => {
    expect(linewidth('lorentzian', 1)).toBeCloseTo(0.318, 3)
    expect(linewidth('gaussian', 1)).toBeCloseTo(0.664, 3)
    expect(linewidth('lorentzian', 1e-12) / 1e12).toBeCloseTo(0.318, 3)
    expect(linewidth('lorentzian', 2e-12) / 1e12).toBeCloseTo(0.159, 3)
    const dnu = dNuFromDLambda(850e-9, 40e-9)
    expect(dnu / 1e13).toBeCloseTo(1.66, 2)
    const t = coherenceTime('lorentzian', dnu)
    expect(t * 1e15).toBeCloseTo(19.2, 1)
    expect(t * C_LIGHT * 1e6).toBeCloseTo(5.75, 2)
    expect((850e-9 ** 2 / 40e-9) * 1e6).toBeCloseTo(18.1, 1)
    const tl = coherenceTime('lorentzian', 1e6)
    expect(tl * 1e9).toBeCloseTo(318, 0)
    expect(tl * C_LIGHT).toBeCloseTo(95.4, 1)
    // Self check: Δν = 0.664 THz on a Gaussian line is τc = 1 ps.
    expect(coherenceTime('gaussian', 0.664e12) * 1e12).toBeCloseTo(1, 3)
  })

  it('part 03: a flickering intensity gives 1.25; |2⟩ gives 0.5 and |1⟩ gives 0', () => {
    close(g2TwoLevelIntensity(0.5), 1.25)
    close(gkZero('fock', 2, 2), 0.5)
    close(gkZero('fock', 2, 1), 0)
  })

  it('part 04: 1.135 and 1.043 at τc; 2, 1.368 and 1.000; 3! = 6; 22.1 m for the star', () => {
    expect(g2Thermal('lorentzian', 1, 1)).toBeCloseTo(1.135, 3)
    expect(g2Thermal('gaussian', 1, 1)).toBeCloseTo(1.043, 3)
    close(g2Thermal('lorentzian', 0, 2), 2)
    expect(g2Thermal('lorentzian', 1, 2)).toBeCloseTo(1.368, 3)
    expect(g2Thermal('lorentzian', 10, 2)).toBeCloseTo(1.000, 3)
    expect(gkZero('thermal', 3)).toBe(6)
    expect(discZero(masToRad(5), 440e-9)).toBeCloseTo(22.1, 1)
    expect(discZero(1, 1)).toBeCloseTo(1.22, 2)
  })

  it('part 05: 0.155 at one lifetime, 0.25 at Γτ = 1.386; Ω = 3Γ peaks at 1.45 near 1.05; N emitters', () => {
    expect(g2EmitterWeak(1)).toBeCloseTo(0.155, 3)
    expect(1 - Math.exp(-0.5)).toBeCloseTo(0.3935, 4)
    expect(2 * Math.LN2).toBeCloseTo(1.386, 3)
    close(g2EmitterWeak(2 * Math.LN2), 0.25)
    let best = 0
    let at = 0
    for (let t = 0; t < 4; t += 0.001) {
      const g = g2Emitter(t, 3)
      if (g > best) { best = g; at = t }
    }
    expect(best).toBeCloseTo(1.45, 1)
    expect(at).toBeCloseTo(1.05, 2)
    // Γ/2 at saturation: a 1 ns lifetime gives 5 × 10⁸ photons per second.
    expect(excitedSteady(1e6) * 1e9).toBeCloseTo(5e8, -6)
    // Two independent emitters: 1 − 1/N.
    close(gkZero('fock', 2, 2), 1 - 1 / 2)
    // Background: g2(0) = 0.4 means ρ = √0.6 = 0.77, a quarter background.
    const rho = Math.sqrt(0.6)
    expect(rho).toBeCloseTo(0.77, 2)
    close(g2WithBackground(rho), 0.4)
    expect(1 - rho).toBeCloseTo(0.23, 2)
  })

  it('part 06: the Fig. 5 run, seed 1, and the laser normalisation', () => {
    const th = histogramFor('thermal')
    expect(th.g2[0].toFixed(2)).toBe('1.84')
    expect(g2TheoryBin('thermal', 0, OC_HIST.bin, OC_HIST).toFixed(2)).toBe('1.79')
    const la = histogramFor('laser')
    expect(la.n).toBe(4068)
    expect(la.counts[0]).toBe(394)
    expect(la.rate).toBeCloseTo(0.407, 3)
    expect(la.expected).toBeCloseTo(413.7, 1)
    expect(la.g2[0].toFixed(2)).toBe('0.95')
    expect(1 / Math.sqrt(la.expected)).toBeCloseTo(0.05, 2)
    const em = histogramFor('emitter')
    expect(em.g2[0].toFixed(2)).toBe('0.00')
    expect(la.rate * OC_HIST.tauMax).toBeCloseTo(2.4, 1)
  }, 30000)

  it('part 07: 1.67 ps wide for σ = 0.5 ps, 0.111 at τ = σ, half depth at 0.833 ps, 0.05 at D = 0.9', () => {
    expect(homDipWidth(0.5)).toBeCloseTo(1.67, 2)
    expect(homDipWidth(1)).toBeCloseTo(3.33, 2)
    expect(homCoincidence(0.5, 0.5, 1)).toBeCloseTo(0.111, 3)
    expect(Math.exp(-0.25)).toBeCloseTo(0.779, 3)
    expect(homDipWidth(0.5) / 2).toBeCloseTo(0.833, 3)
    close(homCoincidence(homDipWidth(0.5) / 2, 0.5, 1), 0.25)
    close(homCoincidence(0, 0.5, 0.9), 0.05)
    close(homCoincidence(0, 0.5, 0.8), 0.1)
  })
})
