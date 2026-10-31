/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Wave Equation.
 *
 * Two groups. The first pins every number the worked examples, self checks
 * and captions quote, on the same lib/toolkit/waveEquation.js the figures and
 * the lab draw from. The second is the ordinary chapter invariants: every
 * page renders with no em dash, figures are numbered across the whole
 * chapter, the registry and the page list agree, and the JSON keeps what the
 * practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import WaveEquationChapter from './WaveEquationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  STRING, stringSpeed, modeFrequency, modeWavelength, modeNodes, modeOmega, modeShape, splitCentres, bump, dalembert,
  pluckCoefficients, modeSum, pluckEnergyShare, bFromE, intensity, fieldFromIntensity, malus, deg, cpwEffective,
  SILICON_EPS, halfWaveFrequency, halfWaveLength, freeSpectralRange, cavityModeNumber, boxEnergy, M_ELECTRON, EV,
} from '../../lib/toolkit/waveEquation.js'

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

const LESSON = 'wave_equation'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const { T, mu, L } = STRING
const c = stringSpeed(T, mu)

describe('WaveEquationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<WaveEquationChapter page={i} />)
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
      const { container, unmount } = render(<WaveEquationChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel, pointing on, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<WaveEquationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<WaveEquationChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/statistics_and_noise"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Kreyszig')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs, with a numeric drill on every question', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('beginner')
    expect(json.chapter).toMatch(/WaveEquationChapter\.jsx/)
    expect(json.simulation.type).toBe('wave_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      expect(typeof q.drill.answer).toBe('number')
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const d = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz.map((q) => q.drill)
    const ok = (i, v) => expect(Math.abs(d[i].answer - v)).toBeLessThanOrEqual(d[i].tolerance)
    ok(0, c)
    ok(1, modeFrequency(1, c, L))
    ok(2, modeFrequency(1, stringSpeed(4 * T, mu), L))
    ok(3, splitCentres(0.3, c, 0.0005)[1])
    ok(4, pluckCoefficients(1, L / 2, L)[0])
    ok(5, bFromE(100) * 1e6)
    ok(6, halfWaveFrequency(1, 0.01, cpwEffective(SILICON_EPS)) / 1e9)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: Fig. 1 at 0.5 ms and 0.15 m reads 0.50 cm, 2.62 cm/m, −7.85 m/s', () => {
    const w1 = modeOmega(1, c, L)
    const t = 0.0005
    const x = 0.15
    expect(modeShape(1, x, L) * Math.cos(w1 * t)).toBeCloseTo(0.5, 9)
    expect((Math.PI / L) * Math.cos((Math.PI * x) / L) * Math.cos(w1 * t)).toBeCloseTo(2.62, 2)
    expect((-w1 * modeShape(1, x, L) * Math.sin(w1 * t)) / 100).toBeCloseTo(-7.85, 2)
  })

  it('part 02: 300 m/s, 600 m/s at four times the tension, 150 m/s at four times the mass', () => {
    expect(c).toBeCloseTo(300, 9)
    expect(stringSpeed(360, mu)).toBeCloseTo(600, 9)
    expect(stringSpeed(90, 0.004)).toBeCloseTo(150, 9)
  })

  it("part 03: halves at 0.15 m and 0.45 m, 0.5 cm high; ends reached at 1 ms; 0.4 m is 750 Hz", () => {
    const [lo, hi] = splitCentres(0.3, c, 0.0005)
    expect(lo).toBeCloseTo(0.15, 12)
    expect(hi).toBeCloseTo(0.45, 12)
    const f = bump(0.3, 0.06, 1)
    expect(dalembert(f, 0.45, 0.0005, c, L)).toBeCloseTo(0.5, 12)
    expect(dalembert(f, 0.3, 0.0005, c, L)).toBeCloseTo(0, 12)
    expect(dalembert(f, 0.3, 0.002, c, L)).toBeCloseTo(-1, 12)
    expect(0.3 / c).toBeCloseTo(0.001, 12)
    expect(c / 0.4).toBeCloseTo(750, 9)
  })

  it('part 04: 250, 500, 750 Hz, λ = 1.2 m / n, nodes of mode 3 at 0.2 and 0.4 m, 353.6 Hz, 500 Hz at half length', () => {
    expect([1, 2, 3].map((n) => modeFrequency(n, c, L))).toEqual([250, 500, 750].map((v) => expect.closeTo(v, 9)))
    expect(modeWavelength(1, L)).toBeCloseTo(1.2, 12)
    expect(modeNodes(3, L).map((x) => x.toFixed(2))).toEqual(['0.20', '0.40'])
    expect(modeFrequency(1, stringSpeed(2 * T, mu), L)).toBeCloseTo(353.6, 1)
    expect(modeFrequency(1, c, 0.3)).toBeCloseTo(500, 9)
  })

  it('part 05: b1 0.811h, b2 0, b3 −0.090h, 81.1%, sums 0.811 to 0.986, 21.5% at a tenth, inverted at half a period', () => {
    const b = pluckCoefficients(3, L / 2, L)
    expect(b[0]).toBeCloseTo(0.811, 3)
    expect(b[1]).toBe(0)
    expect(b[2]).toBeCloseTo(-0.090, 3)
    expect(pluckEnergyShare(1, L / 2, L)).toBeCloseTo(0.811, 3)
    expect(8 / Math.PI ** 2).toBeCloseTo(0.811, 3)
    const mid = (N, t = 0) => modeSum(pluckCoefficients(N, L / 2, L), L / 2, t, c, L)
    expect([1, 3, 10, 30].map((N) => mid(N).toFixed(3))).toEqual(['0.811', '0.901', '0.960', '0.986'])
    expect(pluckEnergyShare(1, L / 10, L)).toBeCloseTo(0.215, 3)
    expect(mid(30, 1 / (2 * modeFrequency(1, c, L)))).toBeCloseTo(-mid(30), 12)
  })

  it('part 06: 0.334 µT, 13.3 W/m², 868 V/m for sunlight, a quarter through 60°', () => {
    expect(bFromE(100) * 1e6).toBeCloseTo(0.334, 3)
    expect(intensity(100)).toBeCloseTo(13.3, 1)
    expect(fieldFromIntensity(1000)).toBeCloseTo(868, 0)
    expect(malus(deg(60))).toBeCloseTo(0.25, 12)
  })

  it('part 07: 6.35, √ 2.520, 5.95 and 11.90 GHz, 14.99 in vacuum, 8.50 mm for 7 GHz, cavities, the box', () => {
    const e = cpwEffective(SILICON_EPS)
    expect(e).toBeCloseTo(6.35, 12)
    expect(Math.sqrt(e)).toBeCloseTo(2.520, 3)
    expect(halfWaveFrequency(1, 0.01, e) / 1e9).toBeCloseTo(5.95, 2)
    expect(halfWaveFrequency(2, 0.01, e) / 1e9).toBeCloseTo(11.90, 2)
    expect(halfWaveFrequency(1, 0.01, 1) / 1e9).toBeCloseTo(14.99, 2)
    expect(halfWaveLength(7e9, e) * 1e3).toBeCloseTo(8.50, 2)
    expect(freeSpectralRange(0.01) / 1e9).toBeCloseTo(14.99, 2)
    expect(freeSpectralRange(0.02) / 1e9).toBeCloseTo(7.49, 2)
    expect(Math.round(cavityModeNumber(0.01, 1550e-9))).toBe(12903)
    expect(boxEnergy(1, M_ELECTRON, 1e-9) / EV).toBeCloseTo(0.376, 3)
    expect(boxEnergy(2, M_ELECTRON, 1e-9) / EV).toBeCloseTo(1.50, 2)
  })

  it('part 08: c = 2L f1 = 300 m/s', () => {
    expect(2 * L * 250).toBeCloseTo(300, 12)
  })
})
