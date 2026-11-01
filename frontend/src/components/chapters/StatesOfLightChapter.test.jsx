/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at States of Light.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions and the quiz quote, on the same
 * lib/sensing/lightStates.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StatesOfLightChapter from './StatesOfLightChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  coherentDist, thermalDist, squeezedVacuumDist, fockDist, stats, g2Of, g2Fock, varianceThermal, squeezedMean,
  squeezedVarX, squeezedVarP, squeezedVarAt, squeezingDb, rFromDb, afterLoss, survivingDb, maxSurvivingDb,
  dbBelowVacuum, coherentMean, fockQuadVar, thermalQuadVar, g2SqueezedVacuum, relativeNoise, thinned,
  thermalOccupation, H_PLANCK, VACUUM_VAR,
} from '../../lib/sensing/lightStates.js'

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

const LESSON = 'states_of_light'
const C = 2.99792458e8
const EV = 1.602176634e-19

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const db6 = rFromDb(6)

describe('StatesOfLightChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<StatesOfLightChapter page={i} />)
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
      const { container, unmount } = render(<StatesOfLightChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel, pointing on to phase space, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<StatesOfLightChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<StatesOfLightChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/phase_space_and_tomography"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Gerry and P. L. Knight')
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
    expect(json.chapter).toMatch(/StatesOfLightChapter\.jsx/)
    expect(json.simulation.type).toBe('light_states_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[0].answer).toBe(String(varianceThermal(4)))
    // Halving 1/√n̄ needs four times the photons.
    close(relativeNoise(400, 400) / relativeNoise(100, 100), 0.5)
    expect(q[1].answer).toBe('4 times as many')
    close(coherentMean(0).x, 0)
    expect(q[2].answer).toBe('0')
    expect(fockQuadVar(3)).toBe(3.5)
    expect(g2Fock(1)).toBe(0)
    close(squeezedVarX(rFromDb(3)), 0.25, 2)
    expect(q[4].answer).toBe('0.25')
    const sv = squeezedVacuumDist(db6, 30)
    for (let k = 1; k < sv.length; k += 2) expect(sv[k]).toBe(0)
    expect(q[5].answer).toMatch(/^Only even/)
    expect(maxSurvivingDb(0.75)).toBeCloseTo(6.02, 2)
    expect(q[6].answer).toBe('About 6 dB')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 1550 nm gives 0.80 eV and 7.8 × 10¹⁵ photons per second; 532 nm gives 2.7 × 10¹⁵; vacuum noise 0.71', () => {
    const f = C / 1550e-9
    expect(f).toBeCloseTo(1.93e14, -12)
    const e = H_PLANCK * f
    expect(e / EV).toBeCloseTo(0.80, 2)
    expect(1e-3 / e).toBeCloseTo(7.8e15, -14)
    expect(1e-3 / (H_PLANCK * C / 532e-9)).toBeCloseTo(2.7e15, -14)
    expect(Math.sqrt(VACUUM_VAR)).toBeCloseTo(0.71, 2)
  })

  it('Fig. 1: Fock 1 noise 1.22; squeezed 6 dB pinches to 0.35 and swells to 1.41; coherent |α| = 2 peaks at 2.83', () => {
    expect(Math.sqrt(fockQuadVar(1))).toBeCloseTo(1.22, 2)
    expect(Math.sqrt(squeezedVarAt(db6, 0, 0))).toBeCloseTo(0.35, 2)
    expect(Math.sqrt(squeezedVarAt(db6, 0, Math.PI / 2))).toBeCloseTo(1.41, 2)
    expect(coherentMean(2, 0).x).toBeCloseTo(2.83, 2)
  })

  it('part 02: |n⟩ has variance 0 and Var(x) = n + ½: 1.5 for one photon, three times the vacuum; 10.5 for ten', () => {
    expect(stats(fockDist(1, 5)).variance).toBe(0)
    expect(fockQuadVar(0)).toBe(0.5)
    expect(fockQuadVar(1)).toBe(1.5)
    expect(fockQuadVar(10)).toBe(10.5)
    expect(fockQuadVar(1) / VACUUM_VAR).toBe(3)
    expect(1 / Math.SQRT2).toBeCloseTo(0.71, 2)
  })

  it('part 03: |α| = 2 and 4 give relative noise 0.50 and 0.25; 7.8 × 10⁹ photons in 1 µs, ± 8.8 × 10⁴, 1.1 × 10⁻⁵', () => {
    const s2 = stats(coherentDist(2, 80))
    close(s2.mean, 4, 9)
    close(s2.variance, 4, 9)
    close(relativeNoise(4, 4), 0.5)
    close(relativeNoise(16, 16), 0.25)
    const n = (1e-3 / (H_PLANCK * C / 1550e-9)) * 1e-6
    expect(n).toBeCloseTo(7.8e9, -8)
    expect(Math.sqrt(n)).toBeCloseTo(8.8e4, -3)
    expect(relativeNoise(n, n)).toBeCloseTo(1.1e-5, 6)
    expect(relativeNoise(n, n) * 100).toBeCloseTo(0.0011, 4)
  })

  it('part 04: n̄ = 4 gives p(0) 0.200 and variance 20; n̄ = 1 gives 0.500, 0.250, 0.125 and variance 2; thermal occupations', () => {
    const t4 = thermalDist(4, 400)
    expect(t4[0]).toBeCloseTo(0.2, 9)
    close(stats(t4).variance, 20, 6)
    const t1 = thermalDist(1, 10)
    expect([t1[0], t1[1], t1[2]]).toEqual([0.5, 0.25, 0.125])
    close(varianceThermal(1), 2)
    const c1 = coherentDist(1, 10)
    expect(c1[0]).toBeCloseTo(0.368, 3)
    expect(c1[1]).toBeCloseTo(0.368, 3)
    expect(thermalOccupation(5e9, 300)).toBeCloseTo(1250, -1)
    expect(thermalOccupation(5e9, 0.02)).toBeCloseTo(6.2e-6, 7)
    expect(H_PLANCK * 5e14 / (1.380649e-23 * 300)).toBeCloseTo(80, 0)
    // Self check: a 5 GHz mode at 4 K.
    const n4 = thermalOccupation(5e9, 4)
    expect(Math.round(n4)).toBe(16)
    expect(varianceThermal(n4)).toBeGreaterThan(270)
    expect(varianceThermal(n4)).toBeLessThan(290)
  })

  it('part 05: g2(0) is 2, 1, 0 and 0.5; unchanged by loss', () => {
    close(g2Of(thermalDist(1, 400)), 2, 6)
    close(g2Of(coherentDist(2, 80)), 1, 9)
    expect(g2Of(fockDist(1, 4))).toBe(0)
    expect(g2Of(fockDist(2, 4))).toBe(0.5)
    close(g2Of(thinned(thermalDist(4, 300), 0.5)), 2, 6)
  })

  it('part 06: a coherent state with α = 1 sits at 1.41 with product ¼; α = 2i at 2.83 on the p axis; thermal n̄ = 1 has 1.5', () => {
    expect(coherentMean(1, 0).x).toBeCloseTo(1.41, 2)
    close(VACUUM_VAR * VACUUM_VAR, 0.25)
    const c = coherentMean(2, Math.PI / 2)
    close(c.x, 0, 9)
    expect(c.p).toBeCloseTo(2.83, 2)
    expect(thermalQuadVar(1)).toBe(1.5)
  })

  it('part 07: 6 dB is r = 0.691, Var(x) 0.126, Var(p) 1.99, n̄ 0.558, p(0) 0.801, p(2) 0.143, g2 4.79; r = 1 is 8.69 dB and 0.068', () => {
    expect(db6).toBeCloseTo(0.691, 3)
    expect(squeezedVarX(db6)).toBeCloseTo(0.126, 3)
    expect(squeezedVarP(db6)).toBeCloseTo(1.99, 2)
    close(squeezedVarX(db6) * squeezedVarP(db6), 0.25)
    expect(squeezedMean(db6)).toBeCloseTo(0.558, 3)
    const d = squeezedVacuumDist(db6, 20)
    expect(d[0]).toBeCloseTo(0.801, 3)
    expect(d[2]).toBeCloseTo(0.143, 3)
    expect(g2SqueezedVacuum(db6)).toBeCloseTo(4.79, 2)
    expect(squeezingDb(1)).toBeCloseTo(8.69, 2)
    expect(squeezedVarX(1)).toBeCloseTo(0.068, 3)
    expect(squeezedVarX(1) / VACUUM_VAR).toBeCloseTo(0.135, 3)
    // g2 falls towards 3 as squeezing grows.
    expect(g2SqueezedVacuum(rFromDb(12))).toBeLessThan(g2SqueezedVacuum(db6))
  })

  it('part 08: 6 dB through η = 0.6 leaves 0.275 and 2.59 dB; ceiling 3.98 dB; 10 dB in leaves 3.37 dB; η = 0.9 gives 10 dB and 4.87 dB', () => {
    expect(afterLoss(squeezedVarX(db6), 0.6)).toBeCloseTo(0.275, 3)
    expect(survivingDb(db6, 0.6)).toBeCloseTo(2.59, 2)
    expect(maxSurvivingDb(0.6)).toBeCloseTo(3.98, 2)
    expect(survivingDb(rFromDb(10), 0.6)).toBeCloseTo(3.37, 2)
    close(maxSurvivingDb(0.9), 10, 9)
    expect(survivingDb(db6, 0.9)).toBeCloseTo(4.87, 2)
    // Coherent light is untouched in its quadrature noise.
    close(afterLoss(VACUUM_VAR, 0.3), VACUUM_VAR)
    expect(dbBelowVacuum(VACUUM_VAR)).toBe(0)
  })
})
