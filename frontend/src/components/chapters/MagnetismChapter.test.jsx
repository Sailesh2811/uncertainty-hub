/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Correlated Systems and Magnetism.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/magnetism.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MagnetismChapter from './MagnetismChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  zeemanSplitting, zeemanFrequency, KT_EV, curieM, curieX, pauliChi, curieChi, pauliOverCurie, CU, dipoleEnergy,
  exchangeFromTc, meanFieldM, meanFieldNearTc, CURIE_T, IRON, saturationM, MU_0, hallVoltage, HALL_SAMPLES, volts,
  hallResistanceSheet, densityFromHall, MR_PRESETS, magnetoresistance, julliereTMR, isolatorLength, VERDET, isolator,
  kerrContrast, hubbardDimer, mottGap,
} from '../../lib/materials/magnetism.js'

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

const LESSON = 'correlated_systems_and_magnetism'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<MagnetismChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('MagnetismChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MagnetismChapter page={i} />)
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
      const { container, unmount } = render(<MagnetismChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<MagnetismChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['angular_momentum_and_spin', 'identical_particles', 'band_theory']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<MagnetismChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['superconductivity', 'topological_matter', 'electrons_in_solids', 'sensors_in_the_field']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(11)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/MagnetismChapter\.jsx/)
    expect(json.simulation.type).toBe('magnetotransport_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'MagnetismChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: 0.116 meV, 28.0 GHz, 25.85 meV, 0.672 K per tesla, 9.8 GHz', () => {
    expect(fix(zeemanSplitting(1) * 1e3, 3)).toBe('0.116')
    expect(fix(zeemanFrequency(1), 1)).toBe('28.0')
    expect(fix(KT_EV(300) * 1e3, 2)).toBe('25.85')
    expect(fix(zeemanFrequency(0.35), 1)).toBe('9.8')
    for (const s of ['0.116 meV', '28.0 GHz', '25.85 meV', '0.672 K per tesla', '6.72 K', '9.8 GHz', '5.788 × 10⁻⁵ eV/T']) has(s)
  })

  it('part 02: 0.00224, 0.586, 0.933, 0.0224, 0.0112, Pauli 0.0055 and 1.22 × 10⁻⁵', () => {
    expect(fix(curieM(1, 300), 5)).toBe('0.00224')
    expect(fix(curieM(1, 1), 3)).toBe('0.586')
    expect(fix(curieM(5, 2), 3)).toBe('0.933')
    expect(fix(curieX(5, 2), 3)).toBe('1.679')
    expect(fix(curieM(10, 300), 4)).toBe('0.0224')
    expect(fix(curieX(5, 300), 4)).toBe('0.0112')
    expect(fix(pauliOverCurie(300, CU.EF), 4)).toBe('0.0055')
    expect(fix(curieChi(CU.n, 300) * 1e3, 2)).toBe('2.21')
    expect(fix(pauliChi(CU.n, CU.EF) * 1e5, 2)).toBe('1.22')
    for (const s of ['0.00224', '0.586', '0.933', '1.679', '0.0224', '0.0112', '0.0055', '2.21 × 10⁻³', '1.22 × 10⁻⁵', '93.3%']) has(s)
  })

  it('part 03: dipole 3.19 × 10⁻²⁵ J, 1.99 × 10⁻⁶ eV, 0.023 K, kTc 0.0899 eV, 45,000 times', () => {
    expect(fix(dipoleEnergy(0.3e-9) * 1e6, 2)).toBe('1.99')
    expect(fix(KT_EV(1043), 4)).toBe('0.0899')
    expect(Math.round(KT_EV(1043) / dipoleEnergy(0.3e-9) / 1000)).toBe(45)
    for (const s of ['3.19 × 10⁻²⁵ J', '1.99 × 10⁻⁶ eV', '0.023 K', '0.0899 eV', '45,000 times']) has(s)
  })

  it('part 04: m 0.958, 0.525, 0.173; iterates 0.537 and 0.791; J 0.045 eV', () => {
    expect(fix(meanFieldM(0.5, 1), 3)).toBe('0.958')
    expect(fix(meanFieldM(0.9, 1), 3)).toBe('0.525')
    expect(fix(meanFieldM(0.99, 1), 3)).toBe('0.173')
    expect(fix(meanFieldNearTc(0.99, 1), 3)).toBe('0.173')
    expect(fix(Math.tanh(0.6), 3)).toBe('0.537')
    expect(fix(Math.tanh(2 * Math.tanh(0.6)), 3)).toBe('0.791')
    expect(fix(exchangeFromTc(1043, 8), 3)).toBe('0.045')
    for (const s of ['m = 0.958 at 0.5 T', '0.525 at 0.9', '0.173 at 0.99', 'tanh(0.6) = 0.537', 'J = 0.045 eV', 'at 0.958']) has(s)
  })

  it('part 05: Curie temperatures, m at 300 K, Curie-Weiss 11.0, iron 1.75 × 10⁶ A/m and 2.20 T', () => {
    expect([CURIE_T.Fe.Tc, CURIE_T.Co.Tc, CURIE_T.Ni.Tc, CURIE_T.Gd.Tc]).toEqual([1043, 1388, 627, 292])
    expect(fix(meanFieldM(300, 1043), 3)).toBe('0.998')
    expect(fix(meanFieldM(300, 1388), 3)).toBe('1.000')
    expect(fix(meanFieldM(300, 627), 3)).toBe('0.965')
    expect(meanFieldM(300, 292)).toBe(0)
    const T = 1.1 * 1043
    expect(fix(curieM(1, T) * 1e4, 2)).toBe('5.85')
    expect(fix(meanFieldM(T, 1043, 1), 5)).toBe('0.00644')
    expect(fix(meanFieldM(T, 1043, 1) / curieM(1, T), 1)).toBe('11.0')
    expect(fix(saturationM(IRON.n, IRON.moment) * 1e-6, 2)).toBe('1.75')
    expect(fix(MU_0 * saturationM(IRON.n, IRON.moment), 2)).toBe('2.20')
    for (const s of ['1043 K', '1388 K', '627 K', '292 K', 'm = 0.998 and 1.000', 'at 0.965', '11.0 times', '5.85 × 10⁻⁴', 'm = 0.00644', '2.20 T']) has(s)
  })

  it('part 06: −0.737 µV, −62.4 mV, 2081 Ω, 25,813 Ω, 1.00 × 10²³', () => {
    const v = (k, B) => hallVoltage({ ...HALL_SAMPLES[k], B, sign: -1 })
    expect(volts(v('cu', 1))).toBe('−0.737 µV')
    expect(volts(v('si', 0.1))).toBe('−62.4 mV')
    expect(Math.round(hallResistanceSheet(1, 3e15))).toBe(2081)
    expect(fix(densityFromHall({ I: 1e-3, B: 0.5, V: 0.0312, t: 1e-6 }) * 1e-23, 2)).toBe('1.00')
    for (const s of ['−0.737 µV', '−62.4 mV', '2081 Ω', '25,813 Ω', '1.00 × 10²³ per m³', '+31.2 mV']) has(s)
  })

  it('part 07: MR 100%, 400%, 2500%; 80.0%, 246%, 800%; TMR 66.7% and 192%', () => {
    const mr = (k, B) => magnetoresistance(MR_PRESETS[k].bands, B) * 100
    expect([fix(mr('compensated', 1), 0), fix(mr('compensated', 2), 0), fix(mr('compensated', 5), 0)]).toEqual(['100', '400', '2500'])
    expect(fix(mr('uneven', 1), 1)).toBe('80.0')
    expect(fix(mr('uneven', 2), 0)).toBe('246')
    expect(fix(mr('uneven', 1000), 0)).toBe('800')
    expect(fix(julliereTMR(0.5) * 100, 1)).toBe('66.7')
    expect(fix(julliereTMR(0.7) * 100, 0)).toBe('192')
    for (const s of ['100% at 1 T, 400% at 2 T, 2500% at 5 T', '80.0% at 1 T and 246% at 2 T', '800%', '66.7%', '192%']) has(s)
  })

  it('part 08: 19.6 mm, 11.7 mm, 39.3 mm, 1.22 × 10⁻³ and 29.1 dB, 15.2 dB, Kerr 9.97%', () => {
    expect(fix(isolatorLength(VERDET.tgg1064.V, 1) * 1e3, 1)).toBe('19.6')
    expect(fix(isolatorLength(VERDET.tgg633.V, 0.5) * 1e3, 1)).toBe('11.7')
    expect(fix(isolatorLength(VERDET.tgg1064.V, 0.5) * 1e3, 1)).toBe('39.3')
    expect(fix(isolator(1).back * 1e3, 2)).toBe('1.22')
    expect(fix(isolator(1).isolationDb, 1)).toBe('29.1')
    expect(fix(isolator(5).isolationDb, 1)).toBe('15.2')
    expect(fix(kerrContrast(0.1, 2) * 100, 2)).toBe('9.97')
    for (const s of ['19.6 mm', '11.7 mm', '39.3 mm', '1.22 × 10', '29.1 dB', '15.2 dB', '9.97%', '134 rad/(T m)', '40 rad/(T m)']) has(s)
  })

  it('part 09: dimer J at U = 0, 4, 10, 20 and the double occupancy', () => {
    const d = (U) => hubbardDimer(1, U)
    expect([fix(d(4).singlet, 3), fix(d(4).J, 3)]).toEqual(['-0.828', '0.828'])
    expect(fix(Math.sqrt(32), 3)).toBe('5.657')
    expect([fix(d(10).J, 3), fix(d(10).Jlimit, 3), fix(d(10).double * 100, 1)]).toEqual(['0.385', '0.400', '3.6'])
    expect([fix(d(0).J, 3), fix(d(0).double, 3)]).toEqual(['2.000', '0.500'])
    expect(fix(d(10).double, 3)).toBe('0.036')
    for (const s of ['J = 0.385 eV', '4t²/U = 0.400 eV', '3.6%', '−0.828 eV', '5.657', '21% too high', 'J = 2.000 eV', 'from 0.500 to 0.036']) has(s)
  })

  it('part 10: gap 0.50 W at U = 1.5 W; the worked lattice 0.8 eV', () => {
    expect(fix(mottGap(1.5, 1), 2)).toBe('0.50')
    expect(fix(mottGap(4, 2 * 4 * 0.4), 1)).toBe('0.8')
    for (const s of ['0.50 W', 'W = 2zt = 2 × 4 × 0.4 = 3.2 eV', '0.8 eV']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].explanation).toContain(`${fix(zeemanFrequency(1), 1)} GHz`)
    expect(quiz[1].explanation).toContain(fix(curieM(1, 300), 5))
    expect(quiz[5].explanation).toContain(fix(julliereTMR(0.5), 3))
    expect(quiz[6].explanation).toContain(fix(hubbardDimer(1, 20).J, 3))
  })
})
