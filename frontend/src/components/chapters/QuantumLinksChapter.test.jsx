/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Fibre, Free Space and Satellite Links.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/qcomm/links.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumLinksChapter from './QuantumLinksChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  channelEta, plob, tgw, decoyBb84, twinField, decoyReach, twinFieldReach, tfBeatsPlobFrom,
  secondsPerPhoton, YEAR_S, friedAt, friedAtElevation, groundLink, GROUND_LINK, SKY, FILTERS,
  backgroundPerGate, signalPerGate, qberWith, slantRange, airLossDb, satelliteBudget, uplinkPenalty,
} from '../../lib/qcomm/links.js'
import { rayleighRange, captured } from '../../lib/comm/links.js'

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

const LESSON = 'quantum_links'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)

let cached = null
function allText() {
  if (cached) return cached
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<QuantumLinksChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  cached = text
  return text
}
// Self check answers render only after "Show the answer", so the source is
// searched as well as the rendered pages.
const SOURCE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'QuantumLinksChapter.jsx'), 'utf8')
const JSON_RAW = readFileSync(contentPath(), 'utf8')
const has = (s) => expect(`${allText()} ${SOURCE}`).toContain(s)
const bg = (t, nm, k) => backgroundPerGate({ radiance: SKY[t][nm], nm, rRx: 0.6, ...FILTERS[k] })
const S15 = signalPerGate(0.5, 15)

describe('QuantumLinksChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumLinksChapter page={i} />)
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
      const { container, unmount } = render(<QuantumLinksChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6])
  }, 30000)

  it('puts the cover first and the exit on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumLinksChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['qkd_in_practice', 'quantum_repeaters', 'quantum_networking']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<QuantumLinksChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('Further reading')
    for (const id of ['quantum_networking', 'quantum_memories', 'quantum_repeaters']) {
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
    expect(JSON_RAW).not.toContain('—')
    expect(JSON_RAW).not.toContain('–')
    const json = JSON.parse(JSON_RAW)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/QuantumLinksChapter\.jsx/)
    expect(json.simulation.type).toBe('quantum_link_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 25 dB is 3.2 × 10⁻³', () => {
    expect(fix(10 ** -2.5 * 1e3, 1)).toBe('3.2')
    has('about 3.2 × 10⁻³')
  })

  it('part 02: fibre, PLOB, TGW and decoy BB84 at 200 km', () => {
    expect(channelEta(200)).toBeCloseTo(1e-4, 15)
    expect(fix(plob(1e-4) * 1e4, 2)).toBe('1.44')
    expect(fix(tgw(1e-4) * 1e4, 2)).toBe('2.89')
    const d = decoyBb84(200)
    expect([fix(d.mu, 2), fix(d.rate * 1e5, 2), fix((d.rate / plob(1e-4)) * 100, 2)]).toEqual(['0.78', '1.02', '7.07'])
    expect([fix(d.rate * 1e9 / 1e3, 1), fix(plob(1e-4) * 1e9 / 1e3, 0)]).toEqual(['10.2', '144'])
    expect(fix(plob(1e-4) / d.rate, 1)).toBe('14.1')
    expect(Math.round(decoyReach())).toBe(338)
    for (const s of ['about 2.89η', 'μ = 0.78: 1.02 × 10⁻⁵ bits per pulse, 7.07% of PLOB', '10.2 kbit/s of key, against a ceiling of 144 kbit/s',
      'a fourteenth', 'near 338 km', 'stops at 338 km', 'f = 1.16']) has(s)
  })

  it('part 03: twin field at 300 and 400 km', () => {
    expect([channelEta(400), channelEta(200)].map((v) => v.toExponential(0))).toEqual(['1e-8', '1e-4'])
    expect(fix(twinField(300).rate * 1e6, 2)).toBe('6.39')
    expect(fix(plob(channelEta(300)) * 1e6, 2)).toBe('1.44')
    expect(fix(twinField(300).rate / plob(channelEta(300)), 2)).toBe('4.43')
    expect(Math.round(tfBeatsPlobFrom())).toBe(235)
    expect(Math.round(twinFieldReach())).toBe(676)
    for (const s of ['6.39 × 10⁻⁶ bits per pulse', '4.43 times the bound', 'crosses PLOB at 235 km', 'reaches 676 km', 'twice the 338 km']) has(s)
  })

  it('part 04: a 10 km link in still air, and 144 km', () => {
    const lambda = 1550e-9
    expect(fix(rayleighRange(0.05, lambda) / 1000, 2)).toBe('5.07')
    const g = groundLink({ ...GROUND_LINK, rangeKm: 10 })
    expect([fix(g.wDiff * 100, 1), fix(captured(0.1, g.wDiff), 3), fix(g.geometricDb, 2), fix(g.totalDb, 1)]).toEqual(['11.1', '0.805', '0.94', '1.9'])
    expect(fix(groundLink({ ...GROUND_LINK, rangeKm: 144 }).geometricDb, 1)).toBe('20.1')
    expect(fix(10 * Math.log10(4), 1)).toBe('6.0')
    for (const s of ['zR = π × 0.05² / 1.55 × 10⁻⁶ = 5.07 km', '= 11.1 cm', '= 0.805', '0.94 dB', '20.1 dB geometrically in still air', '26 dB']) has(s)
  })

  it('part 05: the Fried parameter and the 144 km link', () => {
    expect([fix(friedAt(0.1, 500, 850) * 100, 1), fix(friedAt(0.1, 500, 1550) * 100, 1)]).toEqual(['18.9', '38.9'])
    expect(fix(friedAtElevation(0.189, 30) * 100, 1)).toBe('12.5')
    const g = (L, r0) => groundLink({ ...GROUND_LINK, rangeKm: L, r0 })
    expect([fix(g(10, 0.05).w * 100, 1), fix(g(10, null).geometricDb, 1), fix(g(10, 0.05).geometricDb, 1)]).toEqual(['22.6', '0.9', '4.9'])
    expect([fix(g(144, 0.05).geometricDb, 1), fix(g(144, 0.02).geometricDb, 1), fix(g(144, 0.02).totalDb, 1)]).toEqual(['27.0', '34.2', '48.6'])
    for (const s of ['18.9 cm at 850 nm and 38.9 cm at 1550 nm', '12.5 cm at 30°', '27.0 dB', '34.2 dB, and 48.6 dB', 'from 11.1 to 22.6 cm']) has(s)
  })

  it('part 06: background per gate and the QBER', () => {
    expect(fix(SKY.day[850] / SKY.night[850], 0)).toBe('50000')
    expect(fix(S15 * 100, 2)).toBe('1.58')
    expect(fix(bg('day', 850, 'wide'), 1)).toBe('11.4')
    expect(fix(bg('day', 850, 'wide') / bg('day', 850, 'narrow'), 0)).toBe('1500')
    expect(fix(bg('day', 850, 'narrow') * 1e3, 2)).toBe('7.60')
    expect(fix(qberWith(S15, bg('night', 850, 'wide')) * 100, 2)).toBe('1.70')
    expect(fix(qberWith(S15, bg('day', 850, 'wide')) * 100, 1)).toBe('49.9')
    expect(fix(qberWith(S15, bg('day', 850, 'narrow')) * 100, 1)).toBe('16.9')
    expect(fix(qberWith(S15, bg('day', 1550, 'narrow')) * 100, 2)).toBe('4.95')
    expect(fix(SKY.day[850] / SKY.day[1550], 0)).toBe('10')
    for (const s of ['about 50,000 times brighter', 'S = 1.58 × 10', 'E = 1.70%', '11.4 photons per gate, and E = 49.9%', '25 times less',
      '15 times', '4 times', '1500 times', 'E falls to 16.9%', 'E to 4.95%', '7.60 × 10⁻³ per gate']) has(s)
  })

  it('part 07: slant range and the downlink budget', () => {
    expect([500, 683, 909, 1193, 1695]).toEqual([90, 45, 30, 20, 10].map((e) => Math.round(slantRange(e, 500))))
    const z = satelliteBudget(90, 'down')
    expect([fix(z.w, 2), fix(z.geometricDb, 1), fix(z.totalDb, 1)]).toEqual(['2.50', '9.6', '10.1'])
    const t = satelliteBudget(20, 'down')
    expect([fix(t.w, 2), fix(t.geometricDb, 1), fix(airLossDb(0.5, 20), 2), fix(t.totalDb, 1)]).toEqual(['5.96', '17.0', '1.46', '18.4'])
    expect(fix(10 ** (-t.totalDb / 10) * 100, 1)).toBe('1.4')
    expect(fix(0.2 * slantRange(20, 500), 0)).toBe('239')
    expect(fix(secondsPerPhoton(1200) / YEAR_S / 1e6, 2)).toBe('3.17')
    expect(fix(slantRange(10, 500) / 500, 1)).toBe('3.4')
    expect(fix(satelliteBudget(10, 'down').geometricDb, 1)).toBe('20.0')
    for (const s of ['500 km at zenith, 683 km at 45°, 1193 km at 20°', '1695 km at 10°', '2.50 m in radius', '9.6 dB', '18.4 dB', '239 dB',
      '3.17 million years', '5.96 m', '17.0 dB', '1.46 dB', 'about 1.4%', '20.0 dB at 10°']) has(s)
  })

  it('part 08: the uplink penalty', () => {
    const p90 = uplinkPenalty(90)
    const p10 = uplinkPenalty(10)
    expect([fix(p90.apertureDb, 1), fix(p90.turbulenceDb, 1), fix(p10.turbulenceDb, 1)]).toEqual(['12.0', '1.2', '5.7'])
    expect([fix(p90.totalDb, 0), fix(p10.totalDb, 0)]).toEqual(['13', '18'])
    expect([fix(satelliteBudget(90, 'down').totalDb, 0), fix(satelliteBudget(10, 'down').totalDb, 0)]).toEqual(['10', '23'])
    expect((0.6 / 0.15) ** 2).toBe(16)
    for (const s of ['12.0 dB at every elevation', '1.2 dB at zenith and 5.7 dB at 10°', '10 to 23 dB', 'about 13 to 18 dB', 'a factor of 16']) has(s)
  })

  it('the recap and the quiz quote the same numbers', () => {
    expect(fix(0.2 * 1500, 0)).toBe('300')
    expect(fix(10 ** (-0.2 * 150 / 10) * 1e3, 3)).toBe('1.000')
    for (const s of ['10⁻²⁴ at 1200 km', '1.44 × 10⁻⁴ at 200 km', '4.43 times the bound at 300 km', '0.94 dB at 10 km', '18.9 cm at 850 nm',
      '49.9%', '16.9% at 850 nm, 4.95% at 1550 nm', '18.4 dB at 20° elevation', '300 dB']) has(s)
    for (const s of ['11.4 photons per gate', '1.58 × 10⁻²', '38.9 cm', '25 × 15 × 4 = 1500', '12.0 dB', '1.2 dB at zenith and 5.7 dB at 10°',
      '6.39 × 10⁻⁶', '1.44 × 10⁻⁶']) expect(JSON_RAW).toContain(s)
  })
})
