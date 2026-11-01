/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Electrons in Solids.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/solid/electrons.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ElectronsInSolidsChapter from './ElectronsInSolidsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  METALS, RHO_CU, relaxationTime, mobility, driftSpeed, hallCoefficient, classicalSpeed, meanFreePath,
  LORENZ_CLASSICAL, LORENZ_SOMMERFELD, drudeTrace, fermiGas, dos3d, fermiDirac, heatCapacitySommerfeld,
  filledGrid, kT, kpBands, kpGaps, kpF, kpWavevector, KP_DEFAULT, C_E, nfeGap, NFE_DEFAULT,
  tbEffectiveMass, GAPS, intrinsicFactor, intrinsicRatio,
} from '../../lib/solid/electrons.js'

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

const LESSON = 'electrons_in_solids'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<ElectronsInSolidsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('ElectronsInSolidsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ElectronsInSolidsChapter page={i} />)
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
      const { container, unmount } = render(<ElectronsInSolidsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, which closes the course, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ElectronsInSolidsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ElectronsInSolidsChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('so does the Solid State Physics course')
    expect(text).toContain('the Quantum Materials course')
    expect(text).toContain('Further reading')
    for (const id of ['diamond_and_spin_qubits', 'superconducting_chip', 'experiments_showing_quantum']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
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
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/ElectronsInSolidsChapter\.jsx/)
    expect(json.simulation.type).toBe('band_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ElectronsInSolidsChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: τ 2.49 × 10⁻¹⁴ s, μ 43.9 cm²/(V s), drift 74 µm/s; runs 1.33 and 0.61', () => {
    const tau = relaxationTime(RHO_CU, METALS.Cu.n)
    expect(fix(tau * 1e14, 2)).toBe('2.49')
    expect(fix(mobility(tau) * 1e4, 1)).toBe('43.9')
    expect(fix(driftSpeed(1e6, METALS.Cu.n) * 1e5, 2)).toBe('7.37')
    expect(fix(drudeTrace(1).mean, 2)).toBe('1.33')
    expect(fix(drudeTrace(2).mean, 2)).toBe('0.61')
    for (const s of ['2.49 × 10⁻¹⁴ s', '43.9 cm²/(V s)', '7.37 × 10⁻⁵ m/s', 'run 1 averages 1.33', 'run 2 averages 0.61']) has(s)
  })

  it('part 02: Hall coefficients, classical speed and path, Lorenz numbers', () => {
    expect(fix(hallCoefficient(METALS.Cu.n) * 1e11, 2)).toBe('-7.37')
    expect(fix(hallCoefficient(METALS.Na.n) * 1e10, 2)).toBe('-2.36')
    expect(fix(classicalSpeed(300) * 1e-5, 2)).toBe('1.17')
    expect(fix(meanFreePath(classicalSpeed(300), relaxationTime(RHO_CU, METALS.Cu.n)) * 1e9, 1)).toBe('2.9')
    expect(fix(LORENZ_CLASSICAL * 1e8, 2)).toBe('1.11')
    for (const s of ['−7.37 × 10−11 m³/C', '−2.36 × 10⁻¹⁰ m³/C', '1.17 × 105 m/s', '2.9 nm', '1.11 × 10−8 W Ω/K²']) has(s)
  })

  it('part 03: copper kF 13.6 per nm, EF 7.03 eV, vF 1.57 × 10⁶ m/s, TF 81,600 K; aluminium 11.67 eV; 49 dots', () => {
    const g = fermiGas(METALS.Cu.n)
    expect(fix(g.kF * 1e-9, 1)).toBe('13.6')
    expect(fix(g.EF, 2)).toBe('7.03')
    expect(fix(g.vF * 1e-6, 2)).toBe('1.57')
    expect(Math.round(g.TF / 100) * 100).toBe(81600)
    expect(fix(fermiGas(METALS.Al.n).EF, 2)).toBe('11.67')
    expect(fix(METALS.Al.n / METALS.Cu.n, 2)).toBe('2.14')
    expect(fix(fermiGas(METALS.Al.n).EF / g.EF, 2)).toBe('1.66')
    expect(filledGrid(4).filter((p) => p.filled)).toHaveLength(49)
    for (const s of ['13.6 per nm', '7.03 eV', '81,600 K', '11.67 eV', '49 wavevectors are filled: 98 electrons']) has(s)
  })

  it('part 04: g(EF) 18.1 per eV per nm³, kT 0.0259, 1.5%, 0.0181k, 83 times, 39 nm, 2.44 × 10⁻⁸; f 0.269 and 0.980', () => {
    const n = METALS.Cu.n
    const g = fermiGas(n)
    expect(fix(dos3d(g.EF) * 1e-27, 1)).toBe('18.1')
    expect(fix(kT(300), 4)).toBe('0.0259')
    expect(fix(((4 * kT(300)) / g.EF) * 100, 1)).toBe('1.5')
    expect(fix(heatCapacitySommerfeld(300, g.TF), 4)).toBe('0.0181')
    expect(Math.round(1.5 / heatCapacitySommerfeld(300, g.TF))).toBe(83)
    expect(fix(meanFreePath(g.vF, relaxationTime(RHO_CU, n)) * 1e9, 0)).toBe('39')
    expect(fix(LORENZ_SOMMERFELD * 1e8, 2)).toBe('2.44')
    expect(fix(fermiDirac(g.EF + kT(300), g.EF, 300), 3)).toBe('0.269')
    expect(fix(fermiDirac(g.EF - 0.1, g.EF, 300), 3)).toBe('0.980')
    expect(fix(-0.1 / kT(300), 2)).toBe('-3.87')
    for (const s of ['18.1', '0.0259 eV', '1.5%', '0.0181k', '83 times', '39 nm', '2.44 × 10−8', '0.269', '0.980']) has(s)
  })

  it('part 05: phases 45° and 180°, and 90° a cell for k = π/(2a)', () => {
    for (const s of ['phase 45°', 'phase is 180°', 'that is 90°', '4 × 90° = 360°']) has(s)
  })

  it('part 06: band 1 0.612 to 1.552 eV, gaps 1.318 and 1.280, V0 sweep, F(1) and F(2), wide barriers', () => {
    const bands = kpBands(KP_DEFAULT, 9)
    const gaps = kpGaps(bands)
    expect(fix(bands[0].bottom, 3)).toBe('0.612')
    expect(fix(bands[0].top, 3)).toBe('1.552')
    expect(fix(bands[1].bottom, 3)).toBe('2.870')
    expect(fix(gaps[0].width, 3)).toBe('1.318')
    expect(fix(gaps[1].width, 3)).toBe('1.280')
    const at = (V0, c = 0.1) => kpBands({ V0, b: 0.5 - c, c }, 9)
    expect(fix(kpGaps(at(1))[0].width, 3)).toBe('0.363')
    expect(fix(kpGaps(at(8))[0].width, 3)).toBe('2.311')
    expect(fix(at(1)[0].top - at(1)[0].bottom, 3)).toBe('1.330')
    expect(fix(at(8)[0].top - at(8)[0].bottom, 3)).toBe('0.623')
    const wide = at(4, 0.2)[0]
    expect([fix(wide.bottom, 3), fix(wide.top, 3), fix(wide.top - wide.bottom, 3)]).toEqual(['1.162', '1.833', '0.671'])
    expect(fix(bands[0].top - bands[0].bottom, 3)).toBe('0.940')
    expect(fix(kpF(1, KP_DEFAULT), 3)).toBe('-0.137')
    expect(fix((kpWavevector(1, KP_DEFAULT) * 0.5 * 180) / Math.PI, 1)).toBe('97.9')
    expect(fix(kpWavevector(1, KP_DEFAULT), 2)).toBe('3.42')
    expect(fix(kpF(2, KP_DEFAULT), 3)).toBe('-1.237')
    expect(fix(C_E * (Math.PI / 0.5) ** 2, 3)).toBe('1.504')
    for (const s of ['0.612 to 1.552 eV', '1.318 eV', '1.280 eV', '0.363 to 2.311 eV', '1.330 to 0.623 eV',
      '−0.137', '97.9°', '3.42 per nm', '−1.237', '1.162 to 1.833 eV, 0.671 eV wide']) has(s)
  })

  it('part 07: gaps 0.200, 0.600, 1.197 eV; tight binding 4 eV, 0.423 m and 0.847 m', () => {
    expect(fix(nfeGap({ U: 0.1, a: 0.5 }), 3)).toBe('0.200')
    expect(fix(nfeGap(NFE_DEFAULT), 3)).toBe('0.600')
    expect(fix(nfeGap({ U: 0.6, a: 0.5 }), 3)).toBe('1.197')
    expect(fix(tbEffectiveMass(1, 0.3), 3)).toBe('0.423')
    expect(fix(tbEffectiveMass(0.5, 0.3), 3)).toBe('0.847')
    expect(fix(C_E, 4)).toBe('0.0381')
    for (const s of ['0.200, 0.600 and 1.197 eV', 'computed gap is 0.600 eV', '0.423', '0.847', '0.0381 eV nm²']) has(s)
  })

  it('part 08: exp(−Eg/2kT) for germanium, silicon, gallium arsenide and diamond; 27.8 from 300 to 350 K', () => {
    expect(fix(intrinsicFactor(GAPS.Ge.Eg, 300) * 1e6, 1)).toBe('2.9')
    expect(fix(intrinsicFactor(GAPS.Si.Eg, 300) * 1e10, 1)).toBe('3.9')
    expect(fix(intrinsicFactor(GAPS.GaAs.Eg, 300) * 1e12, 1)).toBe('1.2')
    expect(fix(intrinsicFactor(GAPS.C.Eg, 300) * 1e47, 1)).toBe('6.3')
    expect(fix(GAPS.Si.Eg / (2 * kT(300)), 1)).toBe('21.7')
    expect(fix(GAPS.C.Eg / (2 * kT(300)), 1)).toBe('106.4')
    expect(Math.round(intrinsicFactor(GAPS.Si.Eg, 300) / intrinsicFactor(GAPS.GaAs.Eg, 300) / 10) * 10).toBe(330)
    expect(fix((GAPS.GaAs.Eg - GAPS.Si.Eg) / (2 * kT(300)), 1)).toBe('5.8')
    expect(fix(intrinsicRatio(GAPS.Si.Eg, 300, 350), 1)).toBe('27.8')
    for (const s of ['2.9 × 10⁻⁶', '3.9 × 10⁻¹⁰', '6.3 × 10⁻⁴⁷', '1.2 × 10⁻¹²', '21.7', '106.4', 'factor of 27.8', 'about 330 times']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe('It doubles')
    expect(quiz[3].explanation).toContain(`${fix(kpGaps(kpBands({ V0: 1, b: 0.4, c: 0.1 }, 9))[0].width, 3)} to 2.311 eV`)
    expect(fix(nfeGap(NFE_DEFAULT), 1)).toBe('0.6')
    expect(quiz[4].answer).toBe('0.6 eV')
    expect(quiz[6].answer).toContain(`${fix(intrinsicFactor(GAPS.Si.Eg, 300) * 1e10, 1)} × 10⁻¹⁰`)
  })
})
