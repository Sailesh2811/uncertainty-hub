/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Complex Numbers.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * self checks quote against lib/toolkit/complexNumbers.js, the module the
 * figures and the lab draw from. The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered
 * across the whole chapter, the registry and the page list agree, and the
 * JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComplexNumbersChapter from './ComplexNumbersChapter.jsx'
import CxTimesI from './figures/CxTimesI.jsx'
import CxAngle from './figures/CxAngle.jsx'
import CxPhase from './figures/CxPhase.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  cx, I, add, mul, conj, abs, abs2, argDeg, naiveArgDeg, expi, fromPolar, div, powersOf, quarterTurns,
  interference, equalInterference, relativePhaseState, withGlobalPhase, outcomeProbs, plusProb,
} from '../../lib/toolkit/complexNumbers.js'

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

const LESSON = 'complex_numbers'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const same = (z, w, d = 9) => { close(z.re, w.re, d); close(z.im, w.im, d) }

describe('ComplexNumbersChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<ComplexNumbersChapter page={i} />)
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
      const { container, unmount } = render(<ComplexNumbersChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<ComplexNumbersChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<ComplexNumbersChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toEqual([
      'part-plane', 'part-arithmetic', 'part-polar', 'part-euler',
      'part-conjugate', 'part-phase', 'part-amplitudes', 'part-recap',
    ])
  })

  it('keeps the JSON to what the practice page needs, with a numeric drill on every question', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('beginner')
    expect(json.chapter).toMatch(/ComplexNumbersChapter\.jsx/)
    expect(json.simulation.type).toBe('complex_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      expect(typeof q.drill.answer).toBe('number')
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz drills agree with the maths module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const got = [
      abs(cx(3, 4)),
      mul(cx(1, 2), cx(3, -1)).re,
      argDeg(I),
      abs(cx(Math.cos(1), Math.sin(1))),
      abs2(cx(1, 1)),
      interference(cx(1, 0), expi(180)),
      outcomeProbs(withGlobalPhase([cx(0.6, 0), cx(0, 0.8)], 40))[0],
    ]
    json.quiz.forEach((q, i) => expect(Math.abs(got[i] - q.drill.answer)).toBeLessThan(1e-9))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: i³ = −i, i⁴ = 1', () => {
    const p = powersOf(cx(1, 0), I, 5)
    same(p[3], cx(0, -1))
    same(p[4], cx(1, 0))
    same(p[5], I)
  })

  it('part 02: (2 + 3i) + (1 − i) = 3 + 2i; (1 + 2i)(3 − i) = 5 + 5i; i(3 + 2i) = −2 + 3i at √13', () => {
    same(add(cx(2, 3), cx(1, -1)), cx(3, 2))
    same(mul(cx(1, 2), cx(3, -1)), cx(5, 5))
    const [, iz, i2z, i3z] = quarterTurns(cx(3, 2))
    same(iz, cx(-2, 3))
    same(i2z, cx(-3, -2))
    same(i3z, cx(2, -3))
    close(abs(iz), Math.sqrt(13))
  })

  it('part 03: |3 + 4i| = 5 at 53.13°; −1 − i is 1.414 at −135°, not 45°; 2 at 60° is 1 + 1.732i', () => {
    close(abs(cx(3, 4)), 5)
    expect(argDeg(cx(3, 4))).toBeCloseTo(53.13, 2)
    expect(abs(cx(-1, -1))).toBeCloseTo(1.414, 3)
    close(argDeg(cx(-1, -1)), -135)
    close(naiveArgDeg(cx(-1, -1)), 45)
    same(fromPolar(2, 60), cx(1, 1.7320508075688772))
  })

  it('part 04: e^i90° = i, e^i180° = −1, 2e^i30° × 3e^i60° = 6i by FOIL, the figure default is 3i', () => {
    same(expi(90), I)
    same(expi(180), cx(-1, 0))
    const z = fromPolar(2, 30)
    const w = fromPolar(3, 60)
    expect(z.re).toBeCloseTo(1.732, 3)
    expect(w.im).toBeCloseTo(2.598, 3)
    same(mul(z, w), cx(0, 6))
    same(mul(fromPolar(2, 30), fromPolar(1.5, 60)), cx(0, 3))
    same(mul(expi(90), expi(90)), cx(-1, 0))
  })

  it('part 05: (5 + 5i)/(1 + 2i) = 3 − i; (3 + 4i)² = −7 + 24i but |3 + 4i|² = 25; 1/i = −i; 3 + 2i gives 13', () => {
    same(div(cx(5, 5), cx(1, 2)), cx(3, -1))
    same(mul(cx(5, 5), conj(cx(1, 2))), cx(15, -5))
    same(mul(cx(3, 4), cx(3, 4)), cx(-7, 24))
    same(mul(cx(3, 4), conj(cx(3, 4))), cx(25, 0))
    same(div(cx(1, 0), I), cx(0, -1))
    close(abs2(cx(3, 2)), 13)
  })

  it('part 06: at φ = 90° all three numbers are 0.5; φ = 0° gives 1, 180° gives 0; global phase changes nothing', () => {
    const s = relativePhaseState(90)
    close(outcomeProbs(s)[0], 0.5)
    close(outcomeProbs(s)[1], 0.5)
    close(plusProb(s), 0.5)
    close(plusProb(relativePhaseState(0)), 1)
    close(plusProb(relativePhaseState(180)), 0)
    close(outcomeProbs(withGlobalPhase([cx(0.6, 0), cx(0, 0.8)], 40))[0], 0.36)
    close(plusProb(withGlobalPhase(relativePhaseState(0), 90)), 1)
  })

  it('part 07: unit arrows give 4, 2, 1, 0 at 0°, 90°, 120°, 180°; ½ + ½e^i180° = 0', () => {
    for (const [d, v] of [[0, 4], [90, 2], [120, 1], [180, 0]]) {
      close(interference(cx(1, 0), expi(d)), v)
      close(equalInterference(1, d), v)
    }
    same(add(cx(1, 0), expi(120)), cx(0.5, Math.sqrt(3) / 2))
    close(interference(cx(0.5, 0), fromPolar(0.5, 180)), 0)
  })
})

describe('the figures show what their captions say', () => {
  it('Fig. 2: three presses walk 3 + 2i through −2 + 3i, −3 − 2i, 2 − 3i', () => {
    const { container, getByText, unmount } = render(<CxTimesI />)
    const btn = getByText('Multiply by i')
    fireEvent.click(btn)
    expect(container.textContent).toContain('−2 + 3i')
    fireEvent.click(btn)
    expect(container.textContent).toContain('−3 − 2i')
    fireEvent.click(btn)
    expect(container.textContent).toContain('2 − 3i')
    unmount()
  })

  it('Fig. 3: −1 − i reads −135.0° by atan2 and 45.0° by atan(b/a)', () => {
    const { container, unmount } = render(<CxAngle />)
    expect(container.textContent).toContain('−135.0°')
    expect(container.textContent).toContain('45.0°')
    expect(container.textContent).toContain('wrong quadrant')
    unmount()
  })

  it('Fig. 7: φ = 180° drives |α + β|²/2 to 0.000 while |α|² stays 0.500', () => {
    const { container, unmount } = render(<CxPhase />)
    fireEvent.change(container.querySelector('input[aria-label="Relative phase phi"]'), { target: { value: '180' } })
    const vals = [...container.querySelectorAll('.fig-dm-eig b')].map((b) => b.textContent)
    expect(vals).toEqual(['0.500', '0.500', '0.000'])
    unmount()
  })
})
