/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Vectors and Kets.
 *
 * Two groups. The first pins every number the worked examples and self
 * checks quote, on the same lib/toolkit/vectorsAndKets.js the figures and the
 * lab draw from. The second is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import VectorsAndKetsChapter from './VectorsAndKetsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C, ket, KET0, KET1, PLUS, MINUS, PLUS_I, MINUS_I, addVec, scaleVec, vecLength, inner, innerNoConj, norm, normalise,
  BASES, coordinates, squaredOverlaps, project, isOrthonormal, gram, scaleKet, addKet, cabs2, gramSchmidtStep,
} from '../../lib/toolkit/vectorsAndKets.js'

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

const LESSON = 'vectors_and_kets'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const R = Math.SQRT1_2

describe('VectorsAndKetsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<VectorsAndKetsChapter page={i} />)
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
      const { container, unmount } = render(<VectorsAndKetsChapter page={i} />)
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
    const first = render(<VectorsAndKetsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<VectorsAndKetsChapter page={pages.length - 1} />)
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
    expect(json.chapter).toMatch(/VectorsAndKetsChapter\.jsx/)
    expect(json.simulation.type).toBe('ket_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(8)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      for (const k of ['prompt', 'explanation']) expect(typeof q.drill[k]).toBe('string')
      expect(typeof q.drill.answer).toBe('number')
      expect(q.drill.tolerance).toBeGreaterThan(0)
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: (2, 1) + (1, 3) = (3, 4) of length 5; 2u = (4, 2) of length 4.472', () => {
    expect(addVec([2, 1], [1, 3])).toEqual([3, 4])
    close(vecLength([3, 4]), 5)
    expect(scaleVec(2, [2, 1])).toEqual([4, 2])
    expect(vecLength([4, 2])).toBeCloseTo(4.472, 3)
    expect(vecLength([2, 1])).toBeCloseTo(2.236, 3)
    expect(addVec([1, -2], [-1, 2])).toEqual([0, 0])
  })

  it('part 02: (|0⟩ + i|1⟩)/√2 is (0.707, 0.707i) with squares 0.5 and 0.5', () => {
    const psi = addKet(scaleKet(R, KET0), scaleKet(C(0, R), KET1))
    close(psi[0].re, R)
    close(psi[1].im, R)
    close(cabs2(psi[0]), 0.5)
    close(cabs2(psi[1]), 0.5)
  })

  it('part 03: ⟨ψ|ψ⟩ = 2 for (1, i), 0 without the conjugate; (1 + i, 2)·(3, i) = 3 − i; (1, i)·(i, 1) = 0', () => {
    const psi = ket(1, C(0, 1))
    close(inner(psi, psi).re, 2)
    close(innerNoConj(psi, psi).re, 0)
    const phi = ket(C(1, 1), 2)
    const chi = ket(3, C(0, 1))
    const z = inner(phi, chi)
    close(z.re, 3)
    close(z.im, -1)
    close(inner(chi, phi).im, 1)
    const wrong = innerNoConj(phi, chi)
    close(wrong.re, 3)
    close(wrong.im, 5)
    const both = innerNoConj(phi.map((z) => ({ re: z.re, im: -z.im })), chi.map((z) => ({ re: z.re, im: -z.im })))
    close(both.re, 3)
    close(both.im, -5)
    const o = inner(psi, ket(C(0, 1), 1))
    close(o.re, 0)
    close(o.im, 0)
    close(innerNoConj(psi, ket(C(0, 1), 1)).im, 2)
  })

  it('part 04: (3, 4i) has length 5 and normalises to (0.6, 0.8i); (1, 1) has factor 0.707; (1, 2) has 0.447', () => {
    const v = ket(3, C(0, 4))
    close(inner(v, v).re, 25)
    close(norm(v), 5)
    const u = normalise(v)
    close(u[0].re, 0.6)
    close(u[1].im, 0.8)
    expect(norm(ket(1, 1))).toBeCloseTo(1.414, 3)
    expect(1 / norm(ket(1, 1))).toBeCloseTo(0.707, 3)
    expect(1 / norm(ket(1, 2))).toBeCloseTo(0.447, 3)
    const w = normalise(ket(1, 2))
    expect(w[1].re).toBeCloseTo(0.894, 3)
  })

  it('part 05: one Gram-Schmidt step from |+⟩ and |0⟩ gives |−⟩, via (½, −½)', () => {
    const rest = addKet(KET0, scaleKet(-inner(PLUS, KET0).re, PLUS))
    close(rest[0].re, 0.5)
    close(rest[1].re, -0.5)
    close(inner(PLUS, KET0).re, 1 / Math.SQRT2)
    const b1 = gramSchmidtStep(PLUS, KET0)
    for (let i = 0; i < 2; i += 1) {
      close(b1[i].re, MINUS[i].re)
      close(b1[i].im, 0)
    }
    expect(isOrthonormal([PLUS, b1])).toBe(true)
    expect(gramSchmidtStep(PLUS, scaleKet(2, PLUS))).toBeNull()
  })

  it('part 05: X is orthonormal; (1, 1), (1, −1) rebuilds 2ψ; |0⟩, |+⟩ rebuilds (1.3, 0.7)', () => {
    const g = gram(BASES.X.vectors)
    close(g.aa.re, 1)
    close(g.bb.re, 1)
    close(g.ab.re, 0)
    for (const pair of [[KET0, KET1], [PLUS, MINUS], [PLUS_I, MINUS_I]]) expect(isOrthonormal(pair)).toBe(true)
    const psi = ket(0.6, 0.8)
    const rebuild = (v) => {
      const [c0, c1] = coordinates(psi, v)
      return addKet(scaleKet(c0, v[0]), scaleKet(c1, v[1]))
    }
    const long = rebuild([ket(1, 1), ket(1, -1)])
    close(long[0].re, 1.2)
    close(long[1].re, 1.6)
    const lean = rebuild([KET0, PLUS])
    close(lean[0].re, 1.3)
    close(lean[1].re, 0.7)
    const [z0, z1] = coordinates(psi, BASES.Z.vectors)
    close(z0.re, 0.6)
    close(z1.re, 0.8)
  })

  it('part 06: |0⟩ = (|+⟩ + |−⟩)/√2; ψ = (0.6, 0.8) has X coordinates 0.990 and −0.141; |1⟩ has 0.707, −0.707', () => {
    const [p, m] = coordinates(KET0, BASES.X.vectors)
    close(p.re, R)
    close(m.re, R)
    const [a, b] = coordinates(ket(0.6, 0.8), BASES.X.vectors)
    expect(a.re).toBeCloseTo(0.990, 3)
    expect(b.re).toBeCloseTo(-0.141, 3)
    close(a.re ** 2 + b.re ** 2, 1)
    const [c, d] = coordinates(KET1, BASES.X.vectors)
    close(c.re, R)
    close(d.re, -R)
    const [e, f] = coordinates(PLUS, BASES.X.vectors)
    close(e.re, 1)
    close(f.re, 0)
  })

  it('part 07: P(+) = 0.98, P(−) = 0.02, projection (0.7, 0.7); P(+) = 0.5 for (|0⟩ + i|1⟩)/√2; P(1) = 0.64', () => {
    const psi = ket(0.6, 0.8)
    const [pp, pm] = squaredOverlaps(psi, BASES.X.vectors)
    close(pp, 0.98)
    close(pm, 0.02)
    const proj = project(psi, PLUS)
    close(proj[0].re, 0.7)
    close(proj[1].re, 0.7)
    close(squaredOverlaps(PLUS_I, BASES.X.vectors)[0], 0.5)
    close(squaredOverlaps(PLUS_I, BASES.Z.vectors)[0], 0.5)
    const [z0, z1] = squaredOverlaps(psi, BASES.Z.vectors)
    close(z0, 0.36)
    close(z1, 0.64)
  })

  it('the quiz drills agree with the module', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    const want = [
      vecLength([3, 4]),
      cabs2(C(0, 0.8)),
      inner(ket(1, C(0, 1)), ket(1, C(0, 1))).re,
      1 / norm(ket(1, 1)),
      inner(PLUS, MINUS).re,
      inner(PLUS, KET0).re,
      squaredOverlaps(ket(0.6, 0.8), BASES.X.vectors)[0],
      gramSchmidtStep(PLUS, KET0)[1].re,
    ]
    json.quiz.forEach((q, i) => expect(Math.abs(q.drill.answer - want[i])).toBeLessThanOrEqual(q.drill.tolerance))
  })
})
