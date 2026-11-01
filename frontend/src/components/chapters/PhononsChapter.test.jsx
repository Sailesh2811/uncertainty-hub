/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Phonons.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/solid/phonons.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhononsChapter from './PhononsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  monoOmega, omegaMax, groupVelocity, phaseVelocity, soundSpeed, foldToZone, allowedK, ringFrequencies,
  diatomicOmega, zoneEdge, opticalTop, diatomicMode, branchCount, dos1d, modesBelow, dosDebye,
  debyeFraction, einsteinFraction, debyeT3Fraction, molar, R_GAS, DEBYE_TEMPERATURES, COPPER_CHAIN,
  kelvinOf, meanPhotons,
} from '../../lib/solid/phonons.js'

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

const LESSON = 'phonons'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const f3 = (v) => v.toFixed(3)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<PhononsChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('PhononsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhononsChapter page={i} />)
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
      const { container, unmount } = render(<PhononsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to Electrons in Solids, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PhononsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PhononsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/electrons_in_solids"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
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
    expect(json.chapter).toMatch(/PhononsChapter\.jsx/)
    expect(json.simulation.type).toBe('phonon_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(String(omegaMax({ C: 4, M: 1 })))
    expect(q[1].answer).toBe(`${(foldToZone(2.5 * Math.PI) / Math.PI).toFixed(1)}π/a`)
    close(groupVelocity(Math.PI), 0)
    expect(q[2].answer).toBe('Zero')
    const z = zoneEdge({ C: 1, M1: 2, M2: 1 })
    expect(q[3].answer).toBe(`${z.low} and ${z.high.toFixed(3)}`)
    expect(diatomicMode(0, 'optical').ratio).toBeLessThan(0)
    expect(q[4].answer).toContain('Opposite')
    const b = branchCount(2)
    expect(q[5].answer).toBe(`${b.acoustic} acoustic and ${b.optical} optical`)
    expect(Math.abs(debyeFraction(0.02, 1) / debyeT3Fraction(0.02, 1) - 1)).toBeLessThan(1e-4)
    expect(q[6].answer).toBe('As T³')
  })

  it('quotes the module numbers in its text', () => {
    const t = allText()
    const missing = [
      '1.414', '1.571', '0.707', '0.900', '3,940 m/s', '4.9 THz', '1.732', '1 to 1.414',
      '0, 0.765, 0.765, 1.414, 1.414, 1.848, 1.848 and 2', '0.318', '0.368', '3.187', '24.94 J/(mol K)',
      '0.0758', '0.0045', '0.0779', '23.4 J/(mol K)', '0.385 J/(mol K)', '0.166', '4.1 J/(mol K)',
      '0.240 K', '6.2 × 10', '1,250', '0.82', '1944',
    ].filter((s) => !t.includes(s))
    expect(missing).toEqual([])
  }, 30000)
})

describe('the numbers the chapter quotes', () => {
  it('part 01: ω at π/2a is 1.414, against 1.571 on the straight line; 2 at the zone edge', () => {
    expect(f3(monoOmega(Math.PI / 2))).toBe('1.414')
    expect(f3(Math.PI / 2)).toBe('1.571')
    close(monoOmega(Math.PI), 2)
  })

  it('part 02: 2.5π/a and −1.5π/a fold to 0.5π/a; 1.9π/a folds to −0.1π/a', () => {
    close(foldToZone(2.5 * Math.PI), Math.PI / 2)
    close(foldToZone(-1.5 * Math.PI), Math.PI / 2)
    expect((foldToZone(1.9 * Math.PI) / Math.PI).toFixed(2)).toBe('-0.10')
  })

  it('part 03: velocities 0.707 and 0.900; the illustrative copper chain', () => {
    expect(f3(groupVelocity(Math.PI / 2))).toBe('0.707')
    expect(f3(phaseVelocity(Math.PI / 2))).toBe('0.900')
    close(soundSpeed(), 1)
    expect(Math.round(soundSpeed(COPPER_CHAIN))).toBe(3940)
    expect((omegaMax(COPPER_CHAIN) / (2 * Math.PI) / 1e12).toFixed(1)).toBe('4.9')
  })

  it('part 04: optical top √3, gap 1 to 1.414, ratio −2', () => {
    expect(f3(opticalTop())).toBe('1.732')
    const z = zoneEdge()
    expect(f3(z.low)).toBe('1.000')
    expect(f3(z.high)).toBe('1.414')
    close(diatomicMode(0, 'optical').ratio, -2)
    close(zoneEdge({ M1: 1, M2: 1 }).gap, 0)
  })

  it('part 05: the eight modes of a ring of eight atoms', () => {
    expect(ringFrequencies(new Array(8).fill(1)).map(f3)).toEqual(['0.000', '0.765', '0.765', '1.414', '1.414', '1.848', '1.848', '2.000'])
    expect(allowedK(8)).toHaveLength(8)
    expect(branchCount(3)).toEqual({ acoustic: 3, optical: 6, total: 9 })
  })

  it('part 06: a third of the modes below half the top, and the density values', () => {
    close(modesBelow(1), 1 / 3)
    expect(f3(dos1d(1e-9))).toBe('0.318')
    expect(f3(dos1d(1))).toBe('0.368')
    expect(f3(dos1d(1.99))).toBe('3.187')
    close(dosDebye(1, 2), 9 / 8)
  })

  it('part 07: Dulong-Petit, the two models at 0.1θ, copper, diamond and lead', () => {
    expect((3 * R_GAS).toFixed(2)).toBe('24.94')
    expect(debyeFraction(0.1, 1).toFixed(4)).toBe('0.0758')
    expect(einsteinFraction(0.1, 1).toFixed(4)).toBe('0.0045')
    expect(debyeT3Fraction(0.1, 1).toFixed(4)).toBe('0.0779')
    expect(Math.round((12 * Math.PI ** 4 / 5) * R_GAS)).toBe(1944)
    const cu = DEBYE_TEMPERATURES.copper.theta
    expect((300 / cu).toFixed(3)).toBe('0.875')
    expect(debyeFraction(300, cu).toFixed(3)).toBe('0.938')
    expect(molar(debyeFraction(300, cu)).toFixed(1)).toBe('23.4')
    expect(molar(debyeFraction(20, cu)).toFixed(3)).toBe('0.385')
    expect(molar(debyeT3Fraction(20, cu)).toFixed(3)).toBe('0.385')
    expect(Math.round(molar(debyeFraction(300, cu)) / molar(debyeFraction(20, cu)))).toBe(61)
    const d = DEBYE_TEMPERATURES.diamond.theta
    expect((300 / d).toFixed(3)).toBe('0.135')
    expect(debyeFraction(300, d).toFixed(3)).toBe('0.166')
    expect(molar(debyeFraction(300, d)).toFixed(1)).toBe('4.1')
    const pb = DEBYE_TEMPERATURES.lead.theta
    expect((300 / pb).toFixed(1)).toBe('2.9')
    expect(debyeFraction(300, pb).toFixed(3)).toBe('0.994')
  })

  it('part 08: thermal phonons at 5 GHz and 5 THz, and an ion mode at 1 MHz', () => {
    expect(kelvinOf(5e9).toFixed(3)).toBe('0.240')
    expect(Math.round(kelvinOf(5e9) / 0.02)).toBe(12)
    expect(meanPhotons(5e9, 0.02).toExponential(1)).toBe('6.2e-6')
    expect(Math.round(meanPhotons(5e9, 300))).toBe(1250)
    expect(meanPhotons(5e12, 300).toFixed(2)).toBe('0.82')
    expect(Math.round(kelvinOf(1e6) * 1e6)).toBe(48)
    expect(Math.round(meanPhotons(1e6, 0.02) / 100) * 100).toBe(400)
    expect(Math.round(300 / 0.02)).toBe(15000)
  })

  it('diatomic branches at the zone edge are the ones the gap is drawn between', () => {
    const e = diatomicOmega(Math.PI)
    close(e.acoustic, zoneEdge().low)
    close(e.optical, zoneEdge().high)
  })
})
