/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Master Equation.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/optics/masterEquation.js the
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
import MasterEquationChapter from './MasterEquationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  TAU, SINC_V, transitionProbability, firstZero, combRate, firstOrderLeft, hydrogenLymanAlpha, rateAtFrequency,
  purcellFactor, purcellLifetime, beta, memoryTime, revivalTime, exactDecay, lindbladDecay, DEFAULT_BATH, bathFromMHz,
  coherentAmplitude, meanNumber, fockDecay, poisson, moments, thermalRates, meanPhotons,
} from '../../lib/optics/masterEquation.js'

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

const LESSON = 'master_equation'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const to = (v, d) => Number(v.toFixed(d))
const B = DEFAULT_BATH
const GAMMA = combRate(B.g, B.spacing)

describe('MasterEquationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MasterEquationChapter page={i} />)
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
      const { container, unmount } = render(<MasterEquationChapter page={i} />)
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
    const first = render(<MasterEquationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<MasterEquationChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/photonic_computing"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/MasterEquationChapter\.jsx/)
    expect(json.simulation.type).toBe('master_equation_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    expect(to(GAMMA, 4)).toBe(0.079)
    expect(to(1 / GAMMA, 1)).toBe(12.7)
    close(rateAtFrequency(1, 1).A / rateAtFrequency(2, 1).A, 1 / 8)
    expect(to(purcellFactor(1000, 1), 0)).toBe(76)
    expect(exactDecay([50], B)[0]).toBeGreaterThan(lindbladDecay(50, B) + 0.5)
    const m = moments(fockDecay(4, 1, Math.log(2)))
    close(m.mean, 2)
    close(m.variance, 1)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0.040 on resonance, 0.0162 at 5 MHz, zero at 10 MHz; 0.160 and 5 MHz at 200 ns', () => {
    expect(SINC_V).toBe(0.002)
    expect(to(transitionProbability(SINC_V, 0, 100), 3)).toBe(0.04)
    expect(to(TAU * 0.005, 4)).toBe(0.0314)
    expect(to(transitionProbability(SINC_V, TAU * 0.005, 100), 4)).toBe(0.0162)
    expect(to(transitionProbability(SINC_V, TAU * 0.005, 100) / 0.04, 2)).toBe(0.41)
    close(4 / Math.PI ** 2, transitionProbability(SINC_V, TAU * 0.005, 100) / 0.04)
    close((firstZero(100) / TAU) * 1000, 10)
    expect(to(transitionProbability(SINC_V, 0, 200), 3)).toBe(0.16)
    close((firstZero(200) / TAU) * 1000, 5)
    // The figure's area readout, 2.51 × 10⁻³ at 100 ns.
    expect(to(TAU * SINC_V ** 2 * 100 * 1000, 2)).toBe(2.51)
  })

  it('part 02: ρ 3.18 ns, Γ 0.0790, 12.7 ns; at 5 ns 0.387, 0.395, 0.322; 5 MHz gives 0.0197 and 50.7 ns', () => {
    expect(to(TAU * 0.01, 4)).toBe(0.0628)
    expect(to(TAU * 0.05, 3)).toBe(0.314)
    expect(to(1 / B.spacing, 2)).toBe(3.18)
    expect(GAMMA.toFixed(4)).toBe('0.0790')
    expect(to(firstOrderLeft(5, B), 3)).toBe(0.387)
    expect(to(GAMMA * 5, 3)).toBe(0.395)
    expect(to(1 - exactDecay([5], B)[0], 3)).toBe(0.322)
    const slow = bathFromMHz({ N: 41, gMHz: 5, spacingMHz: 50 })
    const g5 = combRate(slow.g, slow.spacing)
    expect(to(g5, 4)).toBe(0.0197)
    expect(to(1 / g5, 1)).toBe(50.7)
    expect(to(g5 / GAMMA, 2)).toBe(0.25)
  })

  it('part 03: hydrogen 2p, 10.20 eV, 1.55e16 rad/s, 6.32e-30 C m, 6.27e8 per s, 1.60 ns; 5 GHz about 6 years, 10¹⁷ slower', () => {
    const h = hydrogenLymanAlpha()
    expect(to(h.energyEV, 2)).toBe(10.2)
    expect(to(h.omega / 1e16, 2)).toBe(1.55)
    expect(to(h.wavelength * 1e9, 1)).toBe(121.5)
    expect(to(h.zOverA0, 3)).toBe(0.745)
    expect(to(h.dipole / 1e-30, 2)).toBe(6.32)
    expect(to(h.A / 1e8, 2)).toBe(6.27)
    expect(to(h.lifetime * 1e9, 2)).toBe(1.6)
    const slow = rateAtFrequency(5e9, h.dipole)
    expect(Math.round(slow.lifetime / 3.156e7)).toBe(6)
    expect(Math.round(Math.log10(h.A / slow.A))).toBe(17)
    close(rateAtFrequency(1e9, h.dipole).A / rateAtFrequency(2e9, h.dipole).A, 1 / 8)
  })

  it('part 04: F = 76.0, 13.0 ps, 98.7%; Q/V decides', () => {
    const F = purcellFactor(1000, 1)
    expect(F.toFixed(1)).toBe('76.0')
    expect((purcellLifetime(1, F) * 1000).toFixed(1)).toBe('13.0')
    expect((100 * beta(F)).toFixed(1)).toBe('98.7')
    close(purcellFactor(10000, 10), F)
    expect((purcellFactor(10000, 1) / F).toFixed(0)).toBe('10')
  })

  it('part 05: memory 0.49 ns, 26 times shorter than 1/Γ, revival 20 ns; 3 modes give 6.7 ns', () => {
    expect(memoryTime(B).toFixed(2)).toBe('0.49')
    expect(Math.round((1 / GAMMA) / memoryTime(B))).toBe(26)
    close(revivalTime(B.spacing), 20)
    expect(memoryTime({ ...B, N: 3 }).toFixed(1)).toBe('6.7')
  })

  it('part 06: 0.456 against 0.454 at 10 ns, 0.203 and 0.206 at 20 ns, near 0 at 26 ns, 0.831 against 0.019 at 50 ns', () => {
    expect(to(exactDecay([10], B)[0], 3)).toBe(0.456)
    expect(to(lindbladDecay(10, B), 3)).toBe(0.454)
    expect(to(exactDecay([20], B)[0], 3)).toBe(0.203)
    expect(to(lindbladDecay(20, B), 3)).toBe(0.206)
    expect(exactDecay([26], B)[0]).toBeLessThan(0.001)
    expect(to(exactDecay([50], B)[0], 3)).toBe(0.831)
    expect(to(lindbladDecay(50, B), 3)).toBe(0.019)
    expect(to(GAMMA * 10, 3)).toBe(0.79)
    expect(to(GAMMA * 50, 2)).toBe(3.95)
    // The exact curve peaks at 50 ns after the second revival.
    const near = exactDecay([48, 49, 50, 51, 52], B)
    expect(Math.max(...near)).toBe(near[2])
    // One mode: cos²(gt), zero at 25 ns.
    const one = { N: 1, g: B.g, spacing: B.spacing }
    expect(exactDecay([25], one)[0]).toBeLessThan(1e-12)
    close(B.g * 25, Math.PI / 2)
    // Raising N at 5 ns: 0.764, then 0.678, closing on 0.674.
    expect(to(exactDecay([5], { ...B, N: 3 })[0], 3)).toBe(0.764)
    expect(to(exactDecay([5], B)[0], 3)).toBe(0.678)
    expect(to(lindbladDecay(5, B), 3)).toBe(0.674)
  })

  it('part 07: binomial thinning, Poisson stays Poisson, n̄ 0.0083 and a ratio of 121, about 1,250 at 300 K', () => {
    const f = fockDecay(4, 1, Math.log(2))
    f.forEach((p, m) => close(p, [1, 4, 6, 4, 1][m] / 16))
    close(coherentAmplitude(2, 1, Math.log(2)), 1.414, 3)
    const c = moments(poisson(coherentAmplitude(2, 1, Math.log(2)) ** 2, 60))
    close(c.mean, 2)
    close(c.variance, 2)
    // The figure at κt = 0.69.
    const fig = fockDecay(4, 1, 0.69)
    expect(fig.map((p) => p.toFixed(2))).toEqual(['0.06', '0.25', '0.37', '0.25', '0.06'])
    expect(moments(fig).mean.toFixed(1)).toBe('2.0')
    expect(moments(fig).variance.toFixed(1)).toBe('1.0')
    expect(moments(poisson(coherentAmplitude(2, 1, 0.69) ** 2, 60)).variance.toFixed(1)).toBe('2.0')
    const r = thermalRates(1, 5e9, 0.05)
    expect(r.nbar.toFixed(4)).toBe('0.0083')
    expect(Math.round(r.ratio)).toBe(121)
    expect(Math.round(meanPhotons(5e9, 300) / 10) * 10).toBe(1250)
    close(meanNumber(0, 1, Math.log(2), 0.5), 0.25)
  })

  it('part 08: 25 MHz spacing doubles Γ to 0.158 per ns, 6.3 ns, and the revival to 40 ns', () => {
    const m = bathFromMHz({ N: 41, gMHz: 10, spacingMHz: 25 })
    const g = combRate(m.g, m.spacing)
    expect(g.toFixed(3)).toBe('0.158')
    expect((1 / g).toFixed(1)).toBe('6.3')
    close(revivalTime(m.spacing), 40)
  })
})
