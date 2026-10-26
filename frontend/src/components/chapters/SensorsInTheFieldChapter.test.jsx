/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Sensors in the Field.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * self checks quote, on lib/quantum/fieldSensors.js (and, for the CW figure,
 * the diamond chapter's nvMath.js). The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered
 * across the chapter, the registry and the page list agree, and the JSON
 * keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SensorsInTheFieldChapter from './SensorsInTheFieldChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import FieldAllan from './figures/FieldAllan.jsx'
import { sensitivityTesla } from './figures/nvMath.js'
import {
  GAMMA_RAD, NV_SINGLE_CONTRAST, ramseySensitivity, echoSensitivity, t2StarS, t2EchoS, bestTau, ensembleSensitivity,
  CS_HZ, SR_HZ, fractional, driftPerDay, clockStability, CS_FOUNTAIN, SR_LATTICE, allanDeviation,
  kEff, phasePerAccel, interferometerPhase, deltaGPerShot, deltaGAfter, heightForDeltaG, GRAVIMETER,
  MICROGAL, FREE_AIR_GRADIENT, frequencyRecord, allanCurve, logSlope,
} from '../../lib/quantum/fieldSensors.js'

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

const LESSON = 'sensors_in_the_field'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

describe('SensorsInTheFieldChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SensorsInTheFieldChapter page={i} />)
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
      const { container, unmount } = render(<SensorsInTheFieldChapter page={i} />)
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
    const first = render(<SensorsInTheFieldChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<SensorsInTheFieldChapter page={pages.length - 1} />)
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
    expect(json.level).toBe('hardware')
    expect(json.chapter).toMatch(/SensorsInTheFieldChapter\.jsx/)
    expect(json.simulation.type).toBe('field_sensor_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the Allan figure fits slopes near −½, 0 and +½ for the three noises', () => {
    const { container, getByText, unmount } = render(<FieldAllan />)
    const slope = () => Number(getByText('Fitted slope:').querySelector('b').textContent.replace('−', '-'))
    expect(Math.abs(slope() + 0.5)).toBeLessThan(0.1)
    fireEvent.click(getByText('White'))
    fireEvent.click(getByText('Flicker'))
    expect(Math.abs(slope())).toBeLessThan(0.2)
    fireEvent.click(getByText('Flicker'))
    fireEvent.click(getByText('Random walk'))
    expect(Math.abs(slope() - 0.5)).toBeLessThan(0.15)
    expect(container.textContent).not.toContain('—')
    unmount()
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 189 nT without decay, 312 nT Ramsey, 376 nT CW, 31.2 nT purified, 89.5 nT echo', () => {
    expect(GAMMA_RAD / 1e11).toBeCloseTo(1.7605, 4)
    expect(GAMMA_RAD * NV_SINGLE_CONTRAST * 1e-3 / 1e6).toBeCloseTo(5.28, 2)
    expect(1e9 / (GAMMA_RAD * NV_SINGLE_CONTRAST * 1e-3)).toBeCloseTo(189, 0)
    expect(Math.exp(0.5)).toBeCloseTo(1.65, 2)
    expect(bestTau(t2StarS(1.1))).toBeCloseTo(1e-6, 12)
    expect(ramseySensitivity(0.03, 1e-6, t2StarS(1.1)) * 1e9).toBeCloseTo(312, 0)
    expect(sensitivityTesla(1, 0.3, 1e5) * 1e9).toBeCloseTo(376, 0)
    expect(ramseySensitivity(0.03, 1e-4, t2StarS(0.011)) * 1e9).toBeCloseTo(31.2, 1)
    expect(t2EchoS(2e-6) * 1e6).toBeCloseTo(60, 6)
    expect(echoSensitivity(0.03, 30e-6, 60e-6) * 1e9).toBeCloseTo(89.5, 1)
  })

  it('part 02: 10⁶ NVs give 312 pT; 1 pT needs a gain 3.12 × 10⁵ and 9.7 × 10¹⁰ NVs', () => {
    const one = ramseySensitivity(0.03, 1e-6, 2e-6)
    expect(ensembleSensitivity(one, 1e6) * 1e12).toBeCloseTo(312, 0)
    expect(one / 1e-12 / 1e5).toBeCloseTo(3.12, 2)
    expect((one / 1e-12) ** 2 / 1e10).toBeCloseTo(9.74, 1)
  })

  it('part 03: 2.89 × 10¹³, 3.46 × 10⁻¹⁴, 4.24 × 10⁻¹⁴; strontium 4.26 × 10¹⁶ and 2.35 × 10⁻¹⁷; ratio 46,700', () => {
    expect(2 * Math.PI * CS_HZ * 0.5 * 1e3 / 1e13).toBeCloseTo(2.89, 2)
    expect(clockStability({ ...CS_FOUNTAIN, tau: CS_FOUNTAIN.Tc }) * 1e14).toBeCloseTo(3.46, 2)
    expect(Math.sqrt(1.5)).toBeCloseTo(1.22, 2)
    expect(clockStability(CS_FOUNTAIN) * 1e14).toBeCloseTo(4.24, 2)
    expect(2 * Math.PI * SR_HZ * 0.5 * Math.sqrt(1000) / 1e16).toBeCloseTo(4.26, 2)
    expect(clockStability(SR_LATTICE) * 1e17).toBeCloseTo(2.35, 2)
    expect(SR_HZ / 1e14).toBeCloseTo(4.29, 2)
    expect(Math.round(SR_HZ / CS_HZ / 100) * 100).toBe(46700)
  })

  it('part 03 self check: 1 mHz is 1.09 × 10⁻¹³, and 10⁻¹³ is 8.64 ns a day', () => {
    expect(fractional(1e-3) * 1e13).toBeCloseTo(1.09, 2)
    expect(driftPerDay(1e-13) * 1e9).toBeCloseTo(8.64, 6)
  })

  it('part 04: 0, 0, 1, 1 gives 0.707; strontium reaches 10⁻¹⁸ after about 550 s', () => {
    expect(allanDeviation([0, 0, 1, 1], 2)).toBeCloseTo(0.707, 3)
    const tau = (clockStability(SR_LATTICE) / 1e-18) ** 2
    expect(tau).toBeGreaterThan(540)
    expect(tau).toBeLessThan(560)
    const white = allanCurve(frequencyRecord({ white: 1, seed: 1 }))
    expect(logSlope(white)).toBeCloseTo(-0.5, 1)
  })

  it('part 05: k_eff 1.611 × 10⁷, 1.611 × 10⁵ rad per m/s², 1.58 × 10⁶ rad, 1.61 mrad per µGal; T/2 gives 3.95 × 10⁵', () => {
    expect(kEff() / 1e7).toBeCloseTo(1.611, 3)
    expect(phasePerAccel(0.1) / 1e5).toBeCloseTo(1.611, 3)
    expect(interferometerPhase(9.81, 0.1) / 1e6).toBeCloseTo(1.58, 2)
    expect(phasePerAccel(0.1) * MICROGAL * 1e3).toBeCloseTo(1.61, 2)
    expect(interferometerPhase(9.81, 0.05) / 1e5).toBeCloseTo(3.95, 2)
  })

  it('part 06: 8.06 × 10⁷, 1.24 µGal a shot, 0.021 µGal an hour, 4.0 mm, 3 µGal per cm', () => {
    expect(0.5 * 1000 * phasePerAccel(0.1) / 1e7).toBeCloseTo(8.06, 2)
    expect(deltaGPerShot(GRAVIMETER) / MICROGAL).toBeCloseTo(1.24, 2)
    expect(deltaGAfter({ ...GRAVIMETER, seconds: 3600 }) / MICROGAL).toBeCloseTo(0.021, 3)
    expect(heightForDeltaG(deltaGPerShot(GRAVIMETER)) * 1e3).toBeCloseTo(4.0, 1)
    expect(FREE_AIR_GRADIENT * 0.01 / MICROGAL).toBeCloseTo(3.09, 2)
    expect(deltaGPerShot({ ...GRAVIMETER, T: 0.2 }) / deltaGPerShot(GRAVIMETER)).toBeCloseTo(0.25, 12)
  })

  it('exit: the gravitational redshift is about 10⁻¹⁶ per metre', () => {
    expect(9.81 / 299792458 ** 2 * 1e16).toBeCloseTo(1.09, 2)
  })
})
