/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Fibres and Multiplexing.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/comm/fibres.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FibresChapter from './FibresChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C, criticalAngle, numericalAperture, acceptanceAngle, rayAtLaunch, indexContrast, slabModes, vNumber, cutoffWavelength,
  modeCount, marcuseRadius, modeFieldDiameter, FIBRES, attenuation, rayleigh, lossMinimum, transmitted, modalSpread,
  gradedSpread, bitRateLimit, dispersionD, chromaticSpread, beta2, dispersionLength, gaussianBroadening, propagatePulse,
  pmdSpread, randomWalkMean, pmdWalk, tdm, BANDS, gridChannels, thz, nmOf, GRID_ANCHOR, wdmCapacity,
} from '../../lib/comm/fibres.js'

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

const LESSON = 'fibres_and_multiplexing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<FibresChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('FibresChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<FibresChapter page={i} />)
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
      const { container, unmount } = render(<FibresChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  }, 30000)

  it('puts the cover first and the exit, which closes the elective, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<FibresChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<FibresChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('so does the Optical Communication elective')
    expect(text).not.toContain('in preparation')
    expect(text).toContain('Further reading')
    for (const id of ['qkd_in_practice', 'quantum_repeaters', 'quantum_networking', 'quantum_links']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    last.unmount()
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
    expect(json.chapter).toMatch(/FibresChapter\.jsx/)
    expect(json.simulation.type).toBe('fibre_lab')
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
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'FibresChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 01: NA 0.2425, acceptance 14.0°, critical 80.6°; rays at 10° and 20°; NA 0.172 with n2 = 1.47', () => {
    expect(fix(numericalAperture(1.48, 1.46), 4)).toBe('0.2425')
    expect(fix(acceptanceAngle(1.48, 1.46), 1)).toBe('14.0')
    expect(fix(criticalAngle(1.48, 1.46), 1)).toBe('80.6')
    expect(fix(1.46 / 1.48, 4)).toBe('0.9865')
    expect(fix(1.48 ** 2 - 1.46 ** 2, 4)).toBe('0.0588')
    expect(fix(rayAtLaunch(1.48, 1.46, 10).atWall, 1)).toBe('83.3')
    expect(fix(rayAtLaunch(1.48, 1.46, 20).atWall, 1)).toBe('76.6')
    expect(fix(numericalAperture(1.48, 1.47), 3)).toBe('0.172')
    expect(fix(acceptanceAngle(1.48, 1.47), 1)).toBe('9.9')
    for (const s of ['NA = 0.2425', '80.6°', '14.0°', '83.3°', '76.6°', '0.172', '9.9°']) has(s)
  })

  it('part 02: Vs 3.93 at 4 µm; two modes at 1.4746 and 1.4618; 1, 2 and 4 modes at 1, 4 and 10 µm', () => {
    const s4 = slabModes(4, 1.48, 1.46, 1.55)
    expect(fix(s4.Vs, 2)).toBe('3.93')
    expect(fix(s4.Vs / Math.PI, 2)).toBe('1.25')
    expect(s4.modes.map((m) => fix(m.neff, 4))).toEqual(['1.4746', '1.4618'])
    expect([1, 4, 10].map((d) => slabModes(d, 1.48, 1.46, 1.55).count)).toEqual([1, 2, 4])
    for (const s of ['3.93', '1.4746 and 1.4618', 'Choose 1 µm: one mode', 'At 10 µm there are four']) has(s)
  })

  it('part 03: V 1.99, cut-off 1285 nm, w/a 1.27, w 5.21 µm, MFD 10.4 µm; 850 nm V 3.64; 683 modes', () => {
    const { a, NA } = FIBRES.smf
    const V = vNumber(a, 1.55, NA)
    expect(fix(V, 2)).toBe('1.99')
    expect(fix(cutoffWavelength(a, NA), 3)).toBe('1.285')
    expect(fix(V ** 1.5, 3)).toBe('2.817')
    expect(fix(V ** 6, 1)).toBe('62.9')
    expect(fix(marcuseRadius(a, V) / a, 2)).toBe('1.27')
    expect(fix(marcuseRadius(a, V), 2)).toBe('5.21')
    expect(fix(modeFieldDiameter(a, V), 1)).toBe('10.4')
    expect(fix(vNumber(a, 0.85, NA), 2)).toBe('3.64')
    expect(Math.round(vNumber(25, 0.85, 0.2))).toBe(37)
    expect(Math.round(modeCount(vNumber(25, 0.85, 0.2)))).toBe(683)
    for (const s of ['V = (2π × 4.1/1.55) × 0.12 = 1.99', '1.285 µm', '5.21 µm', '10.4 µm', '1285 nm', '3.64', '683 modes', 'V = 37']) has(s)
  })

  it('part 04: 1.63, 0.29, 0.168 dB/km; minimum near 1546 nm; water 0.73 against 0.23; 16.8 dB, 2.1%; factor 1.96', () => {
    expect(fix(attenuation(0.85), 2)).toBe('1.63')
    expect(fix(attenuation(1.31), 2)).toBe('0.29')
    expect(fix(attenuation(1.55), 3)).toBe('0.168')
    expect(Math.round(lossMinimum().lambda * 1000)).toBe(1546)
    expect(fix(attenuation(1.383), 2)).toBe('0.73')
    expect(fix(attenuation(1.383, { water: false }), 2)).toBe('0.23')
    expect(fix(transmitted(0.168, 100), 3)).toBe('0.021')
    expect(fix((1550 / 1310) ** 4, 2)).toBe('1.96')
    expect(fix(rayleigh(1.55), 3)).toBe('0.147')
    for (const s of ['1.63 dB/km', '0.29 at 1310', '0.168 at 1550', '1546 nm', 'from 0.73 to 0.23', '16.8 dB', '0.021', '1.96', '0.147']) has(s)
  })

  it('part 05: Δ 0.0134, 66.3 ns, 7.5 Mb/s; graded 0.111 ns, 4.5 Gb/s, about 600 times; 2 km 132.5 ns, 3.8 Mb/s', () => {
    expect(fix(indexContrast(1.48, 1.46), 4)).toBe('0.0134')
    expect(fix(modalSpread(1.48, 1.46, 1) * 1e9, 1)).toBe('66.3')
    expect(fix(bitRateLimit(modalSpread(1.48, 1.46, 1)) / 1e6, 1)).toBe('7.5')
    expect(fix(gradedSpread(1.48, 1.46, 1) * 1e9, 3)).toBe('0.111')
    expect(fix(bitRateLimit(gradedSpread(1.48, 1.46, 1)) / 1e9, 1)).toBe('4.5')
    expect(fix(modalSpread(1.48, 1.46, 2) * 1e9, 1)).toBe('132.5')
    expect(fix(bitRateLimit(modalSpread(1.48, 1.46, 2)) / 1e6, 1)).toBe('3.8')
    for (const s of ['0.0134', '66.3 ns', '7.5 Mb/s', '0.111 ns', '4.5 Gb/s', 'about 600 times', '132.5 ns', '3.8 Mb/s']) has(s)
  })

  it('part 06: D 17.46, 175 ps, 2.9 Gb/s; L_D 28.1 km; 1.34, 2.04, 3.70; 0.08 nm and 112 ps', () => {
    const D = dispersionD(1550)
    expect(fix(D, 2)).toBe('17.46')
    expect(Math.round(chromaticSpread(D, 100, 0.1) * 1e12)).toBe(175)
    expect(fix(bitRateLimit(chromaticSpread(D, 100, 0.1)) / 1e9, 1)).toBe('2.9')
    const LD = dispersionLength(25, beta2(D, 1550))
    expect(fix(LD, 1)).toBe('28.1')
    expect([25, 50, 100].map((L) => fix(gaussianBroadening(L, LD), 2))).toEqual(['1.34', '2.04', '3.70'])
    expect(propagatePulse(25, beta2(D, 1550), 100).ratio).toBeCloseTo(gaussianBroadening(100, LD), 3)
    expect(fix((((1550e-9) ** 2 * 10e9) / C) * 1e9, 2)).toBe('0.08')
    expect(Math.round(chromaticSpread(D, 80, 0.08) * 1e12)).toBe(112)
    for (const s of ['17.46', '175 ps', '2.9 Gb/s', '28.1 km', '1.34 times', '2.04 times', '3.70 times', '0.08 nm', '112 ps']) has(s)
  })

  it('part 07: walks end at 12.1, 10.5, 8.7 δ, average 9.2 δ; 1 ps and 10 ps; doubling from 2 to 4 ps', () => {
    expect([1, 2, 3].map((s) => fix(pmdWalk(100, 1, s).at(-1), 1))).toEqual(['12.1', '10.5', '8.7'])
    expect(fix(randomWalkMean(100), 1)).toBe('9.2')
    expect(pmdSpread(0.1, 100)).toBeCloseTo(1, 12)
    expect(pmdSpread(0.1, 10000)).toBeCloseTo(10, 12)
    expect(pmdSpread(1, 4) / pmdSpread(1, 1)).toBeCloseTo(2, 12)
    for (const s of ['12.1, 10.5 and 8.7', '9.2 δ', '1 ps over 100 km', '10 ps over 10,000 km', '4 ps']) has(s)
  })

  it('part 08: TDM 10 Gb/s, 100 ps, 400 ps, and 40 Gb/s, 25 ps; grid 4.38 THz, 44, 87, 351; L band 7.07 THz, 71; 17.4 Tb/s', () => {
    const t = tdm(4, 2.5e9)
    expect([t.aggregate / 1e9, Math.round(t.bitSlot * 1e12), Math.round(t.frame * 1e12)]).toEqual([10, 100, 400])
    expect(Math.round(tdm(16, 2.5e9).bitSlot * 1e12)).toBe(25)
    expect(fix(thz(1530) - thz(1565), 2)).toBe('4.38')
    expect(fix(thz(1565) - thz(1625), 2)).toBe('7.07')
    expect([100, 50, 12.5].map((s) => gridChannels(BANDS.C, s).length)).toEqual([44, 87, 351])
    expect(gridChannels(BANDS.L, 100)).toHaveLength(71)
    expect(fix(nmOf(GRID_ANCHOR), 1)).toBe('1552.5')
    expect([fix(thz(1565), 2), fix(thz(1530), 2)]).toEqual(['191.56', '195.94'])
    expect(wdmCapacity(87, 100, true)).toBe(17400)
    for (const s of ['100 ps bit slot', '400 ps frame', '1552.5 nm', '4.38 THz', '44 channels at 100 GHz, 87 at 50 GHz and 351 at 12.5 GHz', '7.07 THz', '71 at 100 GHz', '17.4 Tb/s', '191.56 to 195.94 THz', '25 ps']) has(s)
  })

  it('part 09: 16.8 dB and 2%; 33.6 dB and 4.4 × 10⁻⁴', () => {
    expect(fix(transmitted(0.168, 200) * 1e4, 1)).toBe('4.4')
    for (const s of ['33.6 dB', '4.4 × 10⁻⁴', 'About 2% at 100 km and 0.04% at 200 km']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(`About ${fix(numericalAperture(1.48, 1.46), 2)}`)
    expect(vNumber(FIBRES.smf.a, 1.55, FIBRES.smf.NA)).toBeLessThan(2.405)
    expect(quiz[1].answer).toBe('It is single-mode')
    expect(quiz[3].answer).toBe(`${Math.round(chromaticSpread(17.5, 100, 0.1) * 1e12)} ps`)
    expect(quiz[4].answer).toBe(`${pmdSpread(0.1, 400)} ps`)
    expect(quiz[5].answer).toContain(`from ${gridChannels(BANDS.C, 100).length} to ${gridChannels(BANDS.C, 50).length}`)
  })
})
