/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at RF, IQ and Noise Measurements.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/lab/rf.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RfNoiseLabChapter from './RfNoiseLabChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  PLAN, sidebands, sidebandPowers, imageRejectionDb, gainFromDb, irrSmallDb, corrected, calibrate, BENCH_MIXER,
  adcRecord, demodulate, demodNoise,
  iqPoints, separationOf, sigmaAt, overlapError, assignment, bestIntegration, shots,
  thermalDbmPerHz, johnsonDensityNv, johnsonVrms, noiseFigureDb, benchTrace, welch, lowBandExcess, spectrumSlope, cornerExcess,
  driftTrace, allanCurve, allanSlope, crossCorrelate, crossStderr, samplesFor, coherence, coherenceTimeNs, quantisation, fpgaLoad,
} from '../../lib/lab/rf.js'
import { bestAveraging } from '../../lib/toolkit/statisticsNoise.js'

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

const LESSON = 'rf_and_noise_lab'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'hardware', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<RfNoiseLabChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'RfNoiseLabChapter.jsx'), 'utf8')
const JSON_RAW = readFileSync(contentPath(), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)

describe('RfNoiseLabChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<RfNoiseLabChapter page={i} />)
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
      const { container, unmount } = render(<RfNoiseLabChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6])
  }, 60000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<RfNoiseLabChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['electronics_for_quantum', 'classical_sensing_and_noise', 'pulse_level_control']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<RfNoiseLabChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    expect(last.container.querySelector('a[href="/lesson/photon_experiments_lab"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(11)
  })

  it('keeps the JSON to what the practice page needs', () => {
    expect(JSON_RAW).not.toContain('—')
    expect(JSON_RAW).not.toContain('–')
    const json = JSON.parse(JSON_RAW)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('hardware')
    expect(json.chapter).toMatch(/RfNoiseLabChapter\.jsx/)
    expect(json.simulation.type).toBe('rf_bench_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: I = 0.866, Q = 0.500 is A = 1 at 30°', () => {
    expect(fix(Math.hypot(0.866, 0.5), 3)).toBe('1.000')
    expect(fix((Math.atan2(0.5, 0.866) * 180) / Math.PI, 1)).toBe('30.0')
    for (const s of ['I = 0.866 and Q = 0.500 give A = 1 and φ = 30°', 'A = 1 and φ = 90°']) has(s)
  })

  it('part 02: the single sideband at 6.0 GHz, the image at 5.8 GHz', () => {
    const up = sidebands(PLAN, 1)
    expect([fix(up.wanted, 1), fix(up.image, 1)]).toEqual(['6.0', '5.8'])
    expect(fix(PLAN.loGHz - 0.15, 2)).toBe('5.75')
    for (const s of ['LO at 5.9 GHz', 'IF at 100 MHz that is 6.0 GHz', 'LO − IF, 5.8 GHz', '5.9 − 0.15 = 5.75 GHz']) has(s)
  })

  it('part 03: the image rejection of the bench mixer and its correction', () => {
    const g = gainFromDb(BENCH_MIXER.gDb)
    expect(fix(g, 4)).toBe('1.0593')
    expect(fix(1 / g, 4)).toBe('0.9441')
    expect(fix(Math.cos((4 * Math.PI) / 180), 5)).toBe('0.99756')
    const p = sidebandPowers(g, 4)
    expect([fix(p.wanted * 4, 3), fix(p.image * 4, 5), fix(p.wanted / p.image, 0)]).toEqual(['4.235', '0.00867', '488'])
    expect(fix(g * g, 5)).toBe('1.12202')
    expect(fix(2 * g * Math.cos((4 * Math.PI) / 180), 5)).toBe('2.11335')
    expect([fix(imageRejectionDb(g, 4), 1), fix(imageRejectionDb(g, 0), 1), fix(imageRejectionDb(1, 4), 1)]).toEqual(['26.9', '30.8', '29.1'])
    expect([fix(irrSmallDb(1.01, 0), 1), fix((0.01 * 180) / Math.PI, 2)]).toEqual(['46.0', '0.57'])
    const best = calibrate(g, 4)
    expect([fix(best.cg, 2), fix(best.cPhi, 1), fix(best.irrDb, 1)]).toEqual(['0.94', '-4.0', '53.3'])
    expect(fix(corrected(g, 4, 0.95, -4).irrDb, 1)).toBe('50.1')
    expect(fix(corrected(g, 4, 1 / g, -3.5).irrDb, 1)).toBe('47.2')
    expect(fix(irrSmallDb(1, 0.5), 1)).toBe('47.2')
    const d = (0.5 * Math.PI) / 180
    expect([fix(d, 5), fix(d * d * 1e5, 1), fix(4 / (d * d) / 1000, 1)]).toEqual(['0.00873', '7.6', '52.5'])
    expect(fix(10 ** (imageRejectionDb(g, 4) / 20), 0)).toBe('22')
    expect(fix((1 - g * 0.94) * 100, 1)).toBe('0.4')
    for (const s of ['0.5 dB of gain imbalance (g = 1.0593) and 4°', '26.9 dB', 'gain alone gives 30.8 dB, the phase alone 29.1 dB',
      'either alone gives 46.0 dB', '0.01 rad (0.57°)', 'c = 1/g = 0.9441', 'c = 0.94, shift −4.0°, at 53.3 dB',
      '= 4.235', '0.00867', 'IRR = 4.235/0.00867 = 488', 'c = 0.95: 50.1 dB', 'about 47.2 dB', '7.6 × 10⁻⁵', '52,500',
      'about 22 times weaker', '0.4% gain error', '1 + 2.11335 + 1.12202 = 4.235', '1 − 2.11335 + 1.12202 = 0.00867', '2 × 1.0593 × 0.99756']) has(s)
  })

  it('part 04: demodulation and its noise', () => {
    const clean = demodulate(adcRecord({ n: 1000, sigma: 0 }))
    expect([fix(clean.I, 4), fix(clean.Q, 4)]).toEqual(['0.8660', '0.5000'])
    expect([100, 1000, 10000].map((n) => fix(demodNoise(1, n), 4))).toEqual(['0.1414', '0.0447', '0.0141'])
    const noisy = demodulate(adcRecord({ n: 1000, sigma: 1, seed: 1 }))
    expect([fix(noisy.amp, 3), fix(noisy.phiDeg, 1)]).toEqual(['1.005', '33.8'])
    expect(fix((demodNoise(1, 1000) * 180) / Math.PI, 1)).toBe('2.6')
    expect(fix(demodNoise(1, 2000), 4)).toBe('0.0316')
    expect(fpgaLoad(1).samplesPerMicrosecond).toBe(1000)
    for (const s of ['I = 0.8660,', 'Q = 0.5000 exactly', '0.1414 at n = 100, 0.0447 at 1000 and 0.0141 at', '10,000',
      '1 × √(2/1000) = 0.0447', 'A = 1.005 and φ = 33.8°', 'about 0.0447/A rad, 2.6°', '4.5% in amplitude', '1000 samples per microsecond', '1 × √(2/2000) = 0.0316']) has(s)
  })

  it('part 05: the two points in the IQ plane', () => {
    const p = iqPoints()
    expect(fix(p.chi, 3)).toBe('0.653')
    expect([...p.p0, ...p.p1].map((v) => fix(v, 3))).toEqual(['0.369', '-0.483', '0.369', '0.483'])
    expect(fix(p.separation, 3)).toBe('0.965')
    expect([fix(separationOf(0.653), 3), fix(2 * 0.653, 3), fix(1 + 0.653 ** 2, 3)]).toEqual(['0.916', '1.306', '1.426'])
    const s05 = shots(0.5)
    const s1 = shots(1)
    const s2 = shots(2)
    expect([s05.wrong0, s05.wrong1, s1.wrong0, s1.wrong1, s2.wrong0, s2.wrong1]).toEqual([78, 88, 30, 33, 5, 16])
    for (const s of ['χ = 0.653 MHz', '(0.369, −0.483) for state 0 and (0.369, 0.483) for', 'a distance 0.965 apart', 'σ = 0.25 after 1 µs',
      '(78 and 88 shots on the wrong side)', '30 and 33 (fidelity 96.85%)', 'at 2 µs, 5 and 16', '1.306/1.426 = 0.916']) has(s)
  })

  it('part 06: fidelity against integration time', () => {
    expect(fix(0.965 / (2 * Math.SQRT2 * sigmaAt(1)), 3)).toBe('1.365')
    expect(fix(overlapError(iqPoints().separation, sigmaAt(1)) * 100, 2)).toBe('2.68')
    expect(fix((1 - Math.exp(-1 / 50)) * 100, 2)).toBe('1.98')
    expect(fix(Math.exp(-1 / 50), 3)).toBe('0.980')
    const at = (t, T1 = 50) => assignment(t, { t1Us: T1 })
    expect(fix(at(1).p01 * 100, 2)).toBe('3.61')
    expect([0.5, 1, 2, 4, 8].map((t) => fix(at(t).fidelity * 100, 2))).toEqual(['91.18', '96.85', '98.71', '98.07', '96.30'])
    const b = bestIntegration()
    const b2 = bestIntegration({ t1Us: 200 })
    expect([fix(b.tauUs, 2), fix(b.fidelity * 100, 2), fix(b2.tauUs, 2), fix(b2.fidelity * 100, 2)]).toEqual(['2.14', '98.72', '2.80', '99.59'])
    expect(fix(shots(1).fidelity * 100, 2)).toBe('96.85')
    for (const s of ['ε = 2.68%', 'misread 3.61% of the time', '91.18% at 0.5 µs, 96.85% at 1 µs, 98.71% at 2 µs', '98.07% at 4 µs and 96.30% at 8 µs',
      'The best is 98.72% at 2.14 µs', '99.59% at', '2.80 µs', 'D/(2√2 σ) = 1.365', '1.98%', '0.99%', '2.68% × 0.980 + 0.99% = 3.61%',
      '(2.68% + 3.61%)/2 = 96.85%', 'raises F to 98.71%']) has(s)
  })

  it('part 07: the thermal floor, Welch averaging and 1/f noise', () => {
    expect([300, 290, 4].map((t) => fix(thermalDbmPerHz(t), 1))).toEqual(['-173.8', '-174.0', '-192.6'])
    expect([fix(johnsonDensityNv(300), 3), fix(johnsonDensityNv(4), 3), fix(johnsonVrms(300, 50, 1e6) * 1e6, 3)]).toEqual(['0.910', '0.105', '0.910'])
    expect(fix(noiseFigureDb(4), 3)).toBe('0.059')
    const tr = benchTrace()
    expect([1, 4, 16, 64].map((s) => fix(welch(tr, s).scatter, 2))).toEqual(['1.00', '0.49', '0.23', '0.14'])
    expect(fix(1e3 / 256, 1)).toBe('3.9')
    expect([fix(cornerExcess(100, 1e4), 0), fix(cornerExcess(5e7, 1e4), 4)]).toEqual(['101', '1.0002'])
    const white = welch(tr, 16)
    const flick = welch(benchTrace({ flicker: 1 }), 16)
    expect([fix(lowBandExcess(flick), 2), fix(spectrumSlope(flick, 0.001, 0.01), 2), fix(lowBandExcess(white), 2), fix(spectrumSlope(white, 0.001, 0.01), 2)])
      .toEqual(['9.04', '-0.64', '0.86', '0.10'])
    expect(fix(10 * Math.log10(300 / 4), 1)).toBe('18.8')
    expect([fix(thermalDbmPerHz(8), 1), fix(thermalDbmPerHz(8) + 60, 1), fix(-120 - (thermalDbmPerHz(8) + 60), 1)]).toEqual(['-189.6', '-129.6', '9.6'])
    expect([fix(thermalDbmPerHz(294), 1), fix(thermalDbmPerHz(294) + 60, 1), fix(-120 - (thermalDbmPerHz(294) + 60), 1)]).toEqual(['-173.9', '-113.9', '-6.1'])
    expect([fix(10 * Math.log10(294 / 8), 1), fix(294 / 8, 0)]).toEqual(['15.7', '37'])
    for (const s of ['−173.8 dBm/Hz at 300 K, −174.0 at 290 K', '−192.6 at 4 K', '0.910 nV/√Hz at 300 K, 0.105 at 4 K', '0.910 µV rms over 1 MHz',
      'noise figure of only 0.059 dB', '1.00, 0.49, 0.23', 'and 0.14 for 1, 4, 16 and 64 segments', 'about 4 kHz', '101 times the floor',
      '1.0002 times the floor', '9.04 times the floor', 'slope of −0.64', '0.86 and 0.10', '= 18.8 dB', 'kT is −189.6 dBm/Hz', '−129.6 dBm of noise', 'SNR = −120 − (−129.6) = 9.6 dB', '−173.9 dBm/Hz, −113.9 dBm in 1 MHz, SNR −6.1 dB', 'about 37 times longer', '15.7 dB lost']) has(s)
  })

  it('part 08: the Allan deviation of the drifting frequency', () => {
    const cur = allanCurve(driftTrace())
    const at = (tau) => cur.find((c) => c.tau === tau).adev
    expect([fix(at(1), 3), fix(at(64), 3), fix(at(512), 3)]).toEqual(['0.989', '0.143', '0.301'])
    expect([fix(allanSlope(cur, 1, 16), 2), fix(allanSlope(cur, 128, 512), 2)]).toEqual(['-0.49', '0.40'])
    expect(fix(bestAveraging(1, 0.02), 1)).toBe('86.6')
    expect(fix(bestAveraging(1, 0.04), 1)).toBe('43.3')
    for (const s of ['0.989 Hz at 1 s', 'slope −0.49 to 16 s', '0.143 Hz at', '64 s', 'slope +0.40 out to 512 s', '0.301', '√3·w/r = 86.6 s',
      '√3 × 1/0.02 = 86.6 s', 'its minimum, 0.143 Hz, at 64 s', '√3 × 1/0.04 = 43.3 s']) has(s)
  })

  it('part 09: cross-correlation finds a signal 20 dB under the noise', () => {
    const at = (n) => crossCorrelate({ n })
    expect(fix(10 * Math.log10(1 / 0.01), 0)).toBe('20')
    expect(fix(at(1e6).auto, 3)).toBe('1.011')
    const pairs = [1e3, 1e4, 1e5, 1e6].map((n) => `${fix(at(n).cross, 4)} ± ${fix(crossStderr(n), 4)}`)
    expect(pairs).toEqual(['-0.0523 ± 0.0319', '0.0139 ± 0.0101', '0.0117 ± 0.0032', '0.0098 ± 0.0010'])
    expect([samplesFor(1), samplesFor(5)]).toEqual([10202, 255050])
    expect(samplesFor(5, 0.001, 1)).toBe(25050050)
    expect(fix(25050050 / 1e9 * 1e3, 0)).toBe('25')
    for (const s of ['reads 1.011', '−0.0523 ± 0.0319 from 1000 samples', '0.0139 ± 0.0101 from 10,000, 0.0117 ± 0.0032 from 100,000',
      '0.0098 ± 0.0010 from a million', '255,050 samples', '10,202', '25,050,050', '2.5 × 10⁷', 'that is 25 ms']) has(s)
  })

  it('part 10: coherence by digital correlation, and the FPGA numbers', () => {
    const c = coherence()
    expect(c.slice(1).map((x) => `${fix(x.measured, 3)}/${fix(x.theory, 3)}`)).toEqual(['0.731/0.730', '0.364/0.366', '0.128/0.134'])
    expect(fix(coherenceTimeNs(1), 0)).toBe('318')
    expect(fix(Math.exp(-1), 3)).toBe('0.368')
    expect(fix(1e3 / (Math.PI * 100), 1)).toBe('3.2')
    expect(fpgaLoad(8).samplesPerSecond).toBe(8e9)
    expect([fix(quantisation(12).sineSnrDb, 1), fix(quantisation(14).sineSnrDb, 1)]).toEqual(['74.0', '86.0'])
    for (const s of ['0.731 at 100 ns', '(theory 0.730), 0.364 at 320 ns (0.366) and 0.128 at 640 ns', '(0.134)', 'coherence time is 318 ns',
      '3.2 ms', '74.0 dB', '86.0 dB', 'e to the −1 = 0.368']) has(s)
  })

  it('the quiz quotes the same numbers', () => {
    for (const s of ['26.9 dB', '2.14 µs, 98.72%', '2.80 µs, 99.59%', '46.0 dB', '−173.8 dBm/Hz', '−192.6 dBm/Hz', '0.0447', '96.30%',
      '86.6 s', '4.14 × 10⁻²¹ W', '0.0316']) expect(JSON_RAW).toContain(s)
    expect(fix(demodNoise(1, 2000), 4)).toBe('0.0316')
    expect(fix(1.380649e-23 * 300 * 1e21, 2)).toBe('4.14')
  })
})
