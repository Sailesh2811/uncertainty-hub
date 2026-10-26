/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Telling States Apart.
 *
 * Two groups. The first pins every number the worked examples quote, on the
 * same lib/quantum/densityMatrix.js the figures and the lab draw from, so a
 * worked example and its figure cannot disagree. The second is the ordinary
 * chapter invariants: every page renders with no em dash, figures are
 * numbered across the whole chapter, the registry and the page list agree,
 * and the JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DistanceMeasuresChapter from './DistanceMeasuresChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  KETS, densityOf, rhoFromBloch, ketKron, krausOf, applyKraus, helstrom, successForAxis, fidelity,
  traceDistance, fuchsBounds, copiesDistance, averageGateFidelity, spectrum, matAdd, matScale,
} from '../../lib/quantum/densityMatrix.js'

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

const LESSON = 'distance_measures'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('DistanceMeasuresChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DistanceMeasuresChapter page={i} />)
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
      const { container, unmount } = render(<DistanceMeasuresChapter page={i} />)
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
    const first = render(<DistanceMeasuresChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<DistanceMeasuresChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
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
    expect(json.chapter).toMatch(/DistanceMeasuresChapter\.jsx/)
    expect(json.simulation.type).toBe('distinguish_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const zero = densityOf(KETS['|0>'])
  const one = densityOf(KETS['|1>'])
  const plus = densityOf(KETS['|+>'])
  const mid = rhoFromBloch({ x: 0, y: 0, z: 0 })

  it('part 01: |0⟩ against |+⟩, Z wins 0.75, the best axis 0.854 with D = 0.707', () => {
    close(successForAxis(zero, plus, { x: 0, y: 0, z: 1 }), 0.75)
    const best = helstrom(zero, plus)
    close(best.distance, Math.SQRT1_2)
    close(best.success, 0.5 * (1 + Math.SQRT1_2))
    expect(best.success).toBeCloseTo(0.854, 3)
    close(best.axis.x, -Math.SQRT1_2, 6)
    close(best.axis.z, Math.SQRT1_2, 6)
  })

  it('part 01: |0⟩ against |1⟩ has D = 1', () => {
    close(traceDistance(zero, one), 1)
  })

  it('part 02: |0⟩ against I/2, ρ − σ has eigenvalues ±1/2, D = 0.5, best guess 0.75', () => {
    const ev = spectrum(matAdd(zero, matScale(mid, -1)))
    close(ev[0], 0.5); close(ev[1], -0.5)
    close(traceDistance(zero, mid), 0.5)
    close(helstrom(zero, mid).success, 0.75)
  })

  it('part 03: both pairs have F = 0.5; I/2 passes any pure test half the time', () => {
    close(fidelity(zero, plus), 0.5)
    close(fidelity(zero, mid), 0.5)
    close(fidelity(mid, mid), 1)
    close(fidelity(mid, densityOf(KETS['|+i>'])), 0.5)
  })

  it('part 04: F = 0.99 caps D at 0.1 and the guess at 0.55; D ≥ 0.005; pure F = 0.36 gives D = 0.8', () => {
    const { lower, upper } = fuchsBounds(0.99)
    close(upper, 0.1)
    close(0.5 * (1 + upper), 0.55)
    close(lower, 1 - Math.sqrt(0.99))
    expect(lower).toBeCloseTo(0.005, 3)
    close(fuchsBounds(0.36).upper, 0.8)
  })

  it('part 05: |0⟩ and |1⟩ through depolarizing at 0.3 are 0.7 apart, best guess 0.85', () => {
    const Ks = krausOf('depolarizing', 0.3)
    close(traceDistance(applyKraus(zero, Ks), applyKraus(one, Ks)), 0.7)
    close(helstrom(applyKraus(zero, Ks), applyKraus(one, Ks)).success, 0.85)
    const Kd = krausOf('amp_damping', 1)
    close(traceDistance(applyKraus(plus, Kd), applyKraus(one, Kd)), 0)
  })

  it('part 06: five copies give 0.984 and 0.992, the fewest to reach 99%; F = 0.99 goes from 0.1 to 0.141', () => {
    close(copiesDistance(0.5, 5), Math.sqrt(31 / 32))
    expect(0.5 * (1 + copiesDistance(0.5, 5))).toBeCloseTo(0.992, 3)
    expect(0.5 * (1 + copiesDistance(0.5, 4))).toBeLessThan(0.99)
    expect(copiesDistance(0.99, 2)).toBeCloseTo(0.141, 3)
    const two = densityOf(ketKron(KETS['|0>'], KETS['|0>']))
    const twoPlus = densityOf(ketKron(KETS['|+>'], KETS['|+>']))
    close(traceDistance(two, twoPlus), copiesDistance(0.5, 2))
  })

  it('part 07: a phase flip at 0.3 averages 0.8; depolarizing at 0.01 gives 0.995', () => {
    close(averageGateFidelity(krausOf('phase_flip', 0.3)), 0.8)
    close(averageGateFidelity(krausOf('depolarizing', 0.01)), 0.995)
    close(averageGateFidelity(krausOf('depolarizing', 0.02)), 0.99)
  })
})
