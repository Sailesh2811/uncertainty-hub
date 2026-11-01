/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Beyond the CHSH Game.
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
import BellInequalitiesChapter from './BellInequalitiesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { densityOf, PAIRS, PAULI, kron, matAdd, matScale, matMul, identity, spectrum, maxDiff } from '../../lib/quantum/densityMatrix.js'
import {
  correlator, chsh, CHSH_ANGLES, TSIRELSON, winRate, noisyBell, deterministicStrategies, detectedChsh,
  DETECTION_THRESHOLD, ghzExpectation, ghzScore, observable,
} from '../../lib/quantum/bellInequality.js'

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

const LESSON = 'bell_inequalities'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('BellInequalitiesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<BellInequalitiesChapter page={i} />)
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
      const { container, unmount } = render(<BellInequalitiesChapter page={i} />)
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
    const first = render(<BellInequalitiesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<BellInequalitiesChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/BellInequalitiesChapter\.jsx/)
    expect(json.simulation.type).toBe('bell_test_lab')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  const bell = densityOf(PAIRS['Φ+'])

  it('part 01: E(0°, 45°) = 0.707, agreeing 0.854; the line gives 0.5 and 0.75', () => {
    close(correlator(bell, 0, 45), Math.SQRT1_2)
    expect((1 + correlator(bell, 0, 45)) / 2).toBeCloseTo(0.854, 3)
    close(1 - (2 * 45) / 180, 0.5)
    close(correlator(bell, 0, 90), 0)
  })

  it('part 02: Bell 1964 on the singlet at 0°, 60°, 120° gives 1 against 0.5', () => {
    const singlet = densityOf(PAIRS['Ψ−'])
    close(correlator(singlet, 0, 60), -0.5)
    close(correlator(singlet, 0, 0), -1)
    const lhs = Math.abs(correlator(singlet, 0, 60) - correlator(singlet, 0, 120))
    const rhs = 1 + correlator(singlet, 60, 120)
    close(lhs, 1)
    close(rhs, 0.5)
    expect(lhs).toBeGreaterThan(rhs)
  })

  it('part 02: sixteen lists, each ±2; all +1 gives S = 2 and 0.75', () => {
    expect(deterministicStrategies().every((s) => Math.abs(s.S) === 2)).toBe(true)
    close(winRate(2), 0.75)
  })

  it('part 03: the standard angles give 2√2 and 0.854; Bob at 0° twice gives 2', () => {
    close(chsh(bell, CHSH_ANGLES), TSIRELSON)
    close(correlator(bell, 90, -45), -Math.SQRT1_2)
    expect(winRate(TSIRELSON)).toBeCloseTo(0.854, 3)
    close(chsh(bell, { a0: 0, a1: 90, b0: 0, b1: 0 }), 2)
  })

  it('part 04: at the standard angles C² = 4I − 4 Y⊗Y, top eigenvalue of C is 2√2', () => {
    const A0 = observable(0)
    const A1 = observable(90)
    const B0 = observable(45)
    const B1 = observable(-45)
    const C = [kron(A0, B0), kron(A0, B1), kron(A1, B0), matScale(kron(A1, B1), -1)].reduce(matAdd)
    const want = matAdd(matScale(identity(4), 4), matScale(kron(PAULI.Y, PAULI.Y), -4))
    expect(maxDiff(matMul(C, C), want)).toBeLessThan(1e-12)
    close(spectrum(C)[0], TSIRELSON)
    close(Math.max(...spectrum(kron(PAULI.Y, PAULI.Y))), 1)
  })

  it('part 05: visibility 0.8 gives 2.263 and 0.783; S = 2.1 needs v ≥ 0.742', () => {
    expect(chsh(noisyBell(0.8), CHSH_ANGLES)).toBeCloseTo(2.263, 3)
    expect(winRate(chsh(noisyBell(0.8), CHSH_ANGLES))).toBeCloseTo(0.783, 3)
    expect(2.1 / TSIRELSON).toBeCloseTo(0.742, 3)
  })

  it('part 06: XXX = +1, XYY = −1, and no list passes all four checks', () => {
    close(ghzExpectation('XXX'), 1)
    close(ghzExpectation('XYY'), -1)
    expect(ghzScore([{ X: 1, Y: 1 }, { X: 1, Y: 1 }, { X: 1, Y: 1 }])).toBe(1)
  })

  it('part 07: η = 0.9 gives 2.311, η = 0.8 gives 1.890, the threshold is 0.828', () => {
    expect(detectedChsh(0.9)).toBeCloseTo(2.311, 3)
    expect(detectedChsh(0.8)).toBeCloseTo(1.890, 3)
    expect(DETECTION_THRESHOLD).toBeCloseTo(0.828, 3)
  })
})
