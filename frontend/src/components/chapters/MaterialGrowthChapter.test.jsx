/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Growing Quantum Materials.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/growth.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MaterialGrowthChapter from './MaterialGrowthChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  meanFreePath, impingementFlux, monolayerTime, TORR, beamPressure, vapourEnthalpy, vapourTemperature, vapourPressure,
  impingementFlux as hk, GA, cellFlux, growthRate, micronsPerHour, gaasMonolayer, gaasMonolayerThickness, impurityRatio,
  electronWavelength, rheedIntensity, LATTICE, mismatch, ingaas, ingaasCritical, criticalThickness, cvdRate,
  cvdSensitivity, doublingRise, pulsesPerCell, secondsPerCell, photonEnergy, scheil, siDensity, spinsInBox, DOT_BOX,
  SI29_NATURAL, dephasingGain, K_EV,
} from '../../lib/materials/growth.js'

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

const LESSON = 'material_growth'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<MaterialGrowthChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('MaterialGrowthChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MaterialGrowthChapter page={i} />)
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
      const { container, unmount } = render(<MaterialGrowthChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, which closes the Quantum Materials course, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<MaterialGrowthChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['band_theory', 'superconductivity', 'two_dimensional_materials', 'topological_matter']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<MaterialGrowthChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('so does the Quantum Materials course')
    expect(text).toContain('Further reading')
    for (const id of ['diamond_and_spin_qubits', 'superconducting_chip', 'qubit_modalities']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/MaterialGrowthChapter\.jsx/)
    expect(json.simulation.type).toBe('growth_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  // SelfCheck answers stay out of the DOM until opened, so a quoted number
  // may live in the rendered text or in the chapter's source.
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'MaterialGrowthChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: 0.283 nm per monolayer, 3,538 in a micrometre, 6.26 × 10¹⁸ per m², 35.4 in 10 nm', () => {
    expect(fix(gaasMonolayerThickness() * 1e9, 3)).toBe('0.283')
    expect(Math.round(1e-6 / gaasMonolayerThickness())).toBe(3538)
    expect(fix(gaasMonolayer() * 1e-18, 2)).toBe('6.26')
    expect(fix(10e-9 / gaasMonolayerThickness(), 1)).toBe('35.4')
    for (const s of ['0.283 nm', '3,538 monolayers', '6.26 × 10¹⁸ per m²', '35.4']) has(s)
  })

  it('part 02: λ and τ at four pressures, 0.034 Pa, 2.61 s at 10⁻⁶ torr', () => {
    expect(fix(meanFreePath(1e5) * 1e9, 1)).toBe('68.1')
    expect(fix(monolayerTime(1e5) * 1e9, 2)).toBe('3.48')
    expect(fix(meanFreePath(1e-4), 1)).toBe('68.1')
    expect(fix(monolayerTime(1e-4), 2)).toBe('3.48')
    expect(fix(monolayerTime(1e-8) / 3600, 2)).toBe('9.66')
    expect(Math.round(monolayerTime(1e-8) / 100) * 100).toBe(34800)
    expect(fix(beamPressure(), 3)).toBe('0.034')
    expect(fix(impingementFlux(1e-4) * 1e-18, 2)).toBe('2.87')
    expect(fix(1e-6 * TORR * 1e4, 2)).toBe('1.33')
    expect(fix(monolayerTime(1e-6 * TORR), 2)).toBe('2.61')
    expect(fix((1 / impingementFlux(1)) * 1e23, 2)).toBe('3.48')
    expect(fix(28.0134 * 1.66053907e-27 * 1e26, 2)).toBe('4.65')
    for (const s of ['68.1 nm', '3.48 ns', '68.1 m', '3.48 s', '9.66 h', '0.034 Pa', '2.87 × 10¹⁸', '34,800 s', '2.61 s', '3.48 × 10⁻²³', '4.65 × 10⁻²⁶ kg']) has(s)
  })

  it('part 03: ΔH 2.73 eV, 0.109 Pa, 9.95 × 10²⁰, 2.49 × 10¹⁸, 0.397 ML/s, 0.404 µm/h, 3.08 and 2.81, impurity 1.16', () => {
    expect(fix(vapourEnthalpy(), 2)).toBe('2.73')
    expect(Math.round(vapourTemperature() / 10) * 10).toBe(31650)
    expect(fix(vapourPressure(1200), 3)).toBe('0.109')
    expect(fix(hk(vapourPressure(1200), 1200, GA.mass) * 1e-20, 2)).toBe('9.95')
    expect(fix(cellFlux(1200) * 1e-18, 2)).toBe('2.49')
    expect(fix(growthRate(1200), 3)).toBe('0.397')
    expect(fix(micronsPerHour(growthRate(1200)), 3)).toBe('0.404')
    expect(fix(growthRate(1200) / growthRate(1150), 2)).toBe('3.08')
    expect(fix(growthRate(1250) / growthRate(1200), 2)).toBe('2.81')
    expect(fix(growthRate(1300) / growthRate(1200), 2)).toBe('7.31')
    expect(fix(impingementFlux(1e-8) * 1e-14, 2)).toBe('2.87')
    expect(fix(impurityRatio(1e-8, 1200) * 1e4, 2)).toBe('1.16')
    expect(fix(impurityRatio(1e-4, 1200), 2)).toBe('1.16')
    for (const s of ['ΔH = 2.73 eV', '31,650 K', '0.109 Pa', '9.95 × 10²⁰', '2.49 × 10¹⁸', '0.397 ML/s', '0.404 µm/h',
      'by 3.08', 'by 2.81', 'by 7.31', '2.87 × 10¹⁴', '1.16 × 10⁻⁴', '1.16 to 1']) has(s)
  })

  it('part 04: 0.00994 nm electrons, periods 2.52, 7.76 and 0.894 s, 0.0183, calibration 89 s', () => {
    expect(fix(electronWavelength(15000) * 1e9, 5)).toBe('0.00994')
    expect(fix(1 / growthRate(1200), 2)).toBe('2.52')
    expect(fix(1 / growthRate(1150), 2)).toBe('7.76')
    expect(fix(1 / growthRate(1250), 3)).toBe('0.894')
    expect(fix(growthRate(1250), 2)).toBe('1.12')
    expect(fix(rheedIntensity(1, 'random'), 4)).toBe('0.0183')
    expect(fix(10 / 25.2, 3)).toBe('0.397')
    expect(Math.round(35.4 / 0.397)).toBe(89)
    for (const s of ['0.00994 nm', '2.52 s', '7.76 s', '0.894 s', '0.0183', '89 s', '1.12 ML/s']) has(s)
  })

  it('part 05: mismatches 0.138%, 7.16%, 1.43%; hc 178, 78.6, 34.1, 20.6, 4.19 nm, 14.8 ML, 532 nm', () => {
    expect(fix(mismatch(LATTICE.AlAs, LATTICE.GaAs) * 100, 3)).toBe('0.138')
    expect(fix(mismatch(LATTICE.InAs, LATTICE.GaAs) * 100, 2)).toBe('7.16')
    expect(fix(ingaas(0.2) * 1e9, 5)).toBe('0.57343')
    expect(fix(mismatch(ingaas(0.2), LATTICE.GaAs) * 100, 2)).toBe('1.43')
    expect(fix(LATTICE.GaAs / Math.SQRT2 * 1e9, 3)).toBe('0.400')
    expect(Math.round(ingaasCritical(0.05))).toBe(178)
    expect(fix(ingaasCritical(0.1), 1)).toBe('78.6')
    expect(fix(ingaasCritical(0.2), 1)).toBe('34.1')
    expect(fix(ingaasCritical(0.3), 1)).toBe('20.6')
    const inas = criticalThickness(mismatch(LATTICE.InAs, LATTICE.GaAs))
    expect(fix(inas * 1e9, 2)).toBe('4.19')
    expect(fix(inas / gaasMonolayerThickness(), 1)).toBe('14.8')
    expect(Math.round(criticalThickness(mismatch(LATTICE.AlAs, LATTICE.GaAs)) * 1e9)).toBe(532)
    for (const s of ['0.138%', '7.16%', '0.5734 nm', '0.57343 nm', '1.43%', '178 nm', '78.6 nm', '34.1 nm', '20.6 nm',
      '4.19 nm', '14.8 monolayers', '532 nm', '0.400 nm']) has(s)
  })

  it('part 06: 1.27, 50.0 and 94.8 nm/min; 2.69% and 0.0630% per kelvin; 14.3% and 0.3%; 25.5 K; Ea 1.11 eV', () => {
    expect(fix(cvdRate(800), 2)).toBe('1.27')
    expect(fix(cvdRate(1000), 1)).toBe('50.0')
    expect(fix(cvdRate(1200), 1)).toBe('94.8')
    expect(fix(cvdSensitivity(800) * 100, 2)).toBe('2.69')
    expect(fix(cvdSensitivity(1200) * 100, 4)).toBe('0.0630')
    expect(fix((cvdRate(805) / cvdRate(800) - 1) * 100, 1)).toBe('14.3')
    expect(fix((cvdRate(1205) / cvdRate(1200) - 1) * 100, 1)).toBe('0.3')
    expect(fix(doublingRise(800), 1)).toBe('25.5')
    expect(Math.round(1 / 0.0774e-3 / 10) * 10).toBe(12920)
    expect(fix((1 / 0.0774e-3) * K_EV, 2)).toBe('1.11')
    for (const s of ['1.27 nm/min', '50.0', '94.8', '2.69%', '0.0630%', '14.3%', '0.3%', '25.5 K', '12,920 K', '1.11 eV']) has(s)
  })

  it('part 07: 19.5 pulses, 3.9 s, 5.00 eV', () => {
    expect(fix(pulsesPerCell(), 1)).toBe('19.5')
    expect(fix(secondsPerCell(), 1)).toBe('3.9')
    expect(fix(photonEnergy(248), 2)).toBe('5.00')
    for (const s of ['19.5 pulses', '3.9 s per unit cell', '5.00 eV']) has(s)
  })

  it('part 08: Scheil values at 0.5 and 0.9, ratios 1.58, 4.47 and 9.8', () => {
    expect([fix(scheil(0.5, 0.8), 3), fix(scheil(0.5, 0.35), 3), fix(scheil(0.5, 0.008), 4)]).toEqual(['0.919', '0.549', '0.0159'])
    expect([fix(scheil(0.9, 0.8), 2), fix(scheil(0.9, 0.35), 2), fix(scheil(0.9, 0.008), 4)]).toEqual(['1.27', '1.56', '0.0785'])
    expect([fix(scheil(0.9, 0.8) / 0.8, 2), fix(scheil(0.9, 0.35) / 0.35, 2), fix(scheil(0.9, 0.008) / 0.008, 1)]).toEqual(['1.58', '4.47', '9.8'])
    for (const s of ['0.919', '0.549', '0.0159', '1.27, 1.56 and 0.0785', '1.58 times', '4.47 times', '9.8 times']) has(s)
  })

  it('part 09: 49.9 per nm³, 99,880 atoms, 4,680, 80 and 5 spins, gains 7.65 and 30.6', () => {
    expect(fix(siDensity() * 1e-27, 1)).toBe('49.9')
    expect(Math.round(spinsInBox(DOT_BOX, 1))).toBe(99880)
    expect(Math.round(spinsInBox(DOT_BOX, SI29_NATURAL) / 10) * 10).toBe(4680)
    expect(Math.round(spinsInBox(DOT_BOX, 800e-6))).toBe(80)
    expect(Math.round(spinsInBox(DOT_BOX, 50e-6))).toBe(5)
    expect(fix(dephasingGain(800e-6), 2)).toBe('7.65')
    expect(fix(dephasingGain(50e-6), 1)).toBe('30.6')
    expect(fix(dephasingGain(50e-6) / dephasingGain(800e-6), 1)).toBe('4.0')
    for (const s of ['49.9 per nm³', '99,880', '4,680', '800 ppm places 80', '50 ppm, 5', '7.65', '30.6', '4.685%']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(fix(monolayerTime(1e-8) / monolayerTime(1e-4), 0)).toBe('10000')
    expect(quiz[0].answer).toBe('It grows 10,000 times')
    expect(quiz[1].explanation).toContain(`${fix(gaasMonolayer() * 1e-18, 2)} × 10¹⁸`)
    expect(quiz[2].answer).toBe(`${fix(10 / 25.2, 3)} monolayers per second`)
    expect(quiz[3].explanation).toContain(`${fix(mismatch(LATTICE.InAs, LATTICE.GaAs) * 100, 2)}% mismatch`)
    expect(quiz[4].explanation).toContain(`${fix((cvdRate(805) / cvdRate(800) - 1) * 100, 1)}% thicker`)
    expect(quiz[6].explanation).toContain(`ratio of ${fix(scheil(0.9, 0.35) / 0.35, 2)}`)
    expect(quiz[6].explanation).toContain(`${fix(scheil(0.9, 0.35), 2)} at 90%`)
  })
})
