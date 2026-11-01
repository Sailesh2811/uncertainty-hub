/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Two-Dimensional Materials.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/twoD.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TwoDMaterialsChapter from './TwoDMaterialsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  ABSORPTION, transmission, A_LAT, cellArea, legLengths, points, bandEnergy, V_TB, hbarV, coneEnergy, nearK,
  densityFromEF, efFromDensity, gatePerVolt, bilayerGap, bilayerMass, moirePeriod, moireAtoms, bmAlpha, magicAngle,
  TMDS, wavelength, kT, exciton, EXCITON_CASES,
} from '../../lib/materials/twoD.js'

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

const LESSON = 'two_dimensional_materials'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<TwoDMaterialsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('TwoDMaterialsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TwoDMaterialsChapter page={i} />)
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
      const { container, unmount } = render(<TwoDMaterialsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<TwoDMaterialsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<TwoDMaterialsChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    expect(text).toContain('Castro Neto')
    for (const id of ['topological_matter', 'material_growth', 'crystal_structure', 'electrons_in_solids']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('assumes only lessons that come earlier', () => {
    const first = render(<TwoDMaterialsChapter page={0} />)
    for (const id of ['band_theory', 'angular_momentum_and_spin', 'correlated_systems_and_magnetism', 'superconductivity']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/TwoDMaterialsChapter\.jsx/)
    expect(json.simulation.type).toBe('graphene_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'TwoDMaterialsChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: πα 2.29%, 97.7%, 93.3%, 89.1%, 10.9%, 11.5%; three million layers a millimetre', () => {
    expect(fix(ABSORPTION * 100, 2)).toBe('2.29')
    expect(fix(transmission(1) * 100, 1)).toBe('97.7')
    expect(fix(transmission(3) * 100, 1)).toBe('93.3')
    expect(fix(transmission(5), 3)).toBe('0.891')
    expect(fix(5 * ABSORPTION * 100, 1)).toBe('11.5')
    for (const s of ['2.29%', '97.7%', '89.1%', '10.9%', '11.5%', '93.3%', '0.335 nm', 'three million']) has(s)
  })

  it('part 02: a 0.246 nm, cell 0.0524 nm², 3.82 × 10¹⁵ atoms, K 17.03 and M 14.75 per nm', () => {
    expect(fix(A_LAT, 3)).toBe('0.246')
    expect(fix(cellArea(), 4)).toBe('0.0524')
    expect(fix(legLengths().GK, 2)).toBe('17.03')
    expect(fix(legLengths().MG, 2)).toBe('14.75')
    for (const s of ['0.246 nm', '0.0524 nm²', '3.82 × 10', '17.03 per nm', '14.75 per nm']) has(s)
  })

  it('part 03: ±8.10 eV at Γ, ±2.70 eV at M; ±9.0 and ±3.0 with t = 3.0', () => {
    const P = points()
    expect(fix(bandEnergy(0, 0), 2)).toBe('8.10')
    expect(fix(bandEnergy(...P.M), 2)).toBe('2.70')
    expect(fix(bandEnergy(0, 0, { t: 3 }), 1)).toBe('9.0')
    for (const s of ['±3t = ±8.10 eV', 'E = ±t = ±2.70 eV', '±9.0 eV', '±3.0 eV']) has(s)
  })

  it('part 04: ħv 0.575 eV nm, v 8.74 × 10⁵ m/s, t 3.09 eV; 0.288, 0.292, 0.282; 0.594 and 0.553', () => {
    expect(fix(hbarV(V_TB), 3)).toBe('0.575')
    expect(fix(V_TB * 1e-5, 2)).toBe('8.74')
    expect(fix(coneEnergy(0.5), 3)).toBe('0.288')
    expect(fix(nearK(0.5, 0), 3)).toBe('0.292')
    expect(fix(nearK(0.5, Math.PI / 3), 3)).toBe('0.282')
    expect(fix(nearK(1, 0), 3)).toBe('0.594')
    expect(fix(nearK(1, Math.PI / 3), 3)).toBe('0.553')
    for (const s of ['0.575 eV nm', '8.74 × 10', 't = 3.09 eV', '0.288 eV', '0.292 eV', '0.282 eV', '0.594 eV', '0.553 eV', '1/300']) has(s)
  })

  it('part 05: 7.18 × 10¹⁰ per V, 0.117 eV and 13.9 V, 0.73 and 2.94 × 10¹², 10.2 and 40.9 V, 3,800 atoms', () => {
    expect(fix(gatePerVolt() * 1e-14, 2)).toBe('7.18')
    expect(fix(efFromDensity(1e16), 3)).toBe('0.117')
    expect(fix(1e16 / gatePerVolt(), 1)).toBe('13.9')
    expect(fix(densityFromEF(0.1) * 1e-16, 2)).toBe('0.73')
    expect(fix(densityFromEF(0.2) * 1e-16, 2)).toBe('2.94')
    expect(fix(densityFromEF(0.1) / gatePerVolt(), 1)).toBe('10.2')
    expect(fix(densityFromEF(0.2) / gatePerVolt(), 1)).toBe('40.9')
    expect(Math.round((2 / cellArea()) * 1e14 / 1e12 / 100) * 100).toBe(3800)
    expect(fix(hbarV(1e6), 3)).toBe('0.658')
    for (const s of ['7.18 × 10', '0.117 eV', '13.9 V', '0.73 × 10¹²', '2.94 × 10¹²', '10.2 V', '40.9 V', '3,800 atoms', '0.658 eV nm']) has(s)
  })

  it('part 06: 97, 178, 279 meV; mass 0.034 m; nearly seven times kT', () => {
    expect(fix(bilayerGap(0.1) * 1000, 0)).toBe('97')
    expect(fix(bilayerGap(0.2), 3)).toBe('0.178')
    expect(fix(bilayerGap(0.4) * 1000, 0)).toBe('279')
    expect(fix(bilayerMass(), 3)).toBe('0.034')
    expect(fix(bilayerGap(0.2) / kT(300), 1)).toBe('6.9')
    for (const s of ['97 meV', '178 meV', '279 meV', '0.034 m', '0.438 eV', '0.178 eV']) has(s)
  })

  it('part 07: 2.82 nm at 5°, 12.8 nm and 10,900 atoms at 1.10°; α 0.129 and 0.064; 7.05 and 14.09 nm', () => {
    expect(fix(moirePeriod(5), 2)).toBe('2.82')
    expect(fix(moirePeriod(10), 2)).toBe('1.41')
    expect(fix(magicAngle(), 2)).toBe('1.10')
    expect(fix(moirePeriod(1.1), 1)).toBe('12.8')
    expect(Math.round(moireAtoms(1.1) / 100) * 100).toBe(10900)
    expect(fix(moirePeriod(1.1) / A_LAT, 1)).toBe('52.1')
    expect(fix(bmAlpha(5), 3)).toBe('0.129')
    expect(fix(bmAlpha(10), 3)).toBe('0.064')
    expect(fix(moirePeriod(2), 2)).toBe('7.05')
    expect(fix(moirePeriod(1), 2)).toBe('14.09')
    expect(Math.round(moireAtoms(2) / 10) * 10).toBe(3280)
    expect(Math.round(moireAtoms(1) / 10) * 10).toBe(13130)
    for (const s of ['2.82 nm', '12.8 nm', '10,900 atoms', '1.10°', '0.129', '0.064', '7.05 to 14.09 nm', '3,280 to 13,130', '0.586']) has(s)
  })

  it('part 08: 1.29 and 1.88 eV, 659 nm, 150 and 460 meV, 17.8 kT', () => {
    expect(TMDS.MoS2.bulkGap).toBe(1.29)
    expect(TMDS.MoS2.monoOptical).toBe(1.88)
    expect(Math.round(wavelength(TMDS.MoS2.monoOptical))).toBe(659)
    expect(TMDS.MoS2.socVB * 1000).toBe(150)
    expect(TMDS.WSe2.socVB * 1000).toBe(460)
    expect(fix(TMDS.WSe2.socVB / kT(300), 1)).toBe('17.8')
    for (const s of ['1.29 eV', '1.88 eV', '659 nm', '150 meV', '460 meV', '17.8']) has(s)
  })

  it('part 09: GaAs 4.74 meV, 11.8 nm, 18.97 meV, 5.9 nm; TMD 0.168 and 0.672 eV', () => {
    const g = exciton(EXCITON_CASES.GaAs.mu, EXCITON_CASES.GaAs.eps)
    const t = exciton(EXCITON_CASES.TMD.mu, EXCITON_CASES.TMD.eps)
    expect(fix(g.R3 * 1000, 2)).toBe('4.74')
    expect(fix(g.a3, 1)).toBe('11.8')
    expect(fix(g.E2 * 1000, 2)).toBe('18.97')
    expect(fix(g.a2, 1)).toBe('5.9')
    expect(fix(t.R3, 3)).toBe('0.168')
    expect(fix(t.E2, 3)).toBe('0.672')
    for (const s of ['4.74 meV', '11.8 nm', '18.97 meV', '5.9 nm', '0.168 eV', '0.672 eV']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(`±${fix(bandEnergy(0, 0), 1)} eV`)
    expect(quiz[2].answer).toBe('√2')
    expect(fix(densityFromEF(0.2) / densityFromEF(0.1), 0)).toBe('4')
    expect(quiz[3].answer).toContain('0.39 eV')
    expect(quiz[5].explanation).toContain(`${TMDS.MoS2.bulkGap} eV`)
    expect(quiz[6].answer).toBe('Four times as strongly')
  })
})
