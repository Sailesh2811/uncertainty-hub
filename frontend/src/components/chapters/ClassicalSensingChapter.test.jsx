/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Classical Sensing and Noise.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/sensing/classicalNoise.js the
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
import ClassicalSensingChapter from './ClassicalSensingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  E, bandwidthOf, dB, photonEnergy, photonEnergyEv, photonRate, responsivity, photocurrent, shotNoise,
  johnsonCurrent, crossoverCurrent, noiseBudget, shotLimitedSnr, photonCounts, meanSd, johnsonNep, detectivity,
  telegraphCorner, fractionUp, dwellTimes, telegraphPsd, telegraphTrace, switchesIn, trapRates, trapRipple,
  flickerPlusWhite, lockinGain, lockinBandwidth,
} from '../../lib/sensing/classicalNoise.js'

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

const LESSON = 'classical_sensing_and_noise'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const to = (v, d) => Number(v.toFixed(d))
const sig = (v, d = 3) => Number(v.toPrecision(d))
const budget = (ohms, tK = 300) => noiseBudget({ powerW: 1e-6, eta: 0.8, lambdaNm: 1550, ohms, tK, bandwidthHz: 1e6 })

describe('ClassicalSensingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ClassicalSensingChapter page={i} />)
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
      const { container, unmount } = render(<ClassicalSensingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(7)
  })

  it('puts the cover on the first page and the exit panel, pointing on to Ramsey, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ClassicalSensingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ClassicalSensingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/ramsey_interferometry"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/ClassicalSensingChapter\.jsx/)
    expect(json.simulation.type).toBe('photodetector_noise_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    expect(to(responsivity(0.8, 1550), 3)).toBe(1)
    expect(to(E / photonEnergy(1550), 3)).toBe(1.25)
    expect(to(Math.sqrt(bandwidthOf(4) / bandwidthOf(1)), 3)).toBe(0.5)
    expect(to(shotLimitedSnr(100e-6, 1e6) / shotLimitedSnr(1e-6, 1e6), 6)).toBe(100)
    expect(sig(crossoverCurrent(300, 1e3) * 1e6)).toBe(51.7)
    expect(fractionUp({ up: 100, down: 300 })).toBe(0.25)
    expect(trapRipple(trapRates(5, 1, 1e4), 1, 1e4)).toBeLessThan(1.13)
    expect(to(lockinGain(1, 1e4, 1e3), 1)).toBe(30.2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 10 nV/√Hz gives 224 nV at 1 ms and 22.4 nV at 100 ms', () => {
    expect(bandwidthOf(1e-3)).toBe(500)
    expect(sig(10 * Math.sqrt(bandwidthOf(1e-3)))).toBe(224)
    expect(sig(10 * Math.sqrt(bandwidthOf(0.1)))).toBe(22.4)
  })

  it('part 02: 0.800 eV, 7.80 × 10¹⁵ photons/s, 1.000 A/W, 1.00 mA; 0.566, 0.629 and 0.500 A/W', () => {
    expect(sig(photonEnergy(1550) * 1e19, 4)).toBe(1.282)
    expect(to(photonEnergyEv(1550), 3)).toBe(0.8)
    expect(sig(photonRate(1e-3, 1550) / 1e15)).toBe(7.8)
    expect(to(responsivity(0.8, 1550), 3)).toBe(1)
    expect(sig(photocurrent(1e-3, 0.8, 1550) * 1e3)).toBe(1)
    expect(to(responsivity(0.9, 780), 3)).toBe(0.566)
    expect(to(responsivity(1, 780), 3)).toBe(0.629)
    expect(to(responsivity(1, 1550), 3)).toBe(1.25)
    expect(to(responsivity(0.8, 775), 3)).toBe(0.5)
  })

  it('part 03: counts spread 3.13, 10.02, 31.92; 0.566 nA; 64.9 dB and 94.9 dB', () => {
    expect(to(meanSd(photonCounts(10, 2000, 1)).sd, 2)).toBe(3.13)
    expect(to(meanSd(photonCounts(100, 2000, 1)).sd, 2)).toBe(10.02)
    expect(to(meanSd(photonCounts(1000, 2000, 1)).sd, 2)).toBe(31.92)
    const i = photocurrent(1e-6, 0.8, 1550)
    expect(sig(shotNoise(i, 1e6) * 1e9)).toBe(0.566)
    expect(sig(shotLimitedSnr(i, 1e6) / 1e6)).toBe(3.12)
    expect(to(dB(shotLimitedSnr(i, 1e6)), 1)).toBe(64.9)
    expect(to(dB(shotLimitedSnr(photocurrent(1e-3, 0.8, 1550), 1e6)), 1)).toBe(94.9)
  })

  it('part 04: 4.07 nA, 4.11 nA, 47.7 dB, 51.7 µA; 0.129 nA, 0.581 nA, 64.7 dB, 51.7 nA; 15.9 kHz; √75 and 0.689 µA', () => {
    const lo = budget(1e3)
    expect(sig(lo.johnson * 1e9)).toBe(4.07)
    expect(sig(lo.total * 1e9)).toBe(4.11)
    expect(to(lo.snrDb, 1)).toBe(47.7)
    expect(lo.dominant).toBe('johnson')
    expect(sig(crossoverCurrent(300, 1e3) * 1e6)).toBe(51.7)
    const hi = budget(1e6)
    expect(sig(hi.johnson * 1e9)).toBe(0.129)
    expect(sig(hi.total * 1e9)).toBe(0.581)
    expect(to(hi.snrDb, 1)).toBe(64.7)
    expect(to(dB(shotLimitedSnr(hi.signal, 1e6)) - hi.snrDb, 1)).toBe(0.2)
    expect(sig(crossoverCurrent(300, 1e6) * 1e9)).toBe(51.7)
    expect(sig(1 / (2 * Math.PI * 1e6 * 10e-12) / 1e3)).toBe(15.9)
    expect(to(johnsonCurrent(300, 1e3, 1) / johnsonCurrent(4, 1e3, 1), 2)).toBe(8.66)
    expect(sig(crossoverCurrent(4, 1e3) * 1e6)).toBe(0.689)
    expect(budget(1e3, 4).dominant).toBe('shot')
  })

  it('part 05: p 0.25, dwells 3.33 and 10 ms, corner 63.7 Hz, 300 switches expected, seed 1 gives 0.239 and 284', () => {
    const t = { up: 100, down: 300 }
    expect(fractionUp(t)).toBe(0.25)
    expect(sig(dwellTimes(t).up * 1e3)).toBe(3.33)
    expect(sig(dwellTimes(t).down * 1e3)).toBe(10)
    expect(to(telegraphCorner(t), 1)).toBe(63.7)
    expect((2 * 2 * 100 * 300) / 400).toBe(300)
    const tr = telegraphTrace(t, 20000, 1e-4, 1)
    expect(to(tr.reduce((s, x) => s + x, 0) / tr.length, 3)).toBe(0.239)
    expect(switchesIn(tr)).toBe(284)
    expect(telegraphPsd(0, t)).toBeCloseTo(0.001875, 12)
    expect(telegraphPsd(0, { up: 200, down: 200 })).toBeCloseTo(0.0025, 12)
    expect(to(telegraphCorner({ up: 200, down: 200 }), 1)).toBe(63.7)
  })

  it('part 06: 5.05, 2.61, 1.12, 1.03', () => {
    const r = (n) => to(trapRipple(trapRates(n, 1, 1e4), 1, 1e4), 2)
    expect([r(1), r(3), r(5), r(9)]).toEqual([5.05, 2.61, 1.12, 1.03])
  })

  it('part 07: NEP 4.07 and 0.129 pW/√Hz; 2.5 Hz; 316, 500, 10.5 and 16.6 nV; 30.2, 9.54 and 1,001', () => {
    expect(sig(johnsonNep(300, 1e3, 1) * 1e12)).toBe(4.07)
    expect(sig(johnsonNep(300, 1e6, 1) * 1e12)).toBe(0.129)
    expect(sig(detectivity(0.01, johnsonNep(300, 1e3, 1)) / 1e10)).toBe(2.46)
    expect(lockinBandwidth(0.1)).toBe(2.5)
    expect(flickerPlusWhite(1, 1, 1e3)).toBe(1001)
    expect(sig(10 * Math.sqrt(flickerPlusWhite(1, 1, 1e3)))).toBe(316)
    expect(sig(10 * Math.sqrt(flickerPlusWhite(1, 1, 1e3) * 2.5))).toBe(500)
    expect(sig(10 * Math.sqrt(flickerPlusWhite(1e4, 1, 1e3)))).toBe(10.5)
    expect(sig(10 * Math.sqrt(flickerPlusWhite(1e4, 1, 1e3) * 2.5))).toBe(16.6)
    expect(to(lockinGain(1, 1e4, 1e3), 1)).toBe(30.2)
    expect(to(lockinGain(1, 100, 1e3), 2)).toBe(9.54)
  })

  it('part 08: 60 dB in 1 MHz needs 0.320 µA', () => {
    expect(sig(2 * E * 1e6 * 1e6 * 1e6)).toBe(0.32)
    expect(to(dB(shotLimitedSnr(2 * E * 1e6 * 1e6, 1e6)), 6)).toBe(60)
  })
})
