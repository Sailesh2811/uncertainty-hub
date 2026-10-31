/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Superconductivity.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/materials/superconductivity.js the figures and the lab draw
 * from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SuperconductivityChapter from './SuperconductivityChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  MATERIALS, PHI0, KJ_GHZ_PER_MV, gap0Ev, gapRatio, pairBreakingGhz, qpFactor, KB_EV, dosRatio, nisCurrent, sisOnsetMv,
  londonDepth, lambdaAt, fieldInside, kappa, hc2, vortexDensity, vortexSpacing, vortexLattice, fieldPerQuantum,
  josephsonGhz, shapiroSpacingUv, josephsonInductance, ejGhz, icRnMv, icAmbegaokar, overdampedV, ivCurve,
  stepRange, switchCurrent, retrapCurrent, squidIc, tunableF01, kineticInductance,
} from '../../lib/materials/superconductivity.js'
import { AL_GAP_UEV } from './figures/scMath.js'
import { meissnerInside } from './figures/supShared.js'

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

const LESSON = 'superconductivity'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<SuperconductivityChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('SuperconductivityChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SuperconductivityChapter page={i} />)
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
      const { container, unmount } = render(<SuperconductivityChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to 2D materials, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<SuperconductivityChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<SuperconductivityChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['two_dimensional_materials', 'superconducting_chip', 'cryogenics_and_control', 'qubit_modalities']) {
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/SuperconductivityChapter\.jsx/)
    expect(json.simulation.type).toBe('josephson_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'SuperconductivityChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: critical temperatures, and the two orders of Fig. 1', () => {
    expect([MATERIALS.Al.Tc, MATERIALS.Pb.Tc, MATERIALS.Nb.Tc, MATERIALS.NbTiN.Tc]).toEqual([1.18, 7.19, 9.25, 14])
    expect(meissnerInside('pc', 'cool-first')).toBe('zero')
    expect(meissnerInside('pc', 'field-first')).toBe('applied')
    expect(meissnerInside('sc', 'cool-first')).toBe('zero')
    expect(meissnerInside('sc', 'field-first')).toBe('zero')
    for (const s of ['1.18 K for aluminium', '7.19 K for lead', '9.25 K for niobium', 'about 14 K', 'holding 10 mT']) has(s)
  })

  it('part 02: λ 16.8 nm, 5.1% left at 50 nm, 33.6 nm at a quarter; λ(T) factors; Fig. 2 readouts', () => {
    expect(fix(londonDepth(1e29) * 1e9, 1)).toBe('16.8')
    expect(fix(fieldInside(50, londonDepth(1e29) * 1e9), 3)).toBe('0.051')
    expect(fix(londonDepth(2.5e28) * 1e9, 1)).toBe('33.6')
    expect(fix(lambdaAt(1, 0.5), 3)).toBe('1.033')
    expect(fix(lambdaAt(1, 0.9), 3)).toBe('1.705')
    const nb = MATERIALS.Nb.lambda
    expect(fix(nb, 1)).toBe('39.0')
    expect(fix(fieldInside(50, nb), 3)).toBe('0.277')
    expect(fix(lambdaAt(nb, 0.9), 1)).toBe('66.5')
    expect(fix(fieldInside(50, lambdaAt(nb, 0.9)), 3)).toBe('0.472')
    expect(fix(fieldInside(50, MATERIALS.Al.lambda), 3)).toBe('0.044')
    expect(fix(fieldInside(50, MATERIALS.NbTiN.lambda), 3)).toBe('0.819')
    for (const s of ['λ = 16.8 nm', '16.8 nm', '0.051', '5.1% of the field', '33.6 nm', '1.033 times', '1.705 times',
      'λ = 39.0 nm and 0.277', '66.5 nm and 0.472', '0.044 left', '0.819 there', 'about 16 nm', '37 nm for lead', '39 nm for']) has(s)
  })

  it('part 03: 1.764; 0.957 and 0.526; aluminium, niobium and NbTiN gaps; 20 mK factors', () => {
    expect(fix(gapRatio(0.5), 3)).toBe('0.957')
    expect(fix(gapRatio(0.9), 3)).toBe('0.526')
    const al = gap0Ev(MATERIALS.Al.Tc)
    expect(fix(al * 1e6, 1)).toBe('179.4')
    expect(fix(pairBreakingGhz(al), 1)).toBe('86.7')
    expect(fix(gap0Ev(MATERIALS.Nb.Tc) * 1e6, 1)).toBe('1406.0')
    expect(fix(gap0Ev(MATERIALS.Nb.Tc) * 1e3, 3)).toBe('1.406')
    expect(fix(pairBreakingGhz(gap0Ev(MATERIALS.Nb.Tc)), 1)).toBe('679.9')
    expect(fix(gap0Ev(MATERIALS.NbTiN.Tc) * 1e6, 1)).toBe('2128.0')
    expect(fix(pairBreakingGhz(gap0Ev(MATERIALS.NbTiN.Tc)), 1)).toBe('1029.1')
    expect(fix(KB_EV * 0.02 * 1e6, 2)).toBe('1.72')
    expect(fix(al / (KB_EV * 0.02), 1)).toBe('104.1')
    expect(fix(qpFactor(al, 0.02) * 1e46, 1)).toBe('6.4')
    for (const s of ['1.764', '0.957', '0.526', '179.4 µeV', '86.7 GHz', '1406.0 µeV and 679.9 GHz', '2128.0 µeV and 1029.1 GHz',
      '1.406 meV', '1.72 µeV', '104.1', '6.4 × 10⁻⁴⁶']) has(s)
  })

  it('part 04: 2.400, 1.155, 1.732 and 87%; SIS onsets 0.359 and 2.812 mV', () => {
    expect(fix(dosRatio(1.1), 3)).toBe('2.400')
    expect(fix(dosRatio(2), 3)).toBe('1.155')
    expect(fix(nisCurrent(2), 3)).toBe('1.732')
    expect(Math.round((nisCurrent(2) / 2) * 100)).toBe(87)
    expect(fix(Math.sqrt(1.21 - 1), 3)).toBe('0.458')
    expect(fix(sisOnsetMv(gap0Ev(MATERIALS.Al.Tc)), 3)).toBe('0.359')
    expect(fix(sisOnsetMv(gap0Ev(MATERIALS.Nb.Tc)), 3)).toBe('2.812')
    for (const s of ['2.400', '1.155', '1.732, 87%', '0.359 mV', '2.812 mV', '0.458']) has(s)
  })

  it('part 05: κ for four materials, 0.707, Bc2 20.6 T', () => {
    const k = (m) => fix(kappa(MATERIALS[m]), 3)
    expect([k('Al'), k('Pb'), k('Nb')]).toEqual(['0.010', '0.446', '1.026'])
    expect(fix(kappa(MATERIALS.NbTiN), 1)).toBe('62.5')
    expect(fix(hc2(4e-9), 1)).toBe('20.6')
    for (const s of ['κ = 0.010', '0.446', '1.026', '62.5', '0.707', '20.6 T', 'ξ = 1600 nm and λ = 16 nm', 'λ = 250 nm and ξ = 4 nm']) has(s)
  })

  it('part 06: Φ0, vortex densities, spacings and counts, 24,180 vortices, 20.7 µT', () => {
    expect(fix(PHI0 * 1e15, 3)).toBe('2.068')
    expect(fix(vortexDensity(1e-3) * 1e-12, 3)).toBe('0.484')
    expect(fix(vortexSpacing(1e-3) * 1e6, 2)).toBe('1.55')
    expect(vortexLattice(1e-3, 10e-6)).toHaveLength(42)
    expect(Math.round(vortexDensity(1e-3) * 1e-10)).toBe(48)
    expect(fix(vortexSpacing(50e-6) * 1e6, 2)).toBe('6.91')
    expect(vortexLattice(50e-6, 10e-6)).toHaveLength(2)
    expect(fix(vortexSpacing(10e-3) * 1e6, 2)).toBe('0.49')
    expect(vortexLattice(10e-3, 10e-6)).toHaveLength(480)
    expect(fix(vortexDensity(50e-6) * 1e-10, 2)).toBe('2.42')
    expect(Math.round(vortexDensity(50e-6) * 1e-6 / 10) * 10).toBe(24180)
    expect(fix(fieldPerQuantum(1e-10) * 1e6, 1)).toBe('20.7')
    for (const s of ['2.068', '0.484 per µm²', '1.55 µm', '42 lattice sites', 'the 48', '6.91 µm and 2 sites', '0.49 µm and 480',
      '2.42 × 10¹⁰', '0.0242 per µm²', '24,180', '20.7 µT']) has(s)
  })

  it('part 07: 483.6 GHz per mV, 0.283 mV, 4.836 GHz, 20.68 µV, 48,360, RCSJ curves, 10.97 nH, 14.90 GHz, 28.3 nA', () => {
    expect(fix(KJ_GHZ_PER_MV, 1)).toBe('483.6')
    expect(fix(icRnMv(AL_GAP_UEV * 1e-6), 3)).toBe('0.283')
    expect(fix(josephsonGhz(10), 3)).toBe('4.836')
    expect(fix(shapiroSpacingUv(10), 2)).toBe('20.68')
    expect(Math.round(1 / (shapiroSpacingUv(10) * 1e-6) / 10) * 10).toBe(48360)
    expect(fix(overdampedV(1.5), 3)).toBe('1.118')
    expect(fix(overdampedV(2), 3)).toBe('1.732')
    const one = ivCurve({ iac: 1 })
    expect(stepRange(one.up, 1)).toEqual([1, 1.65])
    expect(stepRange(one.up, 2)).toEqual([2.2, 2.35])
    expect(stepRange(ivCurve({ iac: 0.5 }).up, 1)).toEqual([1.25, 1.55])
    const u = ivCurve({ beta: 4 })
    expect([switchCurrent(u.up), retrapCurrent(u.down)]).toEqual([1.05, 0.6])
    expect(fix(josephsonInductance(30e-9) * 1e9, 2)).toBe('10.97')
    expect(fix(ejGhz(30e-9), 2)).toBe('14.90')
    expect(fix(icAmbegaokar(10), 1)).toBe('28.3')
    for (const s of ['483.6 GHz', '0.283 mV', '4.836 GHz', '20.68 µV', '48,360', '1.118 at i = 1.5', '1.732 at i = 2',
      'from i = 1.00 to 1.65', 'from 2.20 to 2.35', 'from 1.25 to 1.55', 'leaves zero at 1.05', 'back at 0.60', '10.97 nH', '14.90 GHz', '28.3 nA']) has(s)
  })

  it('part 08: SQUID and transmon numbers, 2.07 nT, kinetic inductance 9.85 pH', () => {
    expect(fix(tunableF01(20, 0.25, 0), 3)).toBe('6.075')
    expect(fix(tunableF01(20, 0.25, 0.25), 3)).toBe('5.068')
    expect(tunableF01(20, 0.25, 0.5)).toBeNull()
    expect(fix(squidIc(0.5, 0.2), 3)).toBe('0.200')
    expect(fix(tunableF01(20, 0.25, 0.5, 0.2), 3)).toBe('2.578')
    expect(fix(squidIc(0.5, 0.5), 3)).toBe('0.500')
    expect(fix(tunableF01(20, 0.25, 0.5, 0.5), 3)).toBe('4.222')
    expect(fix(fieldPerQuantum(1e-6) * 1e9, 2)).toBe('2.07')
    expect(fix(gap0Ev(14) * 1e3, 3)).toBe('2.128')
    expect(fix(kineticInductance(100, gap0Ev(14)) * 1e12, 2)).toBe('9.85')
    for (const s of ['6.075 GHz', '5.068 GHz', '0.200 and f01 there is 2.578 GHz', '0.500 and 4.222 GHz', '2.07 nT', '2.128 meV',
      '9.85 pH per square', '9.85 nH', '10.97 nH']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[2].answer).toBe(`About ${fix(gap0Ev(9.25) * 1e3, 2)} meV`)
    expect(quiz[3].answer).toBe(`${fix(sisOnsetMv(gap0Ev(MATERIALS.Al.Tc)), 3)} mV`)
    expect(quiz[3].explanation).toContain(`${fix(icRnMv(AL_GAP_UEV * 1e-6), 3)} mV`)
    expect(quiz[4].answer).toBe(kappa(MATERIALS.Pb) < 1 / Math.SQRT2 ? 'Type I' : 'Type II')
    expect(quiz[5].answer).toBe(`${fix(josephsonGhz(20), 2)} GHz`)
    expect(quiz[5].options).toContain(`${fix(josephsonGhz(10), 2)} GHz`)
    expect(squidIc(0.5)).toBeCloseTo(0, 12)
    expect(quiz[6].answer).toBe('Zero')
  })
})
