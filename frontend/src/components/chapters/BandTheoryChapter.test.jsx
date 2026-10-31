/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Band Theory.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/bands.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BandTheoryChapter from './BandTheoryChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C_E, kT, MATERIALS, bandGap, parabolicEnergy, bandDos, intrinsicDensity, intrinsicOffset, fermiLevel,
  pnJunction, bandOffsets, quantumWell, infiniteWellLevel, cutoffWavelength, DETECTORS, chargingEnergy,
} from '../../lib/materials/bands.js'
import { intrinsicRatio } from '../../lib/solid/electrons.js'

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

const LESSON = 'band_theory'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<BandTheoryChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('BandTheoryChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<BandTheoryChapter page={i} />)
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
      const { container, unmount } = render(<BandTheoryChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit, which names the next lesson, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<BandTheoryChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['one_dimensional_potentials', 'identical_particles']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<BandTheoryChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['correlated_systems_and_magnetism', 'electrons_in_solids', 'experiments_showing_quantum', 'material_growth']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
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
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/BandTheoryChapter\.jsx/)
    expect(json.simulation.type).toBe('band_structure_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'BandTheoryChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: kT 0.0259 eV; gaps of 43.5 and 212.7 kT', () => {
    expect(fix(kT(300), 4)).toBe('0.0259')
    expect(fix(bandGap('Si', 300) / kT(300), 1)).toBe('43.5')
    expect(fix(5.5 / kT(300), 1)).toBe('212.7')
    for (const s of ['0.0259 eV', '43.5', '212.7', '1.1245/0.02585']) has(s)
  })

  it('part 02: 0.1422 eV against 0.0095 eV, a factor 14.9', () => {
    expect(fix(parabolicEnergy(0.5, 0.067), 4)).toBe('0.1422')
    expect(fix(parabolicEnergy(0.5, 1), 4)).toBe('0.0095')
    expect(fix(1 / 0.067, 1)).toBe('14.9')
    expect(fix(C_E, 4)).toBe('0.0381')
    for (const s of ['0.1422 eV', '0.0095 eV', '14.9 times', '0.0381 eV nm²']) has(s)
  })

  it('part 03: Nc, Nv, ni for three materials; 1.17 to 1.1245 eV; 27.8 and 35.1; 530; 37.8 meV', () => {
    const { Nc, Nv } = bandDos('Si', 300)
    expect([fix(Nc / 1e19, 2), fix(Nv / 1e19, 2)]).toEqual(['2.82', '1.83'])
    expect(fix(Math.sqrt(Nc * Nv) / 1e19, 2)).toBe('2.27')
    expect(fix(bandGap('Si', 300) / (2 * kT(300)), 2)).toBe('21.75')
    expect(fix(Math.exp(-bandGap('Si', 300) / (2 * kT(300))) * 1e10, 1)).toBe('3.6')
    expect(fix(intrinsicDensity('Si', 300) / 1e9, 2)).toBe('8.14')
    expect(fix(intrinsicDensity('Ge', 300) / 1e13, 2)).toBe('1.72')
    expect(fix(intrinsicDensity('GaAs', 300) / 1e6, 2)).toBe('2.11')
    expect(Math.round(5e22 / intrinsicDensity('Si', 300) / 1e12)).toBe(6)
    expect(fix(intrinsicRatio(1.12, 300, 350), 1)).toBe('27.8')
    expect(fix(intrinsicDensity('Si', 350) / intrinsicDensity('Si', 300), 1)).toBe('35.1')
    expect(Math.round(intrinsicDensity('Si', 400) / intrinsicDensity('Si', 300) / 10) * 10).toBe(530)
    expect(Math.round(intrinsicDensity('Ge', 300) / intrinsicDensity('Si', 300) / 100) * 100).toBe(2100)
    expect(Math.round(intrinsicDensity('Si', 300) / intrinsicDensity('GaAs', 300) / 50) * 50).toBe(3850)
    expect(fix(intrinsicOffset('GaAs', 300) * 1000, 1)).toBe('37.8')
    expect(fix(bandGap('Si', 0), 2)).toBe('1.17')
    for (const s of ['2.82 × 10¹⁹', '1.83 × 10¹⁹', '8.14 × 10⁹', '2.27 × 10¹⁹', '21.75', '3.6 × 10⁻¹⁰', '6 × 10¹²',
      '27.8 times', '35.1 times', 'about 530 times', '2,100 times', '3,850 times', '37.8 meV', '1.17 eV', '1.1245 eV',
      '1.7 × 10¹³, 8.1 × 10⁹ and 2.1 × 10⁶', '1.72 × 10¹³', '2.11 × 10⁶']) has(s)
  })

  it('part 04: doped silicon at 300 K and 77 K, freeze-out at 4 K, boron, germanium at 500 K', () => {
    const r = fermiLevel('Si', 300, { Nd: 1e16 })
    expect(fix(r.n / 1e15, 2)).toBe('9.96')
    expect(fix(r.ionised * 100, 1)).toBe('99.6')
    expect(fix(r.belowEc, 3)).toBe('0.205')
    expect(fix(kT(300) * Math.log(bandDos('Si', 300).Nc / 1e16), 3)).toBe('0.205')
    expect(fix(r.fromEi, 3)).toBe('0.362')
    expect(fix(intrinsicDensity('Si', 300) ** 2 / 1e16 / 1e3, 1)).toBe('6.6')
    expect(fix(fermiLevel('Si', 77, { Nd: 1e16 }).ionised * 100, 1)).toBe('36.4')
    expect(Math.round(MATERIALS.Si.Ed / kT(4))).toBe(131)
    expect(MATERIALS.Si.Ed).toBeLessThan(2 * kT(300))
    const b = fermiLevel('Si', 300, { Na: 1e16 })
    expect([fix(b.ionised * 100, 1), fix(-b.fromEi, 3)]).toEqual(['98.8', '0.362'])
    const ge = fermiLevel('Ge', 500, { Nd: 1e15 })
    expect([fix(ge.n / 1e16, 2), fix(ge.p / 1e16, 2)]).toEqual(['1.67', '1.57'])
    for (const s of ['9.96 × 10¹⁵', '99.6%', '0.205 eV', '0.362 eV', '6.6 × 10³', '36.4%', '131 kT', '45 meV',
      '98.8%', '1.67 × 10¹⁶', '1.57 × 10¹⁶']) has(s)
  })

  it('part 05: Vbi 0.785 V, W 0.337 µm, 0.306 and 0.031, 46.6 kV/cm; reverse 2 V; forward 0.5 V; symmetric', () => {
    const j = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16 })
    expect([fix(j.Vbi, 3), fix(j.W, 3), fix(j.xn, 3), fix(j.xp, 3), fix(j.Emax, 1)]).toEqual(['0.785', '0.337', '0.306', '0.031', '46.6'])
    expect(fix(intrinsicDensity('Si', 300) ** 2 / 1e19, 2)).toBe('6.62')
    const rev = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16, V: -2 })
    expect([fix(rev.drop, 3), fix(rev.W, 3), fix(rev.Emax, 1)]).toEqual(['2.785', '0.635', '87.7'])
    const fwd = pnJunction('Si', 300, { Na: 1e17, Nd: 1e16, V: 0.5 })
    expect([fix(fwd.drop, 3), fix(fwd.W, 3)]).toEqual(['0.285', '0.203'])
    const sym = pnJunction('Si', 300, { Na: 1e16, Nd: 1e16 })
    expect([fix(sym.Vbi, 3), fix(sym.W, 3), fix(sym.xn, 3)]).toEqual(['0.725', '0.437', '0.218'])
    for (const s of ['0.785 V', '0.337 µm', '0.306 µm', '0.031 µm', '46.6 kV/cm', '6.62 × 10¹⁹', '2.785 V', '0.635 µm',
      '87.7 kV/cm', '0.285 V', '0.203 µm', '0.725 V', '0.437 µm', '0.218 µm']) has(s)
  })

  it('part 06: offsets 0.374, 0.243, 0.131 eV; levels at 10, 20 and 5 nm; infinite 56.1 meV', () => {
    const o = bandOffsets(0.3)
    expect([fix(o.dEg, 3), fix(o.dEc, 3), fix(o.dEv, 3)]).toEqual(['0.374', '0.243', '0.131'])
    const meV = (L) => quantumWell(L, 0.3).levels.map((E) => fix(E * 1000, 1))
    expect(fix(quantumWell(10, 0.3).depth * 1000, 1)).toBe('243.2')
    expect(meV(10)).toEqual(['32.5', '124.8', '240.3'])
    expect(meV(20)).toHaveLength(5)
    expect(meV(20)[0]).toBe('10.5')
    expect(meV(5)[0]).toBe('82.2')
    expect(fix(infiniteWellLevel(1, 10) * 1000, 1)).toBe('56.1')
    expect(fix(82.2 / 32.5, 1)).toBe('2.5')
    for (const s of ['0.374 eV', '0.243 eV', '0.131', '243.2 meV', '32.5, 124.8 and 240.3 meV', '10.5 meV', '82.2 meV',
      '56.1 meV', 'a factor of 2.5']) has(s)
  })

  it('part 07: cutoffs 873, 1107, 1653, 1879 nm; 0.80 eV; dot 3.80 meV, 441 kT', () => {
    const cut = (k) => Math.round(cutoffWavelength(DETECTORS[k].Eg))
    expect([cut('GaAs'), cut('Si'), cut('InGaAs'), cut('Ge')]).toEqual([873, 1107, 1653, 1879])
    expect(fix(1239.84198 / 1550, 2)).toBe('0.80')
    expect(fix(chargingEnergy(50, 11.9), 2)).toBe('3.80')
    expect(fix(8 * 11.9 * 8.8541878128e-12 * 50e-9 * 1e17, 1)).toBe('4.2')
    expect(fix(kT(300) * 1000, 2)).toBe('25.85')
    expect(fix(kT(0.1) * 1e6, 2)).toBe('8.62')
    expect(Math.round(chargingEnergy(50, 11.9) / (kT(0.1) * 1000))).toBe(441)
    expect(Math.round(kT(300) * 1000 / chargingEnergy(50, 11.9))).toBe(7)
    for (const s of ['873 nm', '1107 nm', '1653 nm', '1879 nm', '0.80 eV', '3.80 meV', '4.2 × 10⁻¹⁷ F', '25.85 meV',
      '8.62 µeV', '441 kT', 'seven times']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(Math.round(intrinsicDensity('Ge', 300) / intrinsicDensity('Si', 300) / 1000) * 1000).toBe(2000)
    expect(quiz[2].answer).toBe('About 2,000 times larger')
    expect(quiz[3].explanation).toContain('6.6 × 10³')
    expect(quiz[5].explanation).toContain(`${fix(pnJunction('Si', 300, { Na: 1e17, Nd: 1e16 }).xn, 3)} µm`)
    expect(quiz[6].explanation).toContain(`${Math.round(cutoffWavelength(DETECTORS.InGaAs.Eg))} nm`)
  })
})
