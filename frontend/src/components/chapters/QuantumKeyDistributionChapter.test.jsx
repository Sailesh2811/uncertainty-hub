/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at BB84 and Catching an Eavesdropper.
 *
 * Two groups. The first pins every number the worked examples quote, on
 * lib/quantum/qkdAttacks.js and bb84.js, the modules the figures and the lab
 * draw from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumKeyDistributionChapter from './QuantumKeyDistributionChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  xorBits, bitsOf, stringOf, readsBit, siftedMean, siftedSpread, interceptError, interceptGuess,
  undetected, bitsToCatch, axisAttack, BREIDBART, optimalGuess, INFO_CROSSING, eveInformation,
  bobInformation, binaryEntropy, ABORT_QBER, secretFraction, predictedQber, maxHiddenFraction,
} from '../../lib/quantum/qkdAttacks.js'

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

const LESSON = 'quantum_key_distribution'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

describe('QuantumKeyDistributionChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumKeyDistributionChapter page={i} />)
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
      const { container, unmount } = render(<QuantumKeyDistributionChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumKeyDistributionChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumKeyDistributionChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/projects/bb84-quantum-key-distribution"]')).not.toBeNull()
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
    expect(json.chapter).toMatch(/QuantumKeyDistributionChapter\.jsx/)
    expect(json.simulation.type).toBe('qkd_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    expect(json.quiz.filter((q) => q.drill?.type === 'numeric').length).toBeGreaterThanOrEqual(4)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 1011 ⊕ 0110 = 1101, and the reused key leaks 1000', () => {
    const c1 = xorBits(bitsOf('1011'), bitsOf('0110'))
    const c2 = xorBits(bitsOf('0011'), bitsOf('0110'))
    expect(stringOf(c1)).toBe('1101')
    expect(stringOf(xorBits(c1, bitsOf('0110')))).toBe('1011')
    expect(stringOf(c2)).toBe('0101')
    expect(stringOf(xorBits(c1, c2))).toBe('1000')
  })

  it('part 02: |−⟩ reads 1 in X for certain and a coin in Z', () => {
    expect(readsBit(1, 'X', 'X')).toBeCloseTo(1, 12)
    expect(readsBit(1, 'X', 'Z')).toBeCloseTo(0.5, 12)
  })

  it('part 03: 1,000 rounds give 500 ± 15.8; 400 give 200 ± 10', () => {
    expect(siftedMean(1000)).toBe(500)
    expect(siftedSpread(1000)).toBeCloseTo(15.8, 1)
    expect(Math.sqrt(1000)).toBeCloseTo(31.62, 2)
    expect(siftedMean(400)).toBe(200)
    expect(siftedSpread(400)).toBe(10)
  })

  it('part 04: f = 1 gives 0.25 and a guess of 0.75; f = 0.5 gives 0.125', () => {
    expect(interceptError(1)).toBe(0.25)
    expect(interceptGuess(1)).toBe(0.75)
    expect(interceptError(0.5)).toBe(0.125)
  })

  it('part 05: (3/4)^10 = 0.0563, (3/4)^72 = 1.01e−9, 73 bits, 156 at f = 0.5, (3/4)^20 = 0.0032', () => {
    expect(undetected(1, 10)).toBeCloseTo(0.0563, 4)
    expect(undetected(1, 72)).toBeCloseTo(1.01e-9, 11)
    expect(undetected(1, 73)).toBeCloseTo(7.6e-10, 11)
    expect(Math.log(1e-9)).toBeCloseTo(-20.72, 2)
    expect(Math.log(0.75)).toBeCloseTo(-0.288, 3)
    expect(bitsToCatch(1, 1e-9)).toBe(73)
    expect(bitsToCatch(0.5, 1e-9)).toBe(156)
    expect(1 - interceptError(0.5)).toBe(0.875)
    expect(undetected(1, 20)).toBeCloseTo(0.0032, 4)
  })

  it('part 06: every axis leaves 25%, Breidbart guesses 0.854, the optimum 0.8 and 0.933, crossing 14.6%', () => {
    expect(axisAttack(0).guess).toBeCloseTo(0.75, 12)
    expect(axisAttack(Math.PI / 2).guess).toBeCloseTo(0.75, 12)
    expect(BREIDBART.guess).toBeCloseTo(0.854, 3)
    expect(BREIDBART.error).toBeCloseTo(0.25, 12)
    expect(optimalGuess(0)).toBe(0.5)
    expect(optimalGuess(0.5)).toBe(1)
    expect(optimalGuess(0.1)).toBeCloseTo(0.8, 12)
    expect(optimalGuess(0.25)).toBeCloseTo(0.933, 3)
    expect(Math.sqrt(0.1875)).toBeCloseTo(0.433, 3)
    expect(INFO_CROSSING).toBeCloseTo(0.146, 3)
    expect(optimalGuess(INFO_CROSSING)).toBeCloseTo(1 - INFO_CROSSING, 9)
    expect(optimalGuess(INFO_CROSSING)).toBeCloseTo(0.854, 3)
    expect(eveInformation(INFO_CROSSING)).toBeCloseTo(bobInformation(INFO_CROSSING), 9)
    expect(1 - binaryEntropy(0.75)).toBeCloseTo(0.189, 3)
  })

  it('part 07: 9.5% leaves 0.094, 2% leaves 0.717, 11.0% threshold, f up to 0.375 at p = 0.02', () => {
    expect(predictedQber(0.2, 0.05)).toBeCloseTo(0.095, 12)
    expect(binaryEntropy(0.095)).toBeCloseTo(0.453, 3)
    expect(secretFraction(0.095)).toBeCloseTo(0.094, 3)
    expect(binaryEntropy(0.02)).toBeCloseTo(0.141, 3)
    expect(secretFraction(0.02)).toBeCloseTo(0.717, 3)
    expect(ABORT_QBER).toBeCloseTo(0.110, 3)
    expect(maxHiddenFraction(0.02)).toBeCloseTo(0.375, 3)
    expect(maxHiddenFraction(0.02) / 4).toBeCloseTo(0.094, 3)
  })
})
