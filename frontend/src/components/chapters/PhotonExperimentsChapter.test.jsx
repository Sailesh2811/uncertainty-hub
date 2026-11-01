/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Single and Entangled Photon Experiments.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/lab/photons.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhotonExperimentsChapter from './PhotonExperimentsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  SOURCE, heraldingRates, heraldingCounts, pumpForCar, grangier, grangierCounts, sigmaFromFilter, dipWidthUm,
  overlapFromAngle, homScan, HOM, bellTest, sOfVisibility, apparentVisibility, BELL, bellFidelity, tomographyRun,
  LINEAR_CNOT_SUCCESS, cnotRate, qrngP1, minEntropy, qrngRun, hwpError, bb84Run, bb84Expected, qberLimit,
} from '../../lib/lab/photons.js'
import { C_LIGHT } from '../../lib/optics/coherence.js'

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

const LESSON = 'photon_experiments_lab'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)
const commas = (n) => Math.round(n).toLocaleString('en-US')

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<PhotonExperimentsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE_TEXT = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'PhotonExperimentsChapter.jsx'), 'utf8')
const JSON_RAW = readFileSync(contentPath(), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE_TEXT}`).toContain(s)

describe('PhotonExperimentsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhotonExperimentsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 60000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhotonExperimentsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 60000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PhotonExperimentsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['states_of_light', 'identical_particles', 'bell_inequalities', 'optical_bench', 'polarisation_optics_and_detectors', 'quantum_key_distribution']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<PhotonExperimentsChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['photonic_computing', 'qkd_in_practice']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  }, 30000)

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
    for (const id of declared) expect(SOURCE_TEXT).toContain(`id="${id}"`)
  })

  it('keeps the JSON to what the practice page needs', () => {
    expect(JSON_RAW).not.toContain('—')
    expect(JSON_RAW).not.toContain('–')
    const json = JSON.parse(JSON_RAW)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('hardware')
    expect(json.chapter).toMatch(/PhotonExperimentsChapter\.jsx/)
    expect(json.simulation.type).toBe('photon_bench_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: Poisson errors and accidentals', () => {
    expect([1 / Math.sqrt(1e4), 1 / Math.sqrt(100)]).toEqual([0.01, 0.1])
    expect(2.5e5 * 2.0e5 * 2e-9).toBeCloseTo(100, 9)
    expect(Math.round(Math.sqrt(1000))).toBe(32)
    expect([Math.sqrt(400), 20 / 400]).toEqual([20, 0.05])
    expect(SOURCE.tau).toBe(2e-9)
    for (const s of ['τ = 2 ns', 'known to 1%', 'only to 10%', '= 100 per second', '1000 ± 32', '40 ± 2 per second']) has(s)
  })

  it('part 02: the heralded source and its calibration', () => {
    expect([SOURCE.brightness, SOURCE.etaH, SOURCE.etaI]).toEqual([1e5, 0.25, 0.2])
    expect(heraldingRates(10).R).toBe(1e6)
    const c = heraldingCounts(10)
    expect([commas(c.n1), commas(c.n2), commas(c.nc), fix(c.acc, 1), commas(c.trueC), fix(c.car, 0)])
      .toEqual(['250,921', '200,963', '50,047', '100.9', '49,946', '495'])
    expect([fix(c.etaH, 3), fix(c.etaI, 3), fix(c.Rest / 1e6, 2)]).toEqual(['0.249', '0.199', '1.01'])
    expect([fix(heraldingRates(10).car, 0), fix(heraldingCounts(100).car, 0)]).toEqual(['498', '50'])
    expect(Math.round(heraldingRates(10).car / 100) * 100).toBe(500)
    expect(fix(heraldingRates(10).multiPair * 1e6, 2)).toBe('2.00')
    expect(pumpForCar(100)).toBeCloseTo(50, 9)
    const r10 = heraldingRates(10)
    const r100 = heraldingRates(100)
    expect(Math.round(r10.trueC / 1e3) * 1e3).toBe(50000)
    expect(Math.round(r100.trueC / 1e4) * 1e4).toBe(500000)
    expect(Math.round(r10.acc)).toBe(100)
    expect(Math.round(r100.acc / 1e3) * 1e3).toBe(10000)
    for (const s of ['R = 10', 'η<sub>H</sub> = 0.25', 'N1 = 250,921, N2 = 200,963', 'Nc = 50,047, with 100.9 accidentals', 'CAR of about 500',
      '2.00 × 10', '250,921 × 200,963 × 2 × 10⁻⁹ = 100.9', '50,047 − 100.9 = 49,946. CAR = 49,946 / 100.9 = 495',
      '49,946 / 200,963 = 0.249', '49,946 / 250,921 = 0.199', '1.01 × 10⁶ per second', '50 mW or below', 'from about 500 to 50']) has(s)
  })

  it('part 03: Grangier', () => {
    const c = grangierCounts(10)
    expect([commas(c.nh), commas(c.nha), commas(c.nhb), c.nhab]).toEqual(['2,505,901', '250,896', '250,310', 86])
    expect([fix(c.alpha, 4), fix(c.sigma, 4), fix(c.sigma / c.alpha, 3)]).toEqual(['0.0034', '0.0004', '0.108'])
    expect(c.below).toBeGreaterThan(2600)
    expect([fix(grangier(10).alpha, 5), fix(grangier(100).alpha, 4)]).toEqual(['0.00352', '0.0342'])
    expect(fix(grangier(10).alpha / grangier(10).mu, 1)).toBe('1.8')
    expect(fix(grangier(100).alpha / grangier(100).mu, 1)).toBe('1.7')
    for (const s of ['2,505,901 heralds', '250,896 and 250,310', 'only 86 of both', 'α = 0.0034 ± 0.0004', 'more than 2,600 standard errors',
      '0.00352 at 10 mW', '0.0342 at 100 mW', 'about 1.7 times', '≈ 0.108', 'about 2,700 standard errors']) has(s)
  })

  it('part 04: the HOM dip', () => {
    const dNu = (C_LIGHT * 3e-9) / (810e-9) ** 2
    expect(fix(dNu / 1e12, 2)).toBe('1.37')
    expect(fix(sigmaFromFilter(3e-9) * 1e15, 0)).toBe('137')
    expect(fix(4 * Math.sqrt(Math.LN2) * sigmaFromFilter(3e-9) * 1e15, 0)).toBe('455')
    expect([fix(dipWidthUm(3e-9), 1), fix(dipWidthUm(10e-9), 1)]).toEqual(['136.5', '40.9'])
    const s = homScan()
    expect([commas(s.base), s.min, fix(s.visibility, 3), fix(s.width, 1)]).toEqual(['20,202', 52, '0.997', '137.5'])
    expect(HOM.acc).toBe(5)
    expect([fix(homScan({ dLambda: 10e-9 }).width, 1), fix(homScan({ dLambda: 1e-9 }).width, 1)]).toEqual(['41.4', '412.6'])
    expect([fix(homScan({ thetaDeg: 20 }).visibility, 3), fix(overlapFromAngle(20), 3), fix(homScan({ thetaDeg: 45 }).visibility, 3)])
      .toEqual(['0.881', '0.883', '0.501'])
    expect(fix(dipWidthUm(3e-9) / dipWidthUm(10e-9), 1)).toBe('3.3')
    for (const s of ['baseline of 20,202', 'minimum of 52, so V = 0.997', '5 per second', '1.37 × 10¹² Hz', '= 137 fs', '= 455 fs', '136.5 µm',
      '137.5 µm', '41.4 µm', '412.6 µm', 'visibility 0.881', 'cos²20° = 0.883', 'V = 0.501', '40.9 µm expected', 'about 3.3 times']) has(s)
  })

  it('part 05: the Bell test', () => {
    expect([fix(sOfVisibility(1), 3), fix(sOfVisibility(0.95), 3), fix(1 / Math.SQRT2, 3), fix(sOfVisibility(0.7), 2)]).toEqual(['2.828', '2.687', '0.707', '1.98'])
    expect([BELL.pairs, BELL.T]).toEqual([4000, 10])
    const b = bellTest({ V: 0.95 })
    expect([fix(b.raw.value, 3), fix(b.raw.sigma, 3), fix(b.raw.sigmas, 1)]).toEqual(['2.675', '0.007', '90.8'])
    expect(b.runs[0].counts).toEqual([16842, 3347, 3280, 16694])
    expect(b.raw.E.map((e) => fix(Math.abs(e), 4))).toEqual(['0.6700', '0.6632', '0.6688', '0.6734'])
    expect(fix(0.95 * Math.SQRT1_2, 4)).toBe('0.6718')
    const w = bellTest({ V: 0.7 })
    expect([fix(w.raw.value, 3), fix(w.raw.sigma, 3)]).toEqual(['1.966', '0.009'])
    const n = bellTest({ V: 0.95, acc: 300 })
    expect([fix(n.raw.value, 3), fix(n.raw.sigma, 3), fix(n.corrected.value, 3), fix(n.corrected.sigma, 3)]).toEqual(['2.055', '0.008', '2.672', '0.010'])
    expect(fix(apparentVisibility(0.95, 300), 3)).toBe('0.731')
    const m = bellTest({ V: 0.75, acc: 100 })
    expect([fix(m.raw.value, 3), fix(m.corrected.value, 3)]).toEqual(['1.915', '2.107'])
    for (const s of ['2√2 ≈ 2.828', '1/√2 ≈ 0.707', '4,000 pairs', 'S = 2.675 ± 0.007, against 2.687 expected', '90.8 standard errors', '1.966 ± 0.009',
      'S = 2.055 ± 0.008 raw', '2.672 ± 0.010', 'N++ = 16,842, N+− = 3,347, N−+ = 3,280, N−− = 16,694', '= 40,163', '= 26,909', 'E = 26,909 / 40,163 = 0.6700',
      '0.95 × 0.7071 = 0.6718', '−0.6632, 0.6688 and 0.6734', 'S = 0.6700 + 0.6632 + 0.6688 + 0.6734 = 2.675', '1.97 at V = 0.70',
      '1.915 raw and 2.107 subtracted']) has(s)
  })

  it('part 06: tomography', () => {
    expect(fix(bellFidelity(0.95), 4)).toBe('0.9625')
    const t = tomographyRun({ V: 0.95, shots: 200 })
    expect([fix(t.linear.fidelity, 4), fix(t.linear.minEigen, 4), fix(t.closest.fidelity, 4), fix(t.mle.fidelity, 4)])
      .toEqual(['0.9675', '-0.0244', '0.9535', '0.9660'])
    expect(fix(tomographyRun({ V: 0.95, shots: 50 }).linear.minEigen, 4)).toBe('-0.1229')
    expect(fix(tomographyRun({ V: 0.95, shots: 1000 }).linear.minEigen, 4)).toBe('-0.0076')
    expect(fix(tomographyRun({ V: 1, shots: 1000 }).linear.minEigen, 4)).toBe('-0.0204')
    expect(9 * 200).toBe(1800)
    for (const s of ['(1 + 3V)/4 = 0.9625', '1,800 in all', 'fidelity of 0.9675', 'smallest eigenvalue of −0.0244','gives 0.9535', '0.9660, and every eigenvalue',
      '−0.1229', '−0.0076', '(−0.0204)']) has(s)
  })

  it('part 07: optical gates', () => {
    expect(fix(LINEAR_CNOT_SUCCESS * 100, 1)).toBe('11.1')
    expect(cnotRate(9000)).toBeCloseTo(1000, 9)
    expect(cnotRate(900)).toBeCloseTo(100, 9)
    for (const s of ['1/9 = 11.1%', '9,000 pairs per second', '1,000 successful gates', 'other 8,000', '900 × 1/9 = 100']) has(s)
  })

  it('part 08: the random number generator', () => {
    expect(fix(qrngP1({ t: 0.55 }), 2)).toBe('0.45')
    expect(fix(minEntropy(0.45), 4)).toBe('0.8625')
    expect(fix(qrngP1({ etaB: 0.5 }), 4)).toBe('0.4545')
    const q = qrngRun({ t: 0.55 })
    expect([commas(q.vnLength), fix(q.vnFraction, 4), commas(q.toeplitz)]).toEqual(['4,934', '0.4964', '17,183'])
    expect([commas(20000 * 0.8625), fix(2 * Math.log2(1e10), 1), commas(qrngRun().toeplitz)]).toEqual(['17,250', '66.4', '19,933'])
    for (const s of ['P(1) = 0.45', 'probability 0.55', '0.8625 here', 'keeps 4,934', 'fraction 0.4964', '17,183 bits', '17,250 − 66.4', 'keeps 19,933', '= 0.4545']) has(s)
  })

  it('part 09: BB84 on the bench', () => {
    expect(fix(bb84Expected().Q, 4)).toBe('0.0952')
    const r2 = bb84Run({ thetaDeg: 2 })
    expect([commas(r2.clicks), commas(r2.sifted), r2.errors, fix(r2.qber * 100, 2), commas(r2.secret)]).toEqual(['19,161', '9,658', 47, '0.49', '8,731'])
    expect([fix(hwpError(2) * 100, 2), fix(bb84Run({ thetaDeg: 5 }).qber * 100, 2), commas(bb84Run({ thetaDeg: 5 }).secret), fix(bb84Run({ thetaDeg: 10 }).qber * 100, 2)])
      .toEqual(['0.49', '3.01', '5,589', '11.69'])
    expect(bb84Run({ thetaDeg: 10 }).secret).toBe(0)
    expect(fix(bb84Run({ f: 1 }).qber * 100, 2)).toBe('24.98')
    expect([fix(qberLimit() * 100, 2), fix(qberLimit(1) * 100, 0)]).toEqual(['9.81', '11'])
    const s2t = Math.sqrt(qberLimit())
    expect([fix(s2t, 3), fix((Math.asin(s2t) * 180) / Math.PI, 1), fix((Math.asin(s2t) * 90) / Math.PI, 1)]).toEqual(['0.313', '18.3', '9.1'])
    for (const s of ['19,161 click', '9,658 are sifted', '0.49%: 47 errors', '3.01%', '11.69%', 'E = 9.81%', '8,731 secret bits', 'leaves 5,589',
      'gives 24.98%', 'about 0.005%', 'θ = 9.1°']) has(s)
  })

  it('the recap and the quiz quote the same numbers', () => {
    for (const s of ['CAR 495 at 10 mW, 50 at 100 mW', '0.249 and 0.199', 'α = 0.0034 ± 0.0004', '137.5 µm measured, 136.5 µm expected',
      'S = 2.675 ± 0.007', '2.672 down to 2.055', 'smallest eigenvalue −0.0244', '17,183 Toeplitz bits', '8,731 secret bits from 9,658']) has(s)
    // Quiz numbers.
    expect(1e5 * 1e5 * 1e-9).toBeCloseTo(10, 9)
    expect(fix(overlapFromAngle(30), 2)).toBe('0.75')
    expect(fix(hwpError(5), 3)).toBe('0.030')
    expect(fix(Math.sin((5 * Math.PI) / 180) ** 2 * 100, 1)).toBe('0.8')
    for (const s of ['= 10 per second', 'cos²30° = 0.75', 'sin²10° = 0.030', 'gives 0.8%', '1.966 ± 0.009', '1/√2 = 0.707', '1.980']) expect(JSON_RAW).toContain(s)
  })
})
