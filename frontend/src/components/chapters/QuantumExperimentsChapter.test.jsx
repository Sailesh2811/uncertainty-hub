/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Experiments That Show Quantum Nature.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/lab/quantumExperiments.js the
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
import QuantumExperimentsChapter from './QuantumExperimentsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  H, HC_EV_NM, RH, LAMBDA_C_PM, lineFit, xIntercept, zScore, zText, withError, fitDemo,
  photonEv, freqHz, stoppingVoltage, thresholdNm, photoReadings, fitPlanck,
  fhPeaks, fhReadings, fitFranckHertz, HG_EXCITATION_EV, FH_OFFSET_V,
  balmerNm, balmerLimitNm, hydrogenLevelEv, gratingAngleDeg, lambdaFromAngle, balmerReadings, fitRydberg,
  comptonShiftPm, comptonReadings, fitCompton, photonKev, MO_KALPHA_PM,
  absorption, taucReadings, fitTauc, lambdaOfEv, benchSummary,
} from '../../lib/lab/quantumExperiments.js'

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

const LESSON = 'experiments_showing_quantum'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const json = () => JSON.parse(readFileSync(contentPath(), 'utf8'))
const d3 = (v) => v.toFixed(3)

describe('QuantumExperimentsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumExperimentsChapter page={i} />)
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
      const { container, unmount } = render(<QuantumExperimentsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  })

  it('puts the cover on the first page and the exit panel, pointing on to the optical bench, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumExperimentsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumExperimentsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/optical_bench"]')).not.toBeNull()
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
    const j = JSON.parse(raw)
    expect(j.id).toBe(LESSON)
    expect(j.level).toBe('intermediate')
    expect(j.chapter).toMatch(/QuantumExperimentsChapter\.jsx/)
    expect(j.simulation.type).toBe('quantum_experiments_lab')
    expect(j.guided_experiments).toHaveLength(3)
    expect(j.quiz).toHaveLength(7)
    for (const q of j.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(j[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = json().quiz
    expect(q[0].answer).toBe(`${d3(stoppingVoltage(404.656, 2.14))} V`)
    expect(stoppingVoltage(576.96, 2.36)).toBeNull()
    expect(q[1].answer).toMatch(/^No electrons/)
    expect(q[2].answer).toMatch(/^Same slope/)
    expect(q[3].answer).toContain(`${lambdaOfEv(HG_EXCITATION_EV).toFixed(0)} nm`)
    expect(q[4].answer).toBe(`${(13.6 * (0.25 - 1 / 16)).toFixed(2)} eV`)
    expect(q[5].answer).toBe(`${comptonShiftPm(90).toFixed(2)} pm longer`)
    expect(q[6].answer).toContain(`${Math.abs(zScore(1.4, 0.01, 1.424)).toFixed(1)} standard errors low`)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: four readings give 1.94 ± 0.09 and 0.15 ± 0.25; the figure gives 1.83, 1.94, 1.97', () => {
    const f = lineFit([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8])
    expect(f.slope.toFixed(2)).toBe('1.94')
    expect(f.slopeSe.toFixed(2)).toBe('0.09')
    expect(f.intercept.toFixed(2)).toBe('0.15')
    expect(f.interceptSe.toFixed(2)).toBe('0.25')
    expect(9.7 / 5).toBeCloseTo(f.slope, 12)
    expect([5, 10, 20].map((n) => fitDemo(1, n, 9).fit).map((x) => `${x.slope.toFixed(2)} ± ${x.slopeSe.toFixed(2)}`))
      .toEqual(['1.83 ± 0.14', '1.94 ± 0.10', '1.97 ± 0.08'])
    expect(zText(zScore(6.66, 0.1, 6.626))).toBe('0.3')
  })

  it('part 02: caesium threshold 579 nm, 404.7 nm gives 3.064 eV and 0.924 V, 546.1 nm gives 0.130 V', () => {
    expect(thresholdNm(2.14).toFixed(0)).toBe('579')
    expect(HC_EV_NM.toFixed(1)).toBe('1239.8')
    expect(photonEv(404.656).toFixed(3)).toBe('3.064')
    expect(d3(stoppingVoltage(404.656, 2.14))).toBe('0.924')
    expect(photonEv(546.074).toFixed(3)).toBe('2.270')
    expect(d3(stoppingVoltage(546.074, 2.14))).toBe('0.130')
    expect(photonEv(576.96).toFixed(3)).toBe('2.149')
    expect(thresholdNm(4.33).toFixed(0)).toBe('286')
  })

  it('part 03: two lines give h/e = 4.136 × 10⁻¹⁵ and h = 6.626 × 10⁻³⁴; seed 1 gives 6.66 ± 0.10, z 0.3', () => {
    const v1 = stoppingVoltage(365.015, 2.14)
    const v2 = stoppingVoltage(546.074, 2.14)
    expect(d3(v1)).toBe('1.257')
    expect((freqHz(365.015) / 1e14).toFixed(3)).toBe('8.213')
    expect((freqHz(546.074) / 1e14).toFixed(3)).toBe('5.490')
    const slope = (v1 - v2) / (freqHz(365.015) - freqHz(546.074))
    expect((slope * 1e15).toFixed(3)).toBe('4.136')
    expect((slope * 1.602176634e-19 * 1e34).toFixed(3)).toBe('6.626')
    const r = fitPlanck(photoReadings({ metal: 'cs', seed: 1 }))
    expect(photoReadings({ metal: 'cs', seed: 1 }).map((x) => x.vs)).toEqual([1.276, 0.946, 0.704, 0.127, 0.035])
    expect(withError(r.h, r.hSe, { exp: -34, unit: 'J s' })).toBe('(6.66 ± 0.10) × 10⁻³⁴ J s')
    expect(withError(r.phi, r.phiSe, { unit: 'eV' })).toBe('2.14 ± 0.04 eV')
    const na = fitPlanck(photoReadings({ metal: 'na', seed: 1 }))
    expect(na.hSe / r.hSe).toBeGreaterThan(1.8)
    expect(na.hSe / r.hSe).toBeLessThan(2.3)
    expect(H).toBe(6.62607015e-34)
  })

  it('part 04: ideal maxima 6.886, 11.772, 16.658; 253.7 nm; seed 1 gives 4.876 ± 0.007, z −1.5', () => {
    expect([1, 2, 3].map((n) => d3(FH_OFFSET_V + n * HG_EXCITATION_EV))).toEqual(['6.886', '11.772', '16.658'])
    expect((HC_EV_NM / HG_EXCITATION_EV).toFixed(1)).toBe('253.8')
    expect((1239.8 / 4.886).toFixed(1)).toBe('253.7')
    const peaks = fhPeaks(fhReadings({ seed: 1 }))
    expect(peaks.map((p) => p.toFixed(2))).toEqual(['6.93', '11.77', '16.66', '21.52', '26.44'])
    const r = fitFranckHertz(peaks)
    expect(withError(r.e1, r.e1Se, { digits: 3, unit: 'eV' })).toBe('4.876 ± 0.007 eV')
    const z = zScore(r.e1, r.e1Se, HG_EXCITATION_EV)
    expect(zText(z)).toBe('−1.5')
  })

  it('part 05: Hα 656.47 nm, 1.889 eV, 23.20°, measured 656.6 nm; Hβ 2.55 eV, 486.3 nm; limit 364.7 nm', () => {
    expect(balmerNm(3).toFixed(2)).toBe('656.47')
    expect((hydrogenLevelEv(3) - hydrogenLevelEv(2)).toFixed(3)).toBe('1.889')
    expect((13.6 * (0.25 - 1 / 9)).toFixed(3)).toBe('1.889')
    expect(gratingAngleDeg(balmerNm(3), 600).toFixed(2)).toBe('23.20')
    expect((1e6 / 600).toFixed(1)).toBe('1666.7')
    expect(lambdaFromAngle(23.2, 600).toFixed(1)).toBe('656.6')
    expect((RH / 1e7).toFixed(5)).toBe('1.09678')
    expect((RH * (0.25 - 1 / 9) / 1e6).toFixed(4)).toBe('1.5233')
    expect(balmerNm(4).toFixed(1)).toBe('486.3')
    expect(balmerLimitNm().toFixed(1)).toBe('364.7')
    const r6 = fitRydberg(balmerReadings({ linesPerMm: 600, seed: 1 }))
    const r12 = fitRydberg(balmerReadings({ linesPerMm: 1200, seed: 1 }))
    expect(withError(r6.r, r6.rSe, { exp: 7, digits: 4, unit: 'per m' })).toBe('(1.0990 ± 0.0025) × 10⁷ per m')
    expect(withError(r12.r, r12.rSe, { exp: 7, digits: 4, unit: 'per m' })).toBe('(1.0977 ± 0.0010) × 10⁷ per m')
    expect(gratingAngleDeg(balmerNm(3), 1200) / gratingAngleDeg(balmerNm(3), 600)).toBeGreaterThan(2)
  })

  it('part 06: 2.426 pm, 73.50 pm, 17.45 to 16.87 keV, 0.58 keV, 4.853 pm; seed 1 2.373 ± 0.027, seed 3 2.402 ± 0.035', () => {
    expect(LAMBDA_C_PM.toFixed(3)).toBe('2.426')
    expect((MO_KALPHA_PM + comptonShiftPm(90)).toFixed(2)).toBe('73.50')
    expect(photonKev(MO_KALPHA_PM).toFixed(2)).toBe('17.45')
    expect(photonKev(MO_KALPHA_PM + comptonShiftPm(90)).toFixed(2)).toBe('16.87')
    expect((photonKev(MO_KALPHA_PM) - photonKev(MO_KALPHA_PM + comptonShiftPm(90))).toFixed(2)).toBe('0.58')
    expect(comptonShiftPm(180).toFixed(3)).toBe('4.853')
    const r1 = fitCompton(comptonReadings({ seed: 1 }))
    expect(withError(r1.lambdaC, r1.lambdaCSe, { digits: 3, unit: 'pm' })).toBe('2.373 ± 0.027 pm')
    expect(zText(zScore(r1.lambdaC, r1.lambdaCSe, LAMBDA_C_PM))).toBe('−2.0')
    const r3 = fitCompton(comptonReadings({ seed: 3 }))
    expect(withError(r3.lambdaC, r3.lambdaCSe, { digits: 3, unit: 'pm' })).toBe('2.402 ± 0.035 pm')
    expect(zText(zScore(r3.lambdaC, r3.lambdaCSe, LAMBDA_C_PM))).toBe('−0.7')
  })

  it('part 07: (αE)² 1.125 and 2.250, slope 22.5, gap 1.424, edge 870.7 nm; seed 1 1.431 ± 0.007 from 17 readings', () => {
    const y1 = (absorption(1.474, 1.424) * 1.474) ** 2
    const y2 = (absorption(1.524, 1.424) * 1.524) ** 2
    expect(d3(y1)).toBe('1.125')
    expect(d3(y2)).toBe('2.250')
    const f = lineFit([1.474, 1.524], [y1, y2])
    expect(f.slope.toFixed(1)).toBe('22.5')
    expect(d3(xIntercept(f).x0)).toBe('1.424')
    expect(lambdaOfEv(1.424).toFixed(1)).toBe('870.7')
    expect((1239.8 / 700).toFixed(2)).toBe('1.77')
    const g = fitTauc(taucReadings({ material: 'gaas', seed: 1 }))
    expect(g.points).toBe(17)
    expect(withError(g.eg, g.egSe, { digits: 3, unit: 'eV' })).toBe('1.431 ± 0.007 eV')
  })

  it('part 08: the five seed 1 runs sit at 0.3, −1.5, 0.9, −2.0 and 1.0', () => {
    const rows = benchSummary(1)
    expect(rows.map((r) => zText(r.z))).toEqual(['0.3', '−1.5', '0.9', '−2.0', '1.0'])
    expect(rows.filter((r) => Math.abs(r.z) < 1).map((r) => r.key)).toEqual(['photo', 'balmer', 'gap'])
    expect(Math.abs(rows[3].z)).toBeGreaterThan(2)
    expect(Math.abs(rows[3].z)).toBeLessThan(2.05)
  })
})
