/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Tensor Products.
 *
 * The first group pins every number the worked examples, captions and self
 * checks quote, on lib/toolkit/tensorProducts.js, which the figures and the
 * lab draw from. The second is the ordinary chapter invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TensorProductsChapter from './TensorProductsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  STATES, GATES, CNOT, BELL, kronVec, kronMat, matVec, matMul, maxDiff, dimension, productNumbers, stateBytes, bytesText,
  factorDet, factorise, twoQubitState, gateOnQubit, concurrence, cabs,
} from '../../lib/toolkit/tensorProducts.js'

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

const LESSON = 'tensor_products'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const r3 = (v) => v.map((z) => Number(z.re.toFixed(3)))

describe('TensorProductsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TensorProductsChapter page={i} />)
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
      const { container, unmount } = render(<TensorProductsChapter page={i} />)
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
    const first = render(<TensorProductsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<TensorProductsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON to what the practice page needs, with a numeric drill on every question', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('beginner')
    expect(json.chapter).toMatch(/TensorProductsChapter\.jsx/)
    expect(json.simulation.type).toBe('tensor_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      expect(typeof q.drill.answer).toBe('number')
      expect(q.drill.prompt && q.drill.explanation).toBeTruthy()
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: (0.6, 0.8) ⊗ |+⟩ = (0.424, 0.424, 0.566, 0.566); |1⟩|0⟩ = (0, 0, 1, 0); |+⟩|0⟩ has 0.707 on 00 and 10', () => {
    const v = kronVec([0.6, 0.8], STATES['|+⟩'])
    expect(r3(v)).toEqual([0.424, 0.424, 0.566, 0.566])
    expect(v.map((z) => z.re ** 2).map((x) => Number(x.toFixed(2)))).toEqual([0.18, 0.18, 0.32, 0.32])
    expect(r3(kronVec(STATES['|1⟩'], STATES['|0⟩']))).toEqual([0, 0, 1, 0])
    expect(r3(kronVec(STATES['|0⟩'], STATES['|1⟩']))).toEqual([0, 1, 0, 0])
    expect(r3(kronVec(STATES['|+⟩'], STATES['|0⟩']))).toEqual([0.707, 0, 0.707, 0])
  })

  it('part 02: 8, 1,024 and 1,073,741,824 amplitudes; 16 GiB, 16 TiB, 16 PiB; 60 numbers', () => {
    expect(dimension(3)).toBe(8)
    expect(dimension(10)).toBe(1024)
    expect(dimension(30).toLocaleString('en-US')).toBe('1,073,741,824')
    expect(bytesText(stateBytes(30))).toBe('16 GiB')
    expect(bytesText(stateBytes(40))).toBe('16 TiB')
    expect(bytesText(stateBytes(50))).toBe('16 PiB')
    expect(productNumbers(30)).toBe(60)
  })

  it('part 03: X ⊗ I, its entry (0, 2), and X ⊗ I |01⟩ = |11⟩', () => {
    const M = kronMat(GATES.X, GATES.I)
    expect(M.map((r) => r.map((z) => z.re))).toEqual([[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0]])
    expect(M[0][2].re).toBe(1)
    expect(r3(matVec(M, kronVec(STATES['|0⟩'], STATES['|1⟩'])))).toEqual([0, 0, 0, 1])
  })

  it('part 04: (X ⊗ H)|00⟩ = (0, 0, 0.707, 0.707); (X ⊗ I)(I ⊗ H) = X ⊗ H; (H ⊗ H)|00⟩ = ½ each; CNOT gives the Bell state', () => {
    expect(r3(matVec(kronMat(GATES.X, GATES.H), kronVec(STATES['|0⟩'], STATES['|0⟩'])))).toEqual([0, 0, 0.707, 0.707])
    expect(maxDiff(matMul(kronMat(GATES.X, GATES.I), kronMat(GATES.I, GATES.H)), kronMat(GATES.X, GATES.H))).toBeLessThan(1e-12)
    expect(maxDiff(matMul(kronMat(GATES.I, GATES.H), kronMat(GATES.X, GATES.I)), kronMat(GATES.X, GATES.H))).toBeLessThan(1e-12)
    expect(r3(matVec(kronMat(GATES.H, GATES.H), kronVec(STATES['|0⟩'], STATES['|0⟩'])))).toEqual([0.5, 0.5, 0.5, 0.5])
    const out = matVec(CNOT, kronVec(STATES['|+⟩'], STATES['|0⟩']))
    expect(r3(out)).toEqual([0.707, 0, 0, 0.707])
    expect(factorise(out)).toBeNull()
  })

  it('part 05: (½, ½, ½, ½) = |+⟩|+⟩; the 11 family gives ½ sin 2θ, 0.433 at 30°; the 01 and 10 families factor', () => {
    expect(maxDiff(kronVec(STATES['|+⟩'], STATES['|+⟩']), [0.5, 0.5, 0.5, 0.5].map((x) => ({ re: x, im: 0 })))).toBeLessThan(1e-12)
    const t = Math.PI / 6
    expect(factorDet([Math.cos(t), 0, 0, Math.sin(t)]).re).toBeCloseTo(0.433, 3)
    for (const deg of [0, 90, 180]) {
      const th = (deg * Math.PI) / 180
      expect(cabs(factorDet([Math.cos(th), 0, 0, Math.sin(th)]))).toBeLessThan(1e-9)
    }
    expect(cabs(factorDet([Math.cos(t), Math.sin(t), 0, 0]))).toBe(0)
    expect(cabs(factorDet([Math.cos(t), 0, Math.sin(t), 0]))).toBe(0)
  })

  it('part 06: the test values 0, ½, −½, −½, the factors (0.6, 0.8) ⊗ (0.6, 0.8), and concurrence 1', () => {
    const s = [0.36, 0.48, 0.48, 0.64]
    expect(cabs(factorDet(s))).toBeLessThan(1e-12)
    const f = factorise(s)
    expect(r3(f.first)).toEqual([0.6, 0.8])
    expect(r3(f.second)).toEqual([0.6, 0.8])
    expect(factorDet(BELL).re).toBeCloseTo(0.5, 12)
    expect(factorDet([0.5, 0.5, 0.5, -0.5]).re).toBeCloseTo(-0.5, 12)
    expect(factorDet([0, Math.SQRT1_2, Math.SQRT1_2, 0]).re).toBeCloseTo(-0.5, 12)
    expect(concurrence(BELL)).toBeCloseTo(1, 12)
    expect(concurrence(s)).toBeLessThan(1e-12)
  })

  it('part 07: q0 = |+⟩, q1 = |1⟩ is (0, 0.707, 0, 0.707) and (0, 0, 0.707, 0.707); X on q0 is X ⊗ I and I ⊗ X', () => {
    expect(r3(twoQubitState(STATES['|+⟩'], STATES['|1⟩'], 'textbook'))).toEqual([0, 0.707, 0, 0.707])
    expect(r3(twoQubitState(STATES['|+⟩'], STATES['|1⟩'], 'qiskit'))).toEqual([0, 0, 0.707, 0.707])
    expect(maxDiff(gateOnQubit(GATES.X, 0, 'textbook'), kronMat(GATES.X, GATES.I))).toBe(0)
    expect(maxDiff(gateOnQubit(GATES.X, 0, 'qiskit'), kronMat(GATES.I, GATES.X))).toBe(0)
  })
})
