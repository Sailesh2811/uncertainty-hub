/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Optical Links.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/comm/links.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OpticalLinksChapter from './OpticalLinksChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  toDbm, fromDbm, fractionLeft, silicaLoss, lossMinimum, rayleighLoss, gridChannel, channelsIn, spacingNm,
  thzOf, LINK_80, powerBudget, maxSpan, RISE_80, riseTimeBudget, freeSpaceLink, GROUND, SATELLITE, crossover,
  fibreLoss, transmission, divergence, rayleighRange,
} from '../../lib/comm/links.js'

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

const LESSON = 'optical_links'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)
const source = () => readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'OpticalLinksChapter.jsx'), 'utf8')

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<OpticalLinksChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('OpticalLinksChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OpticalLinksChapter page={i} />)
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
      const { container, unmount } = render(<OpticalLinksChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to Transmitters and Modulation, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OpticalLinksChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OpticalLinksChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/transmitters_and_modulation"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/OpticalLinksChapter\.jsx/)
    expect(json.simulation.type).toBe('link_budget_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(toDbm(fromDbm(0) * fractionLeft(20)), -20)
    close(fromDbm(-20), 0.01)
    expect(q[0].answer).toBe('−20 dBm, which is 0.01 mW')
    expect(Math.round(lossMinimum().lambda * 1000)).toBe(1549)
    expect(silicaLoss(1.55).toFixed(1)).toBe('0.2')
    expect(q[1].answer).toContain('about 0.2 dB/km')
    expect(q[2].answer).toBe(`${spacingNm(100, 1550).toFixed(1)} nm`)
    const b = powerBudget()
    expect(q[3].answer).toBe(`${b.margin.toFixed(1)} dB, so it closes`)
    expect(b.closes).toBe(true)
    expect(q[4].answer).toBe(`${riseTimeBudget().dispersionPs} ps`)
    const at = (L) => freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rangeKm: L }).geometricDb
    expect(Math.round(at(1000) - at(100))).toBe(20)
    expect(q[5].answer).toBe('It rises by about 20 dB')
    expect(q[6].answer).toContain('copy an unknown quantum state')
  })

  it('quotes the module numbers in its text', () => {
    const t = allText()
    const missing = [
      '193.4 THz', '1.93 THz', '80,589', '0.336 dB/km', '0.206', '1549 nm', '1.276 dB/km', '16.8 dB', '10.3 dB',
      '1552.52 nm', '0.80 nm', '44 channels', '87 at 50 GHz', '351', '4.38 THz', '1544.53 nm',
      '3.01 dBm', '0.0251', '−16.5 dBm', '22.4 µW', '−18.5 dBm', '14.1 µW', '5.5 dB', '91 km', '1.1 dB',
      '136 ps', '140.7 ps', '18.2 Gb/s', '38.5 ps',
      '9.87 µrad', '5.07 km', '11.1 cm', '4.7 dB', '6.7 dB', '124 km', '2.08 µrad', '2.50 m', '0.109', '12.6 dB', '240 dB',
      '8.7 dB', '2.2 dB', '20.3 km',
    ].filter((s) => !t.includes(s))
    expect(missing).toEqual([])
  }, 30000)

  it('keeps the self-check answers, which render only when opened, in the source', () => {
    const src = source()
    for (const s of ['2,400 times', '−0.5 dB', '10⁻⁴', '0.40 nm', '0.276 dB/km', '64 km', '9.1 Gb/s', '77.0 ps', '11.2 cm', '4.8 dB',
      '27.3 dB', '6.3 dB', '−30.3 dBm']) expect(src).toContain(s)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: bandwidth from a carrier', () => {
    expect(thzOf(1550).toFixed(1)).toBe('193.4')
    expect(Math.round((thzOf(1550) * 1e12 * 0.01) / 2.4e7)).toBe(80589)
    expect(Math.round((thzOf(1550) * 1e12 * 0.01) / (80e9 * 0.01))).toBe(2418)
  })

  it('part 02: the window and the 50 km comparison', () => {
    expect(silicaLoss(1.31).toFixed(3)).toBe('0.336')
    expect((0.336 * 50).toFixed(1)).toBe('16.8')
    expect((0.206 * 50).toFixed(1)).toBe('10.3')
    expect((10 ** 0.65).toFixed(1)).toBe('4.5')
    expect(Math.round(rayleighLoss(0.85) / rayleighLoss(1.55))).toBe(11)
  })

  it('part 03: grid channels and counts', () => {
    expect(gridChannel(0).nm.toFixed(2)).toBe('1552.52')
    expect(gridChannel(10).nm.toFixed(2)).toBe('1544.53')
    expect(channelsIn(1530, 1565, 100)).toHaveLength(44)
    expect(spacingNm(50, 1550).toFixed(2)).toBe('0.40')
  })

  it('part 04: −16.5 dBm is 22.4 µW', () => {
    expect((fromDbm(-16.5) * 1000).toFixed(1)).toBe('22.4')
  })

  it('part 05: the budget, its limit and the PIN receiver', () => {
    expect(maxSpan()).toBe(91)
    expect(maxSpan({ ...LINK_80, sensitivityDbm: -18 })).toBe(64)
    expect(powerBudget({ ...LINK_80, lengthKm: 100 }).margin.toFixed(1)).toBe('1.1')
    expect(powerBudget({ ...LINK_80, sensitivityDbm: -18 }).margin.toFixed(1)).toBe('-0.5')
  })

  it('part 06: the rise-time budget', () => {
    expect(riseTimeBudget().maxGbps.toFixed(1)).toBe('5.0')
    expect(riseTimeBudget({ ...RISE_80, linewidthNm: 0.01 }).maxGbps.toFixed(1)).toBe('18.2')
  })

  it('part 07: the ground link, the satellite and the crossing', () => {
    expect((divergence(0.05, 1550e-9) * 1e6).toFixed(2)).toBe('9.87')
    expect((rayleighRange(0.05, 1550e-9) / 1000).toFixed(2)).toBe('5.07')
    expect(Math.round(crossover(GROUND))).toBe(124)
    expect(freeSpaceLink(SATELLITE).totalDb.toFixed(1)).toBe('12.6')
    expect(fibreLoss(1200) - freeSpaceLink(SATELLITE).totalDb).toBeGreaterThan(200)
  })

  it('part 08: quantum signals fade', () => {
    close(transmission(100), 0.01)
    close(transmission(200), 1e-4)
  })
})
