/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Memories.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/qcomm/memories.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumMemoriesChapter from './QuantumMemoriesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C_FIBRE, roundTime, fibreEta, linkSuccess, linkWait, bothRounds, pairWait, roundSuccess,
  expDecay, gaussDecay, gaussOneOverE, qubitFidelity,
  GAMMA_RB, eitTransmission, groupDelayIdeal, windowFwhm, delayBandwidth, groupVelocity, photonicShare,
  pulseLengthInside, EIT_EXAMPLE, TAU, C_LIGHT,
  afcEchoTime, afcToothFactor, afcForward, afcBackward, afcForwardMax, afcTeeth,
  dlczCross, dlczMultiShare, dlczRate,
} from '../../lib/qcomm/memories.js'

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

const LESSON = 'quantum_memories'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)
const X = EIT_EXAMPLE
const mhz = (f) => TAU * f * 1e6

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<QuantumMemoriesChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'QuantumMemoriesChapter.jsx'), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)

describe('QuantumMemoriesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumMemoriesChapter page={i} />)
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
      const { container, unmount } = render(<QuantumMemoriesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumMemoriesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['light_matter_interaction', 'master_equation', 'qkd_in_practice']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<QuantumMemoriesChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['quantum_repeaters', 'quantum_networking']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
    for (const id of declared) expect(SOURCE).toContain(`id="${id}"`)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/QuantumMemoriesChapter\.jsx/)
    expect(json.simulation.type).toBe('quantum_memory_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 0.5 ms a round, p = 0.05, 20 rounds, 10 ms, 29.7 rounds, 14.9 ms, 5 ms over 1,000 km', () => {
    expect(C_FIBRE).toBe(2e8)
    expect(fix(fibreEta(50), 2)).toBe('0.10')
    expect(roundTime(100)).toBeCloseTo(5e-4, 12)
    expect(fix(linkSuccess(100, 0.5), 2)).toBe('0.05')
    expect(fix(1 / linkSuccess(100, 0.5), 0)).toBe('20')
    expect(fix(linkWait(100, 0.5) * 1e3, 0)).toBe('10')
    expect(fix(bothRounds(0.05), 1)).toBe('29.7')
    expect(fix(pairWait(100, 0.5) * 1e3, 1)).toBe('14.9')
    expect(fix(pairWait(100, 0.5, 100) * 1e3, 3)).toBe('0.506')
    expect(roundTime(1000)).toBeCloseTo(5e-3, 12)
    for (const s of ['0.2 dB per kilometre', '50 km pass one photon in ten', 'every 0.5 ms', 'p = 0.5 × 10', '= 0.05 at 100 km',
      '1/p = 20 rounds, 10 ms', '= 29.7 rounds', '3/(2p) = 30', '29.7 × 0.5 ms = 14.9 ms', 'About 14.9 ms',
      '14.9 ms with one mode and 0.506 ms with 100', '1,000 km at 2 × 10⁸ m/s is 5 ms']) has(s)
  })

  it('part 02: 0.86 and 0.23 after the wait; 159 ns; 0.67, 0.53, 0.21, 0.28; fidelity 0.990 and 0.955', () => {
    const t = pairWait(100, 0.5)
    expect(fix(expDecay(t, 0.1), 2)).toBe('0.86')
    expect(fix(expDecay(t, 0.01), 2)).toBe('0.23')
    const s = mhz(1)
    expect(fix(gaussOneOverE(s) * 1e9, 0)).toBe('159')
    expect([gaussDecay(1e-7, s), expDecay(1e-7, 1 / s), gaussDecay(2e-7, s), expDecay(2e-7, 1 / s)].map((v) => fix(v, 2)))
      .toEqual(['0.67', '0.53', '0.21', '0.28'])
    expect(fix(qubitFidelity(0.5, 0.01), 3)).toBe('0.990')
    expect(fix(qubitFidelity(0.1, 0.01), 3)).toBe('0.955')
    for (const s2 of ['exp(−14.9/100) = 0.86', 'exp(−14.9/10) = 0.23', '86 % against 23 %', 'both fall to 1/e at 159 ns',
      '0.67 against 0.53 at 100 ns', '0.21 against 0.28 at 200 ns', 'F = 0.990', 'drops to 0.955']) has(s2)
  })

  it('part 03: γ = 2π × 3.03 MHz; e⁻²⁰ is 2 × 10⁻⁹; windows 0.123, 0.767, 3.07 MHz; γ21 gives 0.56, 0.91, 0.98', () => {
    expect(fix(GAMMA_RB / TAU / 1e6, 2)).toBe('3.03')
    expect(fix(eitTransmission(0, 20, { gamma: GAMMA_RB, omegaC: 0 }) * 1e9, 0)).toBe('2')
    expect(eitTransmission(0, 20, X)).toBe(1)
    const w = (f) => windowFwhm(X.d, X.gamma, mhz(f)) / TAU / 1e6
    expect([fix(w(2), 3), fix(w(5), 3), fix(w(10), 2)]).toEqual(['0.123', '0.767', '3.07'])
    expect(fix(w(10) / w(5), 0)).toBe('4')
    const g21 = TAU * 10e3
    expect([2, 5, 10].map((f) => fix(eitTransmission(0, 20, { ...X, gamma21: g21, omegaC: mhz(f) }), 2))).toEqual(['0.56', '0.91', '0.98'])
    for (const s of ['γ = 2π × 3.03 MHz', '2 × 10', '0.123 MHz wide at', '0.767 MHz at', '3.07 MHz at 2π × 10 MHz',
      'is 0.56, 0.91 and 0.98', 'transmitting 2 × 10⁻⁹', 'from 3.07 MHz to 0.767 MHz', 'By 4']) has(s)
  })

  it('part 04: 0.772 µs, 12.9 km/s, 23,000 times, 300 m, 1.29 cm, 4.3 × 10⁻⁵; 4.83 and 0.193 µs; product 0.593', () => {
    const tg = groupDelayIdeal(X.d, X.gamma, X.omegaC)
    expect(fix(tg * 1e6, 3)).toBe('0.772')
    const vg = groupVelocity(X.L, tg)
    expect(fix(vg / 1e3, 1)).toBe('12.9')
    expect(Math.round(C_LIGHT / vg / 1000) * 1000).toBe(23000)
    expect(fix(1e-6 * C_LIGHT, 0)).toBe('300')
    expect(fix(pulseLengthInside(1e-6, vg) * 100, 2)).toBe('1.29')
    expect(photonicShare(vg).toExponential(1)).toBe('4.3e-5')
    expect(fix(groupDelayIdeal(X.d, X.gamma, mhz(2)) * 1e6, 2)).toBe('4.83')
    expect(fix(groupDelayIdeal(X.d, X.gamma, mhz(10)) * 1e6, 3)).toBe('0.193')
    expect(fix(delayBandwidth(20) / TAU, 3)).toBe('0.593')
    expect(fix(delayBandwidth(80) / delayBandwidth(20), 1)).toBe('2.0')
    for (const s of ['0.772 µs', '12.9 km/s', '23,000 times', '300 m long in vacuum', 'compressed to 1.29 cm', '4.3 × 10',
      'delay 4.83 µs, window 0.123 MHz', 'delay 0.193 µs, window 3.07 MHz', '0.593 in both cases', 'quadrupling d to 80 doubles']) has(s)
  })

  it('part 05: 159 ns, echo at twice the pulse time', () => {
    expect(fix(1 / mhz(1) * 1e9, 0)).toBe('159')
    for (const s of ['= 159 ns', '159 ns. A gigahertz', 'At 800 ns']) has(s)
  })

  it('part 06: 1 µs and 200 kHz; 0.646, 0.541, 0.350, 0.109, 0.483, 0.637; 100 teeth', () => {
    expect(afcEchoTime(1e6)).toBe(1e-6)
    expect(fix(1 / 5e-6 / 1e3, 0)).toBe('200')
    expect(fix(afcToothFactor(4), 3)).toBe('0.646')
    expect(fix(4 * Math.exp(-2), 3)).toBe('0.541')
    expect(fix(afcForwardMax(4), 3)).toBe('0.350')
    expect(fix(afcForward(20, 4), 3)).toBe('0.109')
    expect(fix(afcBackward(8, 4), 3)).toBe('0.483')
    expect(fix(afcBackward(20, 4), 3)).toBe('0.637')
    expect(afcTeeth(100e6, 1e6)).toBe(100)
    for (const s of ['the echo comes after 1 µs', '54 %', 'is exp(−7/16) = 0.646', 'it is 4e⁻² = 0.541', '0.541 × 0.646 = 0.350',
      'falls to 0.109', '35 % at d = 8', 'gives 48 %', '0.483 at d = 8 and 0.637 at d = 20', 'holds about 100', 'Δ = 1/(5 µs) = 200 kHz']) has(s)
  })

  it('part 07: 101 and 21; 0.0099 and 0.048; 5,000 and 25,000 heralds a second', () => {
    expect(dlczCross(0.01)).toBe(101)
    expect(fix(dlczCross(0.05), 0)).toBe('21')
    expect(fix(dlczMultiShare(0.01), 4)).toBe('0.0099')
    expect(fix(dlczMultiShare(0.05), 3)).toBe('0.048')
    expect(dlczRate(0.01, 0.5, 1e6)).toBeCloseTo(5000, 6)
    expect(dlczRate(0.05, 0.5, 1e6)).toBeCloseTo(25000, 6)
    for (const s of ['101 at p = 0.01, 21 at', '5,000 and 25,000 per second', '0.0099 and 0.048', '101 and 21', '5,000 heralds a second']) has(s)
  })

  it('part 08: 0.994 per round, 1.01 rounds, 0.506 ms, 29 times shorter', () => {
    const q = roundSuccess(linkSuccess(100, 0.5), 100)
    expect(fix(q, 3)).toBe('0.994')
    expect(fix(bothRounds(q), 2)).toBe('1.01')
    expect(fix(pairWait(100, 0.5, 100) * 1e3, 3)).toBe('0.506')
    expect(Math.round(pairWait(100, 0.5) / pairWait(100, 0.5, 100))).toBe(29)
    for (const s of ['1 − 0.95¹⁰⁰ = 0.994', 'about 1.01', '1.01 × 0.5 ms = 0.506 ms', 'about 29 times shorter', 'from 14.9 ms to 0.506 ms']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(`${fix(roundTime(100) * 1e3, 1)} ms`)
    expect(fix(roundTime(50) * 1e3, 2)).toBe('0.25')
    expect(fix((1e5 / C_LIGHT) * 1e3, 2)).toBe('0.33')
    expect(groupDelayIdeal(20, 1, 2) / groupDelayIdeal(20, 1, 1)).toBe(0.25)
    expect(quiz[5].answer).toBe(`d = 8, about ${Math.round(afcForwardMax(4) * 100)} %`)
    expect(quiz[6].explanation).toContain(`${fix(dlczMultiShare(0.01), 4)} at p = 0.01 and ${fix(dlczMultiShare(0.05), 3)} at p = 0.05`)
  })
})
