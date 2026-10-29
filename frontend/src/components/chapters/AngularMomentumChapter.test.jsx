/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Angular Momentum and Spin.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps and captions quote, on the same
 * lib/qm/angularMomentum.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AngularMomentumChapter from './AngularMomentumChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  twoOrders, deg, raiseCoefficient, multiplicity, jLength, jSquared, coneAngleDeg, transverseSpread, mValues,
  probUpAtAngle, sternGerlachChain, expectationS, larmorFrequency, pairAnalysis, PAIR_STATES, singletOpposite,
  singletCorrelation, ylmSquared, commutatorResidual,
} from '../../lib/qm/angularMomentum.js'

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

const LESSON = 'angular_momentum_and_spin'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('AngularMomentumChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<AngularMomentumChapter page={i} />)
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
      const { container, unmount } = render(<AngularMomentumChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, pointing on to identical particles, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<AngularMomentumChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<AngularMomentumChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/identical_particles"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Griffiths')
    expect(last.container.textContent).toContain('Shankar')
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
    expect(json.chapter).toMatch(/AngularMomentumChapter\.jsx/)
    expect(json.simulation.type).toBe('spin_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz answers agree with the physics module', () => {
    const q = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(q[1].answer).toBe(String(multiplicity(1.5)))
    close(raiseCoefficient(1, 0), Math.SQRT2)
    expect(Number(q[3].answer)).toBeCloseTo(probUpAtAngle(deg(90)), 9)
    expect(q[4].answer).toBe(`${(larmorFrequency('proton', 1.5) / 1e6).toFixed(1)} MHz`)
    expect(q[6].answer).toBe(`${jLength(0.5).toFixed(3)}ħ`)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 90° rotations end at (0, −1, 0) and (1, 0, 0), gap √2; under 0.006 at 10°; the algebra holds', () => {
    const r = twoOrders(deg(90))
    close(r.xThenY[1], -1)
    close(r.yThenX[0], 1)
    close(r.gap, Math.SQRT2)
    expect(twoOrders(deg(10)).gap).toBeLessThan(0.006)
    expect(commutatorResidual(0.5)).toBeLessThan(1e-12)
  })

  it('part 02: j = 1 steps √2, j = 3/2 steps √3, 2, √3; 45° and 54.7°; spread ħ² at m = 1; j = 2 has 5 states and √6', () => {
    close(raiseCoefficient(1, -1), Math.SQRT2)
    close(raiseCoefficient(1, 0), Math.SQRT2)
    close(raiseCoefficient(1, 1), 0)
    close(jSquared(1.5), 15 / 4)
    close(raiseCoefficient(1.5, -1.5), Math.sqrt(3))
    close(raiseCoefficient(1.5, -0.5), 2)
    close(raiseCoefficient(1.5, 0.5), Math.sqrt(3))
    expect(coneAngleDeg(1)).toBeCloseTo(45, 6)
    expect(coneAngleDeg(0.5)).toBeCloseTo(54.7, 1)
    close(transverseSpread(1, 1), 1)
    expect(multiplicity(2)).toBe(5)
    expect(raiseCoefficient(2, 0)).toBeCloseTo(2.449, 3)
    expect(mValues(1)).toEqual([1, 0, -1])
  })

  it('part 03: l = 2 gives 5 states, |L| = 2.449, 35.3°; Y20 nodes at 54.7°, Y10 zero on the equator', () => {
    expect(multiplicity(2)).toBe(5)
    expect(jLength(2)).toBeCloseTo(2.449, 3)
    expect(2 / jLength(2)).toBeCloseTo(0.816, 3)
    expect(coneAngleDeg(2)).toBeCloseTo(35.3, 1)
    close(ylmSquared(2, 0, deg(54.7356103)), 0, 6)
    close(ylmSquared(1, 0, Math.PI / 2), 0)
  })

  it('part 04: S² = 3/4, |S| = 0.866; along x the amplitudes are 0.707 and P = 0.5', () => {
    close(jSquared(0.5), 0.75)
    expect(jLength(0.5)).toBeCloseTo(0.866, 3)
    expect(Math.cos(deg(45))).toBeCloseTo(0.707, 3)
    const s = expectationS(deg(90), 0)
    close(s[0], 0.5)
    close(s[1], 0)
    close(s[2], 0)
    close(probUpAtAngle(deg(90)), 0.5)
  })

  it('part 05: cos²(α/2) is 1, ½, 0; chains give 0, 0.25 and 0.422; 60° gives 0.75', () => {
    close(probUpAtAngle(0), 1)
    close(probUpAtAngle(deg(180)), 0)
    close(sternGerlachChain(0, [deg(180)]), 0)
    close(sternGerlachChain(0, [deg(90), deg(180)]), 0.25)
    close(sternGerlachChain(0, [deg(90), 0]), 0.25)
    expect(sternGerlachChain(0, [deg(60), deg(120), deg(180)])).toBeCloseTo(0.422, 3)
    close(probUpAtAngle(deg(60)), 0.75)
    // The recap's self check: z then 120°.
    close(sternGerlachChain(0, [deg(120)]), 0.25)
  })

  it('part 06: 28.0 GHz/T, 42.58 MHz/T, ratio about 660, 23.5 ns, 2.13 kHz, 2.80 GHz, 63.9 MHz', () => {
    expect(larmorFrequency('electron', 1) / 1e9).toBeCloseTo(28.0, 1)
    expect(larmorFrequency('proton', 1) / 1e6).toBeCloseTo(42.58, 2)
    expect(larmorFrequency('electron', 1) / larmorFrequency('proton', 1)).toBeCloseTo(658, 0)
    expect(1e9 / larmorFrequency('proton', 1)).toBeCloseTo(23.5, 1)
    expect(larmorFrequency('proton', 50e-6) / 1e3).toBeCloseTo(2.13, 2)
    expect(larmorFrequency('electron', 0.1) / 1e9).toBeCloseTo(2.80, 2)
    expect(larmorFrequency('proton', 1.5) / 1e6).toBeCloseTo(63.9, 1)
  })

  it('part 07: ↑↓ is half and half with ⟨S²⟩ = 1; the singlet is opposite with cos²(α/2), 0.5 at 90°', () => {
    const a = pairAnalysis(PAIR_STATES.updown.amps)
    close(a.pTriplet, 0.5)
    close(a.pSinglet, 0.5)
    close(a.s2, 1)
    close(pairAnalysis(PAIR_STATES.upup.amps).s2, 2)
    close(pairAnalysis(PAIR_STATES.singlet.amps).s2, 0)
    close(singletOpposite(deg(90)), 0.5)
    close(singletOpposite(0), 1)
    close(singletCorrelation(0), -1)
  })
})
