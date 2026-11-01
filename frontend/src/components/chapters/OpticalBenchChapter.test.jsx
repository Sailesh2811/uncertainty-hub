/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Optical Bench.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and the quiz quote, on the same
 * lib/lab/optics.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OpticalBenchChapter from './OpticalBenchChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  rayleighRange, beamRadius, divergence, malus, deg, transmitted, through, H, V, describePolarisation, stokes,
  variableSplit, spacing, gratingAngle, maxOrder, wavelengthFromAngle, linesToResolve, sourceLc, coherenceLength,
  visibilityAt, fringesFor, wavelengthFromFringes, travelFromFringes, machZehnder, mzVisibility,
  balanceVisibility, photonCounts,
} from '../../lib/lab/optics.js'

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

const LESSON = 'optical_bench'
const HENE = 632.8e-9

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('OpticalBenchChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<OpticalBenchChapter page={i} />)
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
      const { container, unmount } = render(<OpticalBenchChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page, and on the practice page an exit that ends the first lab course and points on', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<OpticalBenchChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<OpticalBenchChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('so does the first lab course')
    for (const id of ['quantum_key_distribution', 'photonic_computing', 'states_of_light']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    expect(last.container.querySelector('a[href="/labs"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Saleh and M. C. Teich')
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
    expect(json.chapter).toMatch(/OpticalBenchChapter\.jsx/)
    expect(json.simulation.type).toBe('optical_bench_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(transmitted('H', [{ type: 'polariser', angle: 30 }]), 0.75)
    expect(q[0].answer).toBe('0.75 mW')
    close(transmitted('unpolarised', [{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 45 }, { type: 'polariser', angle: 90 }]), 1 / 8)
    expect(q[1].answer).toBe('1/8')
    const out = describePolarisation(through(H, [{ type: 'hwp', angle: 22.5 }]))
    expect(out.kind).toBe('linear')
    close(out.angle, 45, 6)
    expect(q[2].answer).toBe('Linear polarisation at 45°')
    close(variableSplit(30), 0.25)
    expect(q[3].answer).toBe('0.25')
    expect(gratingAngle(1, HENE, spacing(600)).toFixed(1)).toBe('22.3')
    expect(gratingAngle(2, HENE, spacing(600)).toFixed(1)).toBe('49.4')
    expect(gratingAngle(1, 532e-9, spacing(600)).toFixed(1)).toBe('18.6')
    expect(q[4].answer).toBe('22.3°')
    expect(fringesFor(31.64e-6, HENE)).toBe(100)
    expect(q[5].answer).toBe('100')
    close(machZehnder(0, mzVisibility(0, 1, 60)).a, 0.75)
    close(machZehnder(180, mzVisibility(0, 1, 60)).a, 0.25)
    expect(q[6].answer).toBe('0.75')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: zR = 1.24 m, 2.08 mm at 5 m, 0.40 mrad, and four times the range for twice the waist', () => {
    expect(rayleighRange(0.5e-3, HENE).toFixed(2)).toBe('1.24')
    expect((5 / rayleighRange(0.5e-3, HENE)).toFixed(2)).toBe('4.03')
    expect((beamRadius(5, 0.5e-3, HENE) * 1e3).toFixed(2)).toBe('2.08')
    expect((divergence(0.5e-3, HENE) * 1e3).toFixed(2)).toBe('0.40')
    expect(rayleighRange(1e-3, HENE).toFixed(2)).toBe('4.96')
    close(rayleighRange(0.25e-3, HENE) / rayleighRange(0.5e-3, HENE), 0.25)
  })

  it('part 02: half, a quarter, an eighth; 0.094 with the middle at 30°; 0.25 at 60°', () => {
    const lamp = (els) => transmitted('unpolarised', els)
    close(lamp([{ type: 'polariser', angle: 0 }]), 0.5)
    close(lamp([{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 45 }]), 0.25)
    close(lamp([{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 90 }]), 0)
    expect(lamp([{ type: 'polariser', angle: 0 }, { type: 'polariser', angle: 30 }, { type: 'polariser', angle: 90 }]).toFixed(3)).toBe('0.094')
    close(malus(deg(30)), 0.75)
    close(malus(deg(60)), 0.25)
  })

  it('part 03: half wave at 22.5° and 45°, quarter wave at 45° and 30°, circular light gives a half at any angle', () => {
    expect(describePolarisation(through(H, [{ type: 'hwp', angle: 45 }])).angle).toBeCloseTo(90, 6)
    expect(describePolarisation(through(H, [{ type: 'qwp', angle: 45 }])).kind).toBe('circular')
    expect(stokes(through(H, [{ type: 'qwp', angle: 30 }])).s3.toFixed(2)).toBe('0.87')
    for (const a of [0, 30, 60, 90]) close(transmitted('H', [{ type: 'qwp', angle: 45 }, { type: 'polariser', angle: a }]), 0.5)
    close(transmitted('H', [{ type: 'qwp', angle: 45 }, { type: 'qwp', angle: 45 }, { type: 'polariser', angle: 90 }]), 1)
    // Vertical light through a half wave plate at 30° leaves at 2θ − α = −30°, the line at 150°.
    expect(describePolarisation(through(V, [{ type: 'hwp', angle: 30 }])).angle).toBeCloseTo(150, 6)
  })

  it('part 04: 50:50 at 22.5°, 25:75 at 30°, 0.883 at 10°', () => {
    close(variableSplit(0), 1)
    close(variableSplit(22.5), 0.5)
    close(variableSplit(45), 0)
    expect(variableSplit(10).toFixed(3)).toBe('0.883')
    expect((1 - variableSplit(10)).toFixed(3)).toBe('0.117')
  })

  it('part 05: d = 1.667 µm, 532 nm and 633 nm, two orders, 982 and 491 lines, no second order at 1200 per mm', () => {
    const d = spacing(600)
    expect((d * 1e6).toFixed(3)).toBe('1.667')
    expect((wavelengthFromAngle(18.6, 1, d) * 1e9).toFixed(0)).toBe('532')
    expect((wavelengthFromAngle(22.31, 1, d) * 1e9).toFixed(0)).toBe('633')
    expect((d / HENE).toFixed(1)).toBe('2.6')
    expect(maxOrder(HENE, d)).toBe(2)
    expect(linesToResolve(589e-9, 0.6e-9, 1)).toBe(982)
    expect(linesToResolve(589e-9, 0.6e-9, 2)).toBe(491)
    expect(2e-3 * 600 * 1e3).toBe(1200)
    expect(gratingAngle(1, 633e-9, spacing(1200)).toFixed(1)).toBe('49.4')
    expect(gratingAngle(2, HENE, spacing(1200))).toBeNull()
    expect((spacing(1200) * 1e6).toFixed(3)).toBe('0.833')
  })

  it('part 06: 79 fringes give 632.9 nm; Lc of 0.20 m, 1.0 mm, 19.8 µm; LED visibility 0.604 and 0.365', () => {
    expect(fringesFor(25e-6, HENE)).toBe(79)
    expect((2 * 25e-6 / HENE).toFixed(2)).toBe('79.01')
    expect((wavelengthFromFringes(25e-6, 79) * 1e9).toFixed(1)).toBe('632.9')
    expect(sourceLc('hene').toFixed(2)).toBe('0.20')
    expect((sourceLc('diode') * 1e3).toFixed(1)).toBe('1.0')
    expect((sourceLc('led') * 1e6).toFixed(1)).toBe('19.8')
    expect((coherenceLength(630e-9, 20e-9) * 1e6).toFixed(1)).toBe('19.8')
    expect(visibilityAt(10e-6, sourceLc('led')).toFixed(3)).toBe('0.604')
    expect(visibilityAt(20e-6, sourceLc('led')).toFixed(3)).toBe('0.365')
    close(travelFromFringes(100, HENE), 31.64e-6, 12)
  })

  it('part 07: 0.75 and 0.25 at 60°; β = 60° halves V; 0.523 for the LED example; 0.80 for 80:20; 764 photons', () => {
    close(machZehnder(60, 1).a, 0.75)
    close(machZehnder(60, 1).b, 0.25)
    close(machZehnder(0, 1).a, 1)
    close(machZehnder(180, 1).b, 1)
    close(mzVisibility(0, 1, 60), 0.5)
    close(mzVisibility(0, 1, 90), 0, 12)
    expect(Math.exp(-10 / 19.845).toFixed(3)).toBe('0.604')
    expect(Math.cos(deg(30)).toFixed(3)).toBe('0.866')
    expect(mzVisibility(10e-6, sourceLc('led'), 30).toFixed(3)).toBe('0.523')
    expect(balanceVisibility(0.8, 0.2).toFixed(2)).toBe('0.80')
    const run = photonCounts(1000, 60, 1, 1)
    expect([run.a, run.b]).toEqual([764, 236])
    expect(Math.sqrt(1000 * 0.75 * 0.25).toFixed(0)).toBe('14')
  })

  it('part 08: 3 Michelson fringes and 1 Mach-Zehnder fringe for 1 µm', () => {
    expect(fringesFor(1e-6, HENE)).toBe(3)
    expect((2e-6 / HENE).toFixed(2)).toBe('3.16')
    expect((1e-6 / HENE).toFixed(2)).toBe('1.58')
  })
})
