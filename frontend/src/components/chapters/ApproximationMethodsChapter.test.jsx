/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Perturbation and Variational Methods.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps, captions and quiz quote, on the same
 * lib/qm/approximation.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ApproximationMethodsChapter from './ApproximationMethodsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  twoLevel, twoLevelGround, exactOscillator, quarticFirst, quarticSecond, quarticSecondCoeff, x4Diagonal,
  linearSecond, perturb, xMatrix, oscLevels, gaussianEnergy, bestGaussian, exactGround, mixedTrialEnergy,
  percentAbove, dispersive, eigSym, rad,
} from '../../lib/qm/approximation.js'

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

const LESSON = 'approximation_methods'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const ground = (l) => exactOscillator(l, 'quartic')[0]

describe('ApproximationMethodsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ApproximationMethodsChapter page={i} />)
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
      const { container, unmount } = render(<ApproximationMethodsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel, pointing on to angular momentum, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ApproximationMethodsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ApproximationMethodsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/angular_momentum_and_spin"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Griffiths')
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
    expect(json.chapter).toMatch(/ApproximationMethodsChapter\.jsx/)
    expect(json.simulation.type).toBe('perturbation_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('keys the quiz to the maths module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    close(twoLevel(1, 0.1).secondA, -0.01)
    expect(quiz[1].answer).toBe('−0.01')
    expect(twoLevel(1, 0.1).exactA).toBeCloseTo(-0.0099, 4)
    close(quarticFirst(0, 0.2), 0.65)
    expect(quiz[3].answer).toBe('0.65')
    expect(ground(0.2)).toBeCloseTo(0.6024, 4)
    const deg = eigSym([[0, 0.05], [0.05, 0]]).values
    close(deg[0], -0.05)
    close(deg[1], 0.05)
    expect(quiz[5].answer).toBe('+0.05 and −0.05')
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: two levels split as Δ/2 ± √(Δ²/4 + g²); the oscillator levels are n + ½', () => {
    const r = twoLevel(1, 0.1)
    close(r.exact[0], 0.5 - Math.sqrt(0.25 + 0.01))
    expect(oscLevels(4)).toEqual([0.5, 1.5, 2.5, 3.5])
  })

  it('part 02: ⟨n|x⁴|n⟩ = 3/4 and 15/4; 0.575 against 0.5591; 1.875 against 1.7695', () => {
    close(x4Diagonal(0), 0.75)
    close(x4Diagonal(1), 3.75)
    close(quarticFirst(0, 0.1), 0.575)
    expect(ground(0.1)).toBeCloseTo(0.5591, 4)
    expect(quarticFirst(0, 0.1) - ground(0.1)).toBeCloseTo(0.016, 3)
    close(quarticFirst(1, 0.1), 1.875)
    expect(exactOscillator(0.1, 'quartic')[1]).toBeCloseTo(1.7695, 4)
    expect(quarticFirst(1, 0.1) - exactOscillator(0.1, 'quartic')[1]).toBeCloseTo(0.105, 3)
    expect((quarticFirst(1, 0.1) - exactOscillator(0.1, 'quartic')[1]) / (quarticFirst(0, 0.1) - ground(0.1))).toBeGreaterThan(6)
    // Self check: x has zero first-order shift.
    const p = perturb(oscLevels(10), xMatrix(10))
    for (let n = 0; n < 5; n += 1) close(p.first[n], 0)
  })

  it('part 03: −0.0100 against −0.0099, mixing −0.1 against −0.099; −21/8; 3.27 MHz; the self check −0.01', () => {
    const r = twoLevel(1, 0.1)
    close(r.secondA, -0.01)
    expect(r.exactA).toBeCloseTo(-0.0099, 4)
    expect(Math.sqrt(0.25 + 0.01)).toBeCloseTo(0.5099, 4)
    close(r.mixA, -0.1)
    const v = twoLevelGround(1, 0.1)
    expect(v.ca).toBeCloseTo(0.995, 3)
    expect(v.cb / v.ca).toBeCloseTo(-0.099, 3)
    close(quarticSecondCoeff(0), -21 / 8)
    expect(dispersive(70, 1500)).toBeCloseTo(3.27, 2)
    const e = [0, 2, -1]
    const V = [[0, 0.2, 0.1], [0.2, 0, 0], [0.1, 0, 0]]
    close(perturb(e, V).second[0], -0.01)
    // Caption: second order within 10% of the lower level up to g = 0.3.
    const g3 = twoLevel(1, 0.3)
    expect(Math.abs((g3.secondA - g3.exactA) / g3.exactA)).toBeLessThan(0.1)
    const g35 = twoLevel(1, 0.35)
    expect(Math.abs((g35.secondA - g35.exactA) / g35.exactA)).toBeGreaterThan(0.1)
  })

  it('part 04: the linear term drops every level by 0.125; the quartic series turns at λ ≈ 0.16', () => {
    const lin = exactOscillator(0.5, 'linear')
    expect(lin.slice(0, 3).map((v) => Number(v.toFixed(6)))).toEqual([0.375, 1.375, 2.375])
    close(linearSecond(0, 0.5), 0.375)
    expect(ground(0.01)).toBeCloseTo(0.507256, 6)
    expect(ground(0.1)).toBeCloseTo(0.559146, 6)
    expect(ground(0.3)).toBeCloseTo(0.637992, 6)
    expect(quarticFirst(0, 0.01) - ground(0.01)).toBeCloseTo(0.0002, 4)
    expect(Math.abs(quarticSecond(0, 0.01) - ground(0.01))).toBeCloseTo(0.00002, 5)
    expect(quarticSecond(0, 0.01)).toBeCloseTo(0.507237, 6)
    // λ = 0.1: second still closer. λ = 0.3: first closer; second-order term −0.236 beats first 0.225.
    const err = (l) => [Math.abs(quarticFirst(0, l) - ground(l)), Math.abs(quarticSecond(0, l) - ground(l))]
    expect(err(0.1)[1]).toBeLessThan(err(0.1)[0])
    expect(err(0.15)[1]).toBeLessThan(err(0.15)[0])
    expect(err(0.17)[1]).toBeGreaterThan(err(0.17)[0])
    expect(err(0.3)[1]).toBeGreaterThan(err(0.3)[0])
    expect(quarticSecondCoeff(0) * 0.09).toBeCloseTo(-0.236, 3)
    close(0.3 * x4Diagonal(0), 0.225)
    expect(quarticFirst(0, 0.3)).toBeCloseTo(0.725, 4)
    expect(quarticSecond(0, 0.3)).toBeCloseTo(0.4888, 4)
    expect(ground(0.3)).toBeCloseTo(0.6380, 4)
    // Self check: terms shrink by about 30 at λ = 0.01.
    expect(0.0075 / (-quarticSecondCoeff(0) * 0.0001)).toBeCloseTo(28.6, 1)
  })

  it('part 05: Δ = 0.05 gives −0.200 against −0.078; Δ = 0 splits by 2g; the self check 0.4 and 0.2', () => {
    const r = twoLevel(0.05, 0.1)
    close(r.secondA, -0.2)
    expect(r.exactA).toBeCloseTo(-0.078, 3)
    expect(Math.sqrt(0.000625 + 0.01)).toBeCloseTo(0.103, 3)
    const d0 = twoLevel(0, 0.1)
    close(d0.exact[0], -0.1)
    close(d0.split, 0.2)
    const sc = eigSym([[0.3, 0.1], [0.1, 0.3]]).values
    close(sc[0], 0.2)
    close(sc[1], 0.4)
  })

  it('part 06: cos 30° and sin 30° weights 0.75 and 0.25 give ⟨H⟩ = 1.0', () => {
    close(Math.cos(rad(30)) ** 2, 0.75)
    close(mixedTrialEnergy(rad(30)), 1)
    close(mixedTrialEnergy(0), 0.5)
  })

  it('part 07: b = 0.742, 0.4543 + 0.2271 = 0.6814, 2.0% above 0.6680; 0.5603 against 0.5591 and 0.5488', () => {
    close(gaussianEnergy(1, 0, 1), 1)
    const best = bestGaussian(0, 1)
    expect(best.b).toBeCloseTo(0.742, 3)
    expect(1 / (4 * best.b ** 2)).toBeCloseTo(0.4543, 4)
    expect((3 * best.b ** 4) / 4).toBeCloseTo(0.2271, 4)
    expect(best.E).toBeCloseTo(0.6814, 4)
    expect(exactGround(0, 1)).toBeCloseTo(0.6680, 4)
    expect(percentAbove(best.E, exactGround(0, 1))).toBeCloseTo(2.0, 1)
    const anh = bestGaussian(1, 0.1)
    expect(anh.E).toBeCloseTo(0.5603, 4)
    expect(exactGround(1, 0.1)).toBeCloseTo(0.5591, 4)
    expect(percentAbove(anh.E, exactGround(1, 0.1))).toBeCloseTo(0.2, 1)
    expect(quarticSecond(0, 0.1)).toBeCloseTo(0.54875, 5)
    expect((exactGround(1, 0.1) - quarticSecond(0, 0.1)) / exactGround(1, 0.1) * 100).toBeCloseTo(1.9, 1)
    const harm = bestGaussian(1, 0)
    close(harm.b, 1, 6)
    close(harm.E, 0.5, 9)
  })
})
