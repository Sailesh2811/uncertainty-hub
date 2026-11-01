/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Photodetection.
 *
 * Two groups. The first pins every number the worked examples, self checks,
 * captions and recap quote, on the same lib/sensing/photodetection.js the
 * figures and the lab draw from. The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered across
 * the whole chapter, the registry and the page list agree, and the JSON keeps
 * what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PhotodetectionChapter from './PhotodetectionChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  photonRate, photocurrent, responsivity, H_PLANCK, C_LIGHT, coherentDist, fockDist, thermalDist, thin, meanOf,
  varianceOf, fano, g2, clickProbability, multiPhotonShare, darkProbability, measuredRate, hbt, homodyne, quadrature,
  differenceVariance, heterodyne, dbRelShot, rFromDb, deg, measuredSqueezing, squeezingLimit, etaNeeded,
} from '../../lib/sensing/photodetection.js'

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

const LESSON = 'quantum_photodetection'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const sq10 = { kind: 'squeezed', r: rFromDb(10) }

describe('PhotodetectionChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PhotodetectionChapter page={i} />)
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
      const { container, unmount } = render(<PhotodetectionChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PhotodetectionChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PhotodetectionChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/entangled_probes"]')).not.toBeNull()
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/PhotodetectionChapter\.jsx/)
    expect(json.simulation.type).toBe('photodetection_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[1].answer).toBe(thin(coherentDist(4), 0.25)[0].toFixed(3))
    close(g2(thin(fockDist(3, 20), 0.3)), g2(thin(fockDist(3, 20), 0.9)))
    expect(measuredRate(1e7, 50e-9) / 1e6).toBeCloseTo(6.67, 2)
    close(differenceVariance(0.5, 1e6), 1e6)
    close(heterodyne({ kind: 'vacuum' }).x.variance, 1)
    expect(dbRelShot(1)).toBeCloseTo(3.01, 2)
    expect(measuredSqueezing(10, 0.9).squeezed).toBeCloseTo(-7.21, 2)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 1 µW at 1550 nm, 1.282 × 10⁻¹⁹ J, 7.80 × 10¹² per s, 6.24 × 10¹² electrons, 1.00 µA', () => {
    expect((H_PLANCK * C_LIGHT) / 1550e-9 / 1e-19).toBeCloseTo(1.282, 3)
    expect(photonRate(1e-6, 1550e-9) / 1e12).toBeCloseTo(7.80, 2)
    expect((0.8 * photonRate(1e-6, 1550e-9)) / 1e12).toBeCloseTo(6.24, 2)
    expect(photocurrent(1e-6, 1550e-9, 0.8) * 1e6).toBeCloseTo(1.00, 2)
    expect(responsivity(1550e-9, 0.8)).toBeCloseTo(1.00, 2)
  })

  it('part 02: coherent 4 at 0.25 gives P(0) 0.368; |2⟩ at 0.5 gives 0.25, 0.5, 0.25, Fano 0.5, g2 0.5; |1⟩ at 0.6 clicks 0.6', () => {
    expect(thin(coherentDist(4), 0.25)[0]).toBeCloseTo(0.368, 3)
    const f = thin(fockDist(2), 0.5)
    close(f[0], 0.25)
    close(f[1], 0.5)
    close(f[2], 0.25)
    close(varianceOf(f), 0.5)
    close(fano(f), 0.5)
    close(g2(f), 0.5)
    close(g2(fockDist(2)), 0.5)
    close(g2(thin(coherentDist(2, 60), 0.5)), 1, 6)
    close(g2(thin(thermalDist(2, 300), 0.5)), 2, 6)
    close(meanOf(thin(coherentDist(2, 60), 0.5)), 1, 9)
    close(clickProbability(fockDist(1), 0.6), 0.6)
  })

  it('part 03: dark probability 10⁻⁷ and 10⁻⁵; dead time 952,381 (4.8%) and 6.67 × 10⁶ (33%); saturation 2 × 10⁷', () => {
    close(darkProbability(100, 1e-9), 1e-7, 15)
    close(darkProbability(1000, 10e-9), 1e-5, 15)
    expect(Math.round(measuredRate(1e6, 50e-9))).toBe(952381)
    expect(1 - 1 / 1.05).toBeCloseTo(0.048, 3)
    expect(measuredRate(1e7, 50e-9) / 1e6).toBeCloseTo(6.67, 2)
    expect(1 - 1 / 1.5).toBeCloseTo(0.333, 3)
    close(1 / 50e-9, 2e7, 3)
  })

  it('part 04: 4.9% multi-photon at μ = 0.1; HBT g2 0.0008, 1, 1.9524; P1 0.250075, Pc 5.0 × 10⁻⁵', () => {
    expect(multiPhotonShare(0.1)).toBeCloseTo(0.049, 3)
    const one = hbt(fockDist(1), 0.5, 1e-4)
    expect(one.p1).toBeCloseTo(0.250075, 6)
    expect(one.pc / 1e-5).toBeCloseTo(5.0, 2)
    expect(one.g2).toBeCloseTo(0.0008, 4)
    expect(hbt(fockDist(1), 0.5).g2).toBe(0)
    close(hbt(coherentDist(0.1), 0.5, 1e-4).g2, 1)
    expect(hbt(thermalDist(0.1, 80), 0.5).g2.toFixed(4)).toBe('1.9524')
    close(clickProbability(coherentDist(2, 60), 0.5), 1 - Math.exp(-1), 9)
  })

  it('part 05: shot noise 10⁶, 10 dB gives 10⁵, ±10 dB at 0 and 90°, coherent mean 2.828 and 4,000; thermal 4.77 dB', () => {
    close(differenceVariance(homodyne({ kind: 'vacuum' }, 0).variance, 1e6), 1e6)
    close(homodyne(sq10, 0).variance, 0.05)
    close(differenceVariance(homodyne(sq10, 0).variance, 1e6), 1e5)
    expect(dbRelShot(homodyne(sq10, 0).variance)).toBeCloseTo(-10, 9)
    expect(dbRelShot(homodyne(sq10, Math.PI / 2).variance)).toBeCloseTo(10, 9)
    const coh = quadrature({ kind: 'coherent', alpha: 2, phase: 0 }, 0)
    expect(coh.mean).toBeCloseTo(2.828, 3)
    expect(Math.sqrt(2e6) * coh.mean).toBeCloseTo(4000, 6)
    close(homodyne({ kind: 'coherent', alpha: 2, phase: 0 }, deg(73), 0.7).variance, 0.5)
    expect(dbRelShot(homodyne({ kind: 'thermal', nbar: 1 }, 0).variance)).toBeCloseTo(4.77, 2)
  })

  it('part 06: heterodyne vacuum 1 (+3.01 dB); 10 dB squeezed reads 0.55 and 5.5, −2.60 dB; coherent mean 2.828, variance 1', () => {
    const v = heterodyne({ kind: 'vacuum' })
    close(v.x.variance, 1)
    expect(dbRelShot(1)).toBeCloseTo(3.01, 2)
    const s = heterodyne(sq10)
    close(s.x.variance, 0.55)
    close(s.p.variance, 5.5)
    expect(10 * Math.log10(0.55)).toBeCloseTo(-2.60, 2)
    const c = heterodyne({ kind: 'coherent', alpha: 2, phase: 0 })
    expect(c.x.mean).toBeCloseTo(2.828, 3)
    close(c.p.mean, 0)
    close(c.x.variance, 1)
  })

  it('part 07: 10 dB at 0.9 gives −7.21 and +9.59; floors −10 and −13.01; 15 dB needs 0.968; 20 dB at 0.95 gives −12.25', () => {
    const m = measuredSqueezing(10, 0.9)
    expect(m.squeezed).toBeCloseTo(-7.21, 2)
    expect(m.anti).toBeCloseTo(9.59, 2)
    expect(0.9 * 0.1 + 0.1).toBeCloseTo(0.19, 12)
    expect(0.9 * 10 + 0.1).toBeCloseTo(9.1, 12)
    close(squeezingLimit(0.9), -10)
    expect(squeezingLimit(0.95)).toBeCloseTo(-13.01, 2)
    expect(etaNeeded(15)).toBeCloseTo(0.968, 3)
    expect(measuredSqueezing(20, 0.95).squeezed).toBeCloseTo(-12.25, 2)
    // A 10% loss costs under 3 dB of squeezing but under 0.5 dB of anti-squeezing.
    expect(10 + m.squeezed).toBeLessThan(3)
    expect(10 - m.anti).toBeLessThan(0.5)
  })
})
