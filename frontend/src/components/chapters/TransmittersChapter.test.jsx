/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Transmitters and Modulation.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/comm/transmitters.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TransmittersChapter from './TransmittersChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  photonEV, ledPower, ledWidth, ledBandwidth, thresholdDensity, thresholdCurrent, slopeEfficiency, liPower, dBm,
  steadyPhotons, turnOnDelay, measuredDelay, stepResponse, measuredRinging, relaxation, linewidth, coherenceTime,
  coherenceLength, transientChirp, mzmLevels, maxExtinction, dB, constellation, Qf, serTheory, fromDb, simulateSer,
  snrForSer, shannon, shannonSnr, bitRate, photonEnergy, LASER,
} from '../../lib/comm/transmitters.js'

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

const LESSON = 'transmitters_and_modulation'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<TransmittersChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('TransmittersChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TransmittersChapter page={i} />)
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
      const { container, unmount } = render(<TransmittersChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, which leads to receivers, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<TransmittersChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<TransmittersChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['receivers_and_noise', 'fibres_and_multiplexing', 'channel_coding']) {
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
    expect(json.chapter).toMatch(/TransmittersChapter\.jsx/)
    expect(json.simulation.type).toBe('transmitter_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'TransmittersChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: 1.459 eV, 1.46 mW, 27.1 nm, 31.6 nm at 350 K, 63.4 nm at 1300 nm, 138 MHz', () => {
    expect(fix(photonEV(850e-9), 3)).toBe('1.459')
    expect(fix(ledPower(0.05) * 1e3, 2)).toBe('1.46')
    expect(fix(ledWidth(300) * 1e9, 1)).toBe('27.1')
    expect(fix(ledWidth(350) * 1e9, 1)).toBe('31.6')
    expect(fix(ledWidth(300, 1300e-9) * 1e9, 1)).toBe('63.4')
    expect(fix(ledBandwidth() / 1e6, 0)).toBe('138')
    for (const s of ['1.459 eV', '1.46 mW', '27.1 nm', '31.6 nm', '63.4 nm', '138 MHz']) has(s)
  })

  it('part 02: Nth, Ith 14.29 mA, slope 0.240, 3.77 mW and 5.76 dBm, 1.37 and 6.17 mW, 35.13 mA', () => {
    expect(fix((thresholdDensity() - LASER.N0) / 1e23, 2)).toBe('7.84')
    expect(fix(thresholdDensity() / 1e24, 3)).toBe('1.784')
    expect(fix(thresholdCurrent() * 1e3, 2)).toBe('14.29')
    expect(fix(slopeEfficiency(), 3)).toBe('0.240')
    expect(fix(photonEV(LASER.lambda), 3)).toBe('0.800')
    expect(fix(liPower(0.03) * 1e3, 2)).toBe('3.77')
    expect(fix(dBm(liPower(0.03) * 1e3), 2)).toBe('5.76')
    expect(fix(liPower(0.02) * 1e3, 2)).toBe('1.37')
    expect(fix(liPower(0.04) * 1e3, 2)).toBe('6.17')
    expect(fix(thresholdCurrent() * 1e3 + 5 / slopeEfficiency(), 2)).toBe('35.13')
    for (const s of ['7.84 × 10²³', '1.784 × 10²⁴', '14.29 mA', '0.240 mW per mA', '3.77 mW', '5.76 dBm', '1.37 mW to 6.17 mW', '35.13 mA']) has(s)
  })

  it('part 03: 1.29 ns and 0.647, S0 5.88 × 10²⁰, 3.98 GHz, 1.42 ns, 0.61 ns, 23.62 mW, 3.48 GHz, 5.09 GHz', () => {
    expect(fix(Math.log(30 / (30 - thresholdCurrent() * 1e3)), 3)).toBe('0.647')
    expect(fix(turnOnDelay(0, 0.03) * 1e9, 2)).toBe('1.29')
    expect(fix(steadyPhotons(0.03) / 1e20, 2)).toBe('5.88')
    expect(fix(relaxation(0.03).fR / 1e9, 2)).toBe('3.98')
    const r0 = stepResponse(0, 0.03)
    expect(fix(measuredDelay(r0, 0.03) * 1e9, 2)).toBe('1.42')
    expect(fix((measuredDelay(r0, 0.03) - turnOnDelay(0, 0.03)) * 1e9, 2)).toBe('0.13')
    expect(fix(measuredDelay(stepResponse(0.01, 0.03), 0.03) * 1e9, 2)).toBe('0.61')
    expect(fix(Math.max(...r0.map((p) => p.P)) * 1e3, 2)).toBe('23.62')
    expect(fix(measuredRinging(r0).f / 1e9, 2)).toBe('3.48')
    expect(fix(measuredRinging(stepResponse(0.028, 0.03)).f / 1e9, 2)).toBe('3.98')
    expect(fix(relaxation(0.04).fR / 1e9, 2)).toBe('5.09')
    for (const s of ['1.29 ns', '0.647', '5.88 × 10²⁰', '3.98 GHz', '1.42 ns', '0.61 ns', '23.62 mW', '3.48 GHz', '5.09 GHz', '0.13 ns']) has(s)
  })

  it('part 04: Nph 1.96 × 10⁵, 10.6 MHz, 30.2 ns, 9.0 m, 26 times, 9.94 MHz and 9.6 m at 4 mW, 2.6 MHz', () => {
    const P = liPower(0.03)
    expect(fix((P * LASER.tauP) / (LASER.eta0 * photonEnergy(LASER.lambda)) / 1e5, 2)).toBe('1.96')
    expect(fix(photonEnergy(LASER.lambda) * 1e19, 3)).toBe('1.282')
    expect(fix(linewidth(P) / 1e6, 1)).toBe('10.6')
    expect(fix(coherenceTime(linewidth(P)) * 1e9, 1)).toBe('30.2')
    expect(fix(coherenceLength(linewidth(P)), 1)).toBe('9.0')
    expect(1 + LASER.alphaH ** 2).toBe(26)
    expect(fix(linewidth(4e-3) / 1e6, 2)).toBe('9.94')
    expect(fix(coherenceLength(linewidth(4e-3)), 1)).toBe('9.6')
    expect(fix(linewidth(4 * P) / 1e6, 1)).toBe('2.6')
    for (const s of ['1.96 × 10⁵', '10.6 MHz', '30.2 ns', '9.0 m', '26 times', '9.94 MHz', '9.6 m', '2.6 MHz']) has(s)
  })

  it('part 05: chirp 9.55 GHz; 0.854, 0.146, 7.7 dB; 0.005 and 23.0 dB; 15.9 dB', () => {
    expect(fix(transientChirp(2.5, 3e-3 / 50e-12 / 1e-3) / 1e9, 2)).toBe('9.55')
    expect(3 / 50e-12).toBeCloseTo(6e10, 0)
    expect(fix(1 / 2.5 * 6e10 / 1e10, 1)).toBe('2.4')
    const a = mzmLevels(2, 2)
    expect([fix(a.hi, 3), fix(a.lo, 3), fix(a.erDb, 1)]).toEqual(['0.854', '0.146', '7.7'])
    expect(fix(mzmLevels(2, 4, 4, 0.99).lo, 3)).toBe('0.005')
    expect(fix(dB(maxExtinction(0.99)), 1)).toBe('23.0')
    expect(fix(maxExtinction(0.95), 0)).toBe('39')
    expect(fix(dB(maxExtinction(0.95)), 1)).toBe('15.9')
    for (const s of ['6 × 10¹⁰ mW/s', '2.4 × 10¹⁰', '9.55 GHz', '0.854', '0.146', '7.7 dB', '0.005', '23.0 dB', '15.9 dB', '= 39']) has(s)
  })

  it('part 06: minimum distances 2, 1.414, 0.632, 0.309; Es 10; 7 dB', () => {
    expect(fix(constellation('bpsk').dmin, 3)).toBe('2.000')
    expect(fix(constellation('qpsk').dmin, 3)).toBe('1.414')
    expect(fix(constellation('qam16').dmin, 3)).toBe('0.632')
    expect(fix(constellation('qam64').dmin, 3)).toBe('0.309')
    expect(constellation('qam16').rawEs).toBe(10)
    expect(fix(dB(2 / 0.4), 1)).toBe('7.0')
    for (const s of ['0.632', '0.309', 'Es = 10', 'about 7 dB']) has(s)
  })

  it('part 07: Q(3), Q(4.47), 7.83 × 10⁻⁴, 1.56 × 10⁻³, 1.16 × 10⁻⁵, 2.9 × 10⁻⁶, 24 of 4,000, 2.3 wrong, 7.3 dB', () => {
    expect(fix(Qf(3) * 1e3, 2)).toBe('1.35')
    expect(fix(Qf(Math.sqrt(20)) * 1e6, 2)).toBe('3.87')
    expect(fix(Qf(Math.sqrt(10)) * 1e4, 2)).toBe('7.83')
    expect(fix(serTheory('qpsk', 10) * 1e3, 2)).toBe('1.56')
    expect(fix(serTheory('qam16', 100) * 1e5, 2)).toBe('1.16')
    expect(fix(serTheory('qam16', 100) / 4 * 1e6, 1)).toBe('2.9')
    expect(simulateSer('qam16', 16).errors).toBe(24)
    expect(fix(serTheory('qam16', fromDb(16)), 4)).toBe('0.0072')
    expect(simulateSer('qam16', 14).errors).toBe(138)
    expect(fix(serTheory('qam16', fromDb(14)), 4)).toBe('0.0372')
    expect(simulateSer('qam16', 18).errors).toBe(3)
    expect(simulateSer('qam16', 18, 4000, 3).errors).toBe(4)
    expect(fix(serTheory('qam16', fromDb(18)) * 1e4, 2)).toBe('5.73')
    expect(fix(4000 * serTheory('qam16', fromDb(18)), 1)).toBe('2.3')
    expect(fix(snrForSer('qam16'), 2)).toBe('17.63')
    expect(fix(snrForSer('qpsk'), 2)).toBe('10.35')
    expect(fix(snrForSer('qam16') - snrForSer('qpsk'), 1)).toBe('7.3')
    for (const s of ['1.35 × 10⁻³', '3.87 × 10⁻⁶', '7.83 × 10⁻⁴', '1.56 × 10⁻³', '1.16 × 10⁻⁵', '2.9 × 10⁻⁶',
      '24 of 4,000', '0.0072', '138 of 4,000', '0.0372', '5.73 × 10⁻⁴', '2.3 wrong', '17.63 dB', '10.35 dB', '7.3 dB']) has(s)
  })

  it('part 08: 11.76 dB, gaps 5.6, 5.9, 6.0 dB, 128 and 480 Gb/s, 6.66, 5.0 × 10⁻², 200/50 = 4', () => {
    expect(fix(dB(shannonSnr(4)), 2)).toBe('11.76')
    expect(fix(snrForSer('qpsk') - dB(shannonSnr(2)), 1)).toBe('5.6')
    expect(fix(snrForSer('qam16') - dB(shannonSnr(4)), 1)).toBe('5.9')
    expect(fix(snrForSer('qam64') - dB(shannonSnr(6)), 1)).toBe('6.0')
    expect(bitRate(32e9, 2, 2) / 1e9).toBe(128)
    expect(bitRate(60e9, 4, 2) / 1e9).toBe(480)
    expect(fix(shannon(100), 2)).toBe('6.66')
    expect(fix(serTheory('qam64', 100) * 1e2, 1)).toBe('5.0')
    for (const s of ['11.76 dB', '5.6 dB', '5.9 dB', '6.0 dB', '128 Gb/s', '480 Gb/s', '6.66', '5.0 × 10⁻²', '200/50 = 4']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(`${fix(liPower(0.03) * 1e3, 2)} mW`)
    expect(fix(slopeEfficiency() * 30, 2)).toBe('7.20')
    expect(quiz[2].explanation).toContain(`${fix(relaxation(0.04).fR / 1e9, 2)} GHz`)
    expect(quiz[3].answer).toBe(`About ${fix(linewidth(4 * liPower(0.03)) / 1e6, 1)} MHz`)
    expect(quiz[5].answer).toBe('BPSK')
    expect(quiz[6].answer).toBe(`${bitRate(60e9, 4, 2) / 1e9} Gb/s`)
  })
})
