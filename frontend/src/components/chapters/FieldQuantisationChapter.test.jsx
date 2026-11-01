/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantising the Field.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and the quiz quote, on the same
 * lib/optics/fieldQuantisation.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FieldQuantisationChapter from './FieldQuantisationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C, H, HBAR, EPS0, E_CHARGE, A0, mode1D, modeLadder, freeSpectralRange, modeNumber, count3D, countFormula,
  modeDensity, modesInBand, bandWidthHz, levelEnergy, zeroPoint, energySplit, fieldPerPhoton, meanSquareField,
  couplingHz, CAVITIES, occupation, planck, rayleighJeans, peakFrequency, casimirPressure, casimirForce,
  zeroPointSum1D,
} from '../../lib/optics/fieldQuantisation.js'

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

const LESSON = 'field_quantisation'
const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)
const json = () => JSON.parse(readFileSync(contentPath(), 'utf8'))
const [BOX, MICRO, CPW] = CAVITIES
const E1 = (c) => fieldPerPhoton(c.f, c.V)
const ueV = (j) => (j / E_CHARGE) * 1e6

describe('FieldQuantisationChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<FieldQuantisationChapter page={i} />)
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
      const { container, unmount } = render(<FieldQuantisationChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit, pointing on to optical coherence, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<FieldQuantisationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<FieldQuantisationChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/optical_coherence"]')).not.toBeNull()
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
    const j = JSON.parse(raw)
    expect(j.id).toBe(LESSON)
    expect(j.level).toBe('advance')
    expect(j.chapter).toMatch(/FieldQuantisationChapter\.jsx/)
    expect(j.simulation.type).toBe('field_modes_lab')
    expect(j.guided_experiments).toHaveLength(3)
    expect(j.quiz).toHaveLength(7)
    for (const q of j.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(j[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: a 2.5 cm cavity at 5.996, 11.992, 17.988, 23.983 GHz; 10 cm has FSR 1.499 GHz and n ≈ 129,000 at 1550 nm', () => {
    expect((mode1D(0.025, 1) / 1e9).toFixed(3)).toBe('5.996')
    expect(modeLadder(0.025, 4).map((f) => (f / 1e9).toFixed(3))).toEqual(['5.996', '11.992', '17.988', '23.983'])
    expect((freeSpectralRange(0.1) / 1e9).toFixed(3)).toBe('1.499')
    expect(Math.round(modeNumber(0.1, 1.55e-6) / 1000)).toBe(129)
  })

  it('part 02: at 30° three quarters electric, and the sum is constant', () => {
    const e = energySplit(Math.PI / 6)
    expect(e.electric).toBeCloseTo(0.75, 12)
    expect(e.magnetic).toBeCloseTo(0.25, 12)
    expect(energySplit(Math.PI / 4).electric).toBeCloseTo(0.5, 12)
  })

  it('part 03: one photon at 7 GHz is 28.95 µeV, the vacuum 14.47 µeV; 1550 nm is 0.800 eV and 0.400 eV; ratio about 28,000', () => {
    expect(ueV(H * 7e9).toFixed(2)).toBe('28.95')
    expect(ueV(zeroPoint(7e9)).toFixed(2)).toBe('14.47')
    expect((H * 7e9).toExponential(2)).toBe('4.64e-24')
    const fo = C / 1.55e-6
    expect((fo / 1e14).toFixed(3)).toBe('1.934')
    expect((H * fo / E_CHARGE).toFixed(3)).toBe('0.800')
    expect((zeroPoint(fo) / E_CHARGE).toFixed(3)).toBe('0.400')
    expect(Math.round(fo / 7e9 / 1000)).toBe(28)
    expect(levelEnergy(1, 3) / H).toBeCloseTo(3.5, 12)
  })

  it('part 04: E1 is 2.05 × 10⁻⁴, 0.555 and 2.69 × 10⁵ V/m; g/2π 2.62 Hz, 7.10 kHz; a transmon is about 14,000 e·a0', () => {
    expect(E1(BOX).toExponential(2)).toBe('2.05e-4')
    expect(E1(CPW).toFixed(3)).toBe('0.555')
    expect(E1(MICRO).toExponential(2)).toBe('2.69e+5')
    expect((E_CHARGE * A0).toExponential(2)).toBe('8.48e-30')
    expect(couplingHz(E_CHARGE * A0, E1(BOX)).toFixed(2)).toBe('2.62')
    expect((couplingHz(E_CHARGE * A0, E1(CPW)) / 1e3).toFixed(2)).toBe('7.10')
    expect(Math.round((1e8 * H) / E1(CPW) / (E_CHARGE * A0) / 1000)).toBe(14)
    expect(meanSquareField(1)).toBe(3)
    // 100 times less volume, ten times the field.
    expect(fieldPerPhoton(7e9, BOX.V / 100) / E1(BOX)).toBeCloseTo(10, 10)
    expect(EPS0 * E1(BOX) ** 2 * BOX.V).toBeCloseTo((HBAR * 2 * Math.PI * 7e9) / 2, 30)
  })

  it('part 05: 156 against 226.7 at 30 GHz, 63,508 and 0.946 at 200 GHz; 4.0 × 10¹¹ modes in 1 cm³ at 500 nm', () => {
    expect(count3D(0.03, 30e9)).toBe(156)
    expect(countFormula(0.03 ** 3, 30e9).toFixed(1)).toBe('226.7')
    expect(count3D(0.03, 200e9)).toBe(63508)
    expect((count3D(0.03, 200e9) / countFormula(0.03 ** 3, 200e9)).toFixed(3)).toBe('0.946')
    expect(Math.round((countFormula(0.03 ** 3, 30e9) / 156 - 1) * 100)).toBe(45)
    expect(Math.round((countFormula(0.03 ** 3, 200e9) / 63508 - 1) * 100)).toBe(6)
    expect((C / 500e-9 / 1e14).toFixed(3)).toBe('5.996')
    expect((bandWidthHz(500e-9, 1e-9) / 1e12).toFixed(3)).toBe('1.199')
    expect((modeDensity(C / 500e-9) / 1e5).toFixed(2)).toBe('3.35')
    expect((modesInBand(1e-6, C / 500e-9, bandWidthHz(500e-9, 1e-9)) / 1e11).toFixed(1)).toBe('4.0')
    expect(countFormula(1, 2e9) / countFormula(1, 1e9)).toBeCloseTo(8, 10)
  })

  it('part 06: 1250 and 6.2 × 10⁻⁶ photons at 5 GHz, 2.2 × 10⁻⁴² at 500 nm; peaks at 17.6 and 341 THz; CMB at 160 GHz', () => {
    expect(((H * 5e9) / (1.380649e-23 * 300)).toExponential(1)).toBe('8.0e-4')
    expect(((H * 5e9) / (1.380649e-23 * 0.02)).toFixed(1)).toBe('12.0')
    expect(Math.round(occupation(5e9, 300))).toBe(1250)
    expect(occupation(5e9, 0.02).toExponential(1)).toBe('6.2e-6')
    expect(((H * C / 500e-9) / (1.380649e-23 * 300)).toFixed(1)).toBe('95.9')
    expect(occupation(C / 500e-9, 300).toExponential(1)).toBe('2.2e-42')
    expect((peakFrequency(300) / 1e12).toFixed(1)).toBe('17.6')
    expect(Math.round(peakFrequency(5800) / 1e12)).toBe(341)
    expect(Math.round(peakFrequency(2.725) / 1e9)).toBe(160)
    expect(planck(5e9, 300) / rayleighJeans(5e9, 300)).toBeGreaterThan(0.999)
  })

  it('part 07: 1.30 mPa and 1.30 × 10⁻⁷ N at 1 µm, 2.08 × 10⁻² Pa at 0.5 µm, 13.0 Pa at 100 nm, about 10⁻⁸ atm; the cut-off sum grows 85 times', () => {
    expect((casimirPressure(1e-6) * 1e3).toFixed(2)).toBe('1.30')
    expect(casimirForce(1e-6, 1e-4).toExponential(2)).toBe('1.30e-7')
    expect(casimirPressure(0.5e-6).toExponential(2)).toBe('2.08e-2')
    expect(casimirPressure(1e-7).toFixed(1)).toBe('13.0')
    expect(Math.round(Math.log10(casimirPressure(1e-6) / 101325))).toBe(-8)
    expect(casimirPressure(1e-7) / casimirPressure(1e-6)).toBeCloseTo(1e4, 6)
    expect(zeroPointSum1D(0.025, 300e9) / zeroPointSum1D(0.025, 30e9)).toBeCloseTo(85, 8)
  })

  it('the quiz keys agree with the module', () => {
    const q = json().quiz
    expect(q[0].answer).toBe('About 6.0 GHz')
    expect((mode1D(0.025, 1) / 1e9).toFixed(1)).toBe('6.0')
    expect(q[1].answer).toBe('hf/2')
    expect(q[2].answer).toBe('It becomes 10 times larger')
    expect(q[3].answer).toBe('It grows 8 times')
    expect(q[5].answer).toBe('It grows 16 times')
    expect(casimirPressure(0.5e-6) / casimirPressure(1e-6)).toBeCloseTo(16, 10)
    expect((casimirPressure(0.5e-6) * 1e3).toFixed(1)).toBe('20.8')
  })
})
