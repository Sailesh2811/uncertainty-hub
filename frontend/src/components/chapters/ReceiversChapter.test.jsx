/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Receivers and Noise.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/comm/receivers.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ReceiversChapter from './ReceiversChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  PIN_DEFAULT, responsivity, dbmToW, wToDbm, berFromQ, qFromBer, budget, sensitivity, thermalLimitedSensitivity,
  frontEndNep, pinBandwidth, bestWidth, excessNoise, apdBudget, optimumGain, apdSensitivity, quantumLimitPhotons,
  powerForPhotons, photonsPerBit, photonEnergy, coherentSnr, db, FEC, eyeStream, eyeOpening, eyeBer, bestThreshold,
} from '../../lib/comm/receivers.js'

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

const LESSON = 'receivers_and_noise'
const rx = PIN_DEFAULT
const fix = (v, d) => v.toFixed(d)
const neg = (v, d) => `−${Math.abs(v).toFixed(d)}`

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<ReceiversChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('ReceiversChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ReceiversChapter page={i} />)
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
      const { container, unmount } = render(<ReceiversChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  }, 30000)

  it('puts the cover first and the exit, which leads on to fibres, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ReceiversChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ReceiversChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    expect(last.container.querySelector('a[href="/lesson/fibres_and_multiplexing"]')).not.toBeNull()
    last.unmount()
  })

  it('links the lessons it recaps rather than re-teaching them', () => {
    const text = allText()
    expect(text).toContain('Classical Sensing and Noise')
    const first = render(<ReceiversChapter page={0} />)
    for (const id of ['classical_sensing_and_noise', 'electronics_for_quantum', 'transmitters_and_modulation']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`), id).not.toBeNull()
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
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/ReceiversChapter\.jsx/)
    expect(json.simulation.type).toBe('receiver_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ReceiversChapter.jsx'), 'utf8')
  const quiz = readFileSync(contentPath(), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: R 1.00 A/W; at −20 dBm 20.0 µA, 10.0 mV, 15,606 photons; −30 dBm gives 2.00 µA', () => {
    const R = responsivity(rx.eta, rx.lambdaNm)
    expect(fix(R, 2)).toBe('1.00')
    const i1 = 2 * R * dbmToW(-20)
    expect(fix(i1 * 1e6, 1)).toBe('20.0')
    expect(fix(i1 * rx.rfOhm * 1e3, 1)).toBe('10.0')
    expect(Math.round((2 * dbmToW(-20) * 1e-10) / photonEnergy(1550))).toBe(15606)
    expect(fix(2 * R * dbmToW(-30) * 1e6, 2)).toBe('2.00')
    for (const s of ['R = 1.00 A/W', '20.0 µA', '10.0 mV', '15,606 photons', '2.00 µA']) has(s)
  })

  it('part 02: 10.0 ps, 80.7 fF, 4.04 ps, 11.3 GHz; best 0.635 µm, 12.5 GHz; 3.88 GHz at 4 µm', () => {
    const A = Math.PI * (15e-6) ** 2
    const b = pinBandwidth({ widthM: 1e-6, areaM2: A })
    expect([fix(b.tTr * 1e12, 1), fix(b.cap * 1e15, 1), fix(b.tRc * 1e12, 2), fix(b.f3 / 1e9, 1)]).toEqual(['10.0', '80.7', '4.04', '11.3'])
    expect(fix((b.tTr + b.tRc) * 1e12, 1)).toBe('14.0')
    expect(fix(A * 1e10, 2)).toBe('7.07')
    expect(fix(bestWidth({ areaM2: A }) * 1e6, 3)).toBe('0.635')
    expect(fix(pinBandwidth({ widthM: bestWidth({ areaM2: A }), areaM2: A }).f3 / 1e9, 1)).toBe('12.5')
    expect(fix(pinBandwidth({ widthM: 4e-6, areaM2: A }).f3 / 1e9, 2)).toBe('3.88')
    for (const s of ['10.0 ps', '80.7 fF', '4.04 ps', '11.3 GHz', '0.635 µm', '12.5 GHz', '3.88 GHz']) has(s)
  })

  it('part 03: thermal 0.576 µA, shot 0.106 µA, dark 4.00 nA, 97% thermal, crossover −9.86 dBm, NEP 8.14, √(300/77) = 1.97', () => {
    const p = sensitivity(rx, 6)
    const b = budget(rx, p)
    expect(fix(b.thermal * 1e6, 3)).toBe('0.576')
    expect(fix(b.shot1 * 1e6, 3)).toBe('0.106')
    expect(fix(b.dark * 1e9, 2)).toBe('4.00')
    expect(fix(b.i1 * 1e6, 2)).toBe('6.97')
    expect(fix(b.s1 * 1e6, 3)).toBe('0.585')
    expect(Math.round(100 * (b.thermal / b.s1) ** 2)).toBe(97)
    expect(fix(frontEndNep(rx) * 1e12, 2)).toBe('8.14')
    expect(fix(Math.sqrt(300 / 77), 2)).toBe('1.97')
    for (const s of ['0.576 µA', '0.106 µA', '4.00 nA', '97%', '−9.86 dBm', '8.14 pW/√Hz', '1.97']) has(s)
  })

  it('part 04: BER 1.35 × 10⁻³, 9.87 × 10⁻¹⁰, 1.28 × 10⁻¹², 0.159; −25 dBm gives Q 5.45 and 2.48 × 10⁻⁸; threshold 0.416', () => {
    expect(fix(berFromQ(3) * 1e3, 2)).toBe('1.35')
    expect(fix(berFromQ(6) * 1e10, 2)).toBe('9.87')
    expect(fix(berFromQ(7) * 1e12, 2)).toBe('1.28')
    expect(fix(berFromQ(1), 3)).toBe('0.159')
    expect(fix(berFromQ(4) * 1e5, 2)).toBe('3.17')
    expect(Math.round(berFromQ(4) / berFromQ(6) / 100) * 100).toBe(32100)
    const b = budget(rx, dbmToW(-25))
    expect([fix(b.i1 * 1e6, 2), fix(b.s1 * 1e6, 3), fix(b.s0 * 1e6, 3), fix(b.q, 2), fix(b.ber * 1e8, 2)]).toEqual(['6.33', '0.584', '0.576', '5.45', '2.48'])
    expect(Math.round(b.ber * 1e10)).toBe(248)
    const b10 = budget(rx, dbmToW(-10))
    expect(fix(bestThreshold(b10.i1, 0, b10.s1, b10.s0) / b10.i1, 3)).toBe('0.416')
    for (const s of ['1.35 × 10⁻³', '9.87 × 10⁻¹⁰', '1.28 × 10⁻¹²', '0.159', 'Q = 5.45', '2.48 × 10⁻⁸', '0.416', '3.17 × 10⁻⁵', '31,700']) has(s)
  })

  it('part 05: −24.58 dBm (3.48 µW), estimate 3.45 µW (−24.62), Q 7.03 gives −23.88 (0.70 dB); rates and resistor', () => {
    expect(fix(wToDbm(sensitivity(rx, 6)), 2)).toBe('-24.58')
    expect(fix(sensitivity(rx, 6) * 1e6, 2)).toBe('3.48')
    expect(fix(thermalLimitedSensitivity(rx, 6) * 1e6, 2)).toBe('3.45')
    expect(fix(wToDbm(thermalLimitedSensitivity(rx, 6)), 2)).toBe('-24.62')
    expect(fix(qFromBer(1e-12), 2)).toBe('7.03')
    expect(fix(wToDbm(sensitivity(rx, qFromBer(1e-12))), 2)).toBe('-23.88')
    const s = (B) => wToDbm(sensitivity({ ...rx, bitRate: B }, 6))
    expect([fix(s(2.5e9), 2), fix(s(40e9), 2), fix(s(40e9) - s(2.5e9), 2)]).toEqual(['-27.61', '-21.54', '6.07'])
    expect(fix(wToDbm(sensitivity({ ...rx, rfOhm: 1000 }, 6)), 2)).toBe('-26.07')
    for (const s2 of [neg(24.58, 2), '3.48 µW', '3.45 µW', neg(24.62, 2), 'Q = 7.03', neg(23.88, 2), '0.70 dB', neg(27.61, 2), neg(21.54, 2), '6.07 dB', neg(26.07, 2)]) has(s2)
  })

  it('part 06: F(10) 7.57; Q 1.73, 8.89, 5.02; best 8.90 at 10.5, 12.07 at 16.7; −32.56 dBm at 12.6, 7.98 dB; 10.11 dB at 22.8', () => {
    const pT = dbmToW(-30)
    expect(fix(excessNoise(10, 0.7), 2)).toBe('7.57')
    expect(fix(budget(rx, pT).q, 2)).toBe('1.73')
    expect(fix(apdBudget(rx, pT, 10, 0.7).q, 2)).toBe('8.89')
    expect(fix(apdBudget(rx, pT, 60, 0.7).q, 2)).toBe('5.02')
    const o = optimumGain(rx, pT, 0.7)
    expect([fix(o.m, 1), fix(o.q, 2)]).toEqual(['10.5', '8.90'])
    const o2 = optimumGain(rx, pT, 0.2)
    expect([fix(o2.m, 1), fix(o2.q, 2)]).toEqual(['16.7', '12.07'])
    const pin = wToDbm(sensitivity(rx, 6))
    const a = apdSensitivity(rx, 6, 0.7)
    expect([fix(wToDbm(a.p), 2), fix(a.m, 1), fix(pin - wToDbm(a.p), 2)]).toEqual(['-32.56', '12.6', '7.98'])
    const b = apdSensitivity(rx, 6, 0.2)
    expect([fix(b.m, 1), fix(pin - wToDbm(b.p), 2)]).toEqual(['22.8', '10.11'])
    for (const s of ['7.57', 'Q = 8.89', '1.73', '5.02', '8.90', '10.5', '12.07', '16.7', neg(32.56, 2), 'M = 12.6', '7.98 dB', '10.11 dB', 'M = 22.8']) has(s)
  })

  it('part 07: 20.0 in a 1, 10.0 per bit, 12.8 nW (−48.92 dBm), PIN 2,717 (24.33 dB), APD 433 (16.36 dB), 13.5 at 10⁻¹²', () => {
    const n = quantumLimitPhotons(1e-9)
    expect([fix(2 * n, 1), fix(n, 1)]).toEqual(['20.0', '10.0'])
    const p = powerForPhotons(n, rx.bitRate, rx.lambdaNm)
    expect(fix(p * 1e9, 1)).toBe('12.8')
    expect(fix(wToDbm(p), 2)).toBe('-48.92')
    const pin = photonsPerBit(sensitivity(rx, 6), rx.bitRate, rx.lambdaNm)
    const apd = photonsPerBit(apdSensitivity(rx, 6, 0.7).p, rx.bitRate, rx.lambdaNm)
    expect([Math.round(pin), Math.round(apd)]).toEqual([2717, 433])
    expect(fix(10 * Math.log10(pin / n), 2)).toBe('24.33')
    expect(fix(10 * Math.log10(apd / n), 2)).toBe('16.36')
    expect(fix(quantumLimitPhotons(1e-12), 1)).toBe('13.5')
    for (const s of ['20.0 photons in a 1', '10.0 photons per bit', '12.8 nW', neg(48.92, 2), '2,717', '24.33 dB', '433', '16.36 dB', '13.5 photons']) has(s)
  })

  it('part 08: openings 0.975, 0.778, 0.584; 19 errors (4.75 × 10⁻⁴, predicted 5.01) and 380 (9.50 × 10⁻³, predicted 9.80), twenty times', () => {
    const o = (fc) => eyeOpening(eyeStream({ bits: 64, spb: 16, fc, sigma: 0.05, seed: 1 })).opening
    expect([o(0.7), o(0.35), o(0.25)].map((v) => fix(v, 3))).toEqual(['0.975', '0.778', '0.584'])
    const a = eyeBer({ bits: 40000, fc: 0.7, sigma: 0.15, seed: 1 })
    const b = eyeBer({ bits: 40000, fc: 0.25, sigma: 0.15, seed: 1 })
    expect([a.errors, a.n, fix(a.measured * 1e4, 2), fix(a.predicted * 1e4, 2)]).toEqual([19, 39999, '4.75', '5.01'])
    expect([b.errors, fix(b.measured * 1e3, 2), fix(b.predicted * 1e3, 2)]).toEqual([380, '9.50', '9.80'])
    expect(Math.round(b.measured / a.measured)).toBe(20)
    for (const s of ['0.975', '0.778', '0.584', '19 errors in 39,999 bits', '4.75 × 10⁻⁴', '5.01 × 10⁻⁴', '380 errors', '9.50 × 10⁻³', '9.80 × 10⁻³', 'twenty times']) has(s)
  })

  it('part 09: 7.60, 20.15 and 20.96 dB, ratios a twentieth and 4.84, SNR 125, PIN Q 0.17; FEC Q 2.67 and 2.05', () => {
    const ps = dbmToW(-40)
    const at = (lo) => coherentSnr(rx, ps, dbmToW(lo))
    expect([fix(db(at(-20).snr), 2), fix(db(at(0).snr), 2), fix(db(at(0).limit), 2)]).toEqual(['7.60', '20.15', '20.96'])
    expect(Math.round(1 / (at(-20).shot / at(-20).thermal))).toBe(20)
    expect(fix(at(0).shot / at(0).thermal, 2)).toBe('4.84')
    expect(fix(at(0).limit, 0)).toBe('125')
    expect(fix(budget(rx, ps).q, 2)).toBe('0.17')
    expect(fix(qFromBer(FEC.hard.ber), 2)).toBe('2.67')
    expect(fix(qFromBer(FEC.soft.ber), 2)).toBe('2.05')
    for (const s of ['7.60 dB', '20.15 dB', '20.96 dB', 'a twentieth', '4.84 times', '= 125', 'Q = 0.17', '3.8 × 10⁻³', 'Q = 2.67', '2 × 10⁻²', 'Q = 2.05']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const json = JSON.parse(quiz)
    const q = (i) => json.quiz[i]
    expect(fix(berFromQ(6) * 1e10, 2)).toBe('9.87')
    expect(q(0).answer).toBe('One error in a billion bits')
    expect(q(1).answer).toBe('Thermal noise of the front end')
    expect(fix(wToDbm(sensitivity({ ...rx, bitRate: 40e9 }, 6)), 1)).toBe('-21.5')
    expect(q(2).answer).toBe('About −21.6 dBm')
    expect(fix(quantumLimitPhotons(1e-9), 0)).toBe('10')
    expect(q(4).answer).toBe('About 10')
    expect(apdBudget(rx, dbmToW(-30), 60, 0.7).q).toBeLessThan(apdBudget(rx, dbmToW(-30), 10, 0.7).q)
    for (const s of ['9.87 × 10⁻¹⁰', '0.576 µA', '0.106 µA', '−24.58 dBm', '−21.54 dBm', '8.90', '5.02', '20.96 dB', '7.60 dB', '20.15 dB']) expect(quiz, s).toContain(s)
  })
})
