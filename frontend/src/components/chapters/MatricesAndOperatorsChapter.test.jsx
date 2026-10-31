/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Matrices and Operators.
 *
 * Two groups. The first pins every number the worked examples, captions and
 * self checks quote, on the same lib/toolkit/matricesAndOperators.js the
 * figures and the lab draw from. The second is the ordinary chapter
 * invariants: every page renders with no em dash, figures are numbered
 * across the whole chapter, the registry and the page list agree, and the
 * JSON keeps what the practice page needs and nothing else.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MatricesAndOperatorsChapter from './MatricesAndOperatorsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  C, mat, X, Y, Z, H, S, T, I2, SYM, SAMPLE, STRETCH, SHEAR, SIX_EIGHT, PLUS, KET0, KET1,
  matVec, matMul, matScale, adjoint, transpose, isHermitian, isUnitary, eigen, eigenvalues, characteristic,
  expectation, readings, commutator, commutes, pauliProduct, phaseLabel, rotation, maxDiff, cabs2, inner, realState, applyReal,
  hermitianFunction, cmul, expi,
} from '../../lib/toolkit/matricesAndOperators.js'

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

const LESSON = 'matrices_and_operators'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'beginner', `${LESSON}.json`,
)

const close = (a, b, d = 3) => expect(a).toBeCloseTo(b, d)
const same = (A, B) => expect(maxDiff(A, B)).toBeLessThan(1e-9)
const r = Math.SQRT1_2

describe('MatricesAndOperatorsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<MatricesAndOperatorsChapter page={i} />)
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
      const { container, unmount } = render(<MatricesAndOperatorsChapter page={i} />)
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
    const first = render(<MatricesAndOperatorsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<MatricesAndOperatorsChapter page={pages.length - 1} />)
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
    expect(json.level).toBe('beginner')
    expect(json.chapter).toMatch(/MatricesAndOperatorsChapter\.jsx/)
    expect(json.simulation.type).toBe('matrix_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(8)
    for (const q of json.quiz) {
      expect(q.options).toContain(q.answer)
      expect(q.drill.type).toBe('numeric')
      expect(typeof q.drill.answer).toBe('number')
    }
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: X swaps, Z flips, H(0.6, 0.8) = (0.990, −0.141) with squares 0.980 and 0.020', () => {
    same(matVec(X, KET0), KET1)
    same(matVec(X, SIX_EIGHT), [C(0.8), C(0.6)])
    same(matVec(Z, KET1), [C(0), C(-1)])
    const out = matVec(H, SIX_EIGHT)
    close(out[0].re, 0.990)
    close(out[1].re, -0.141)
    close(cabs2(out[0]), 0.98)
    close(cabs2(out[1]), 0.02)
    close(cabs2(out[0]) + cabs2(out[1]), 1, 9)
  })

  it('part 02: XZ and ZX, ZX = −XZ; HZ and ZH; HZH = X', () => {
    same(matMul(X, Z), mat([[0, -1], [1, 0]]))
    same(matMul(Z, X), mat([[0, 1], [-1, 0]]))
    same(matMul(Z, X), matScale(matMul(X, Z), -1))
    same(matMul(H, Z), mat([[r, -r], [r, r]]))
    same(matMul(Z, H), mat([[r, r], [-r, r]]))
    same(matMul(matMul(H, Z), H), X)
    // The figure caption: Z and S agree in both orders.
    expect(commutes(Z, S)).toBe(true)
  })

  it('part 03: M† has rows (1, 3), (−2i, 4); Y, X, Z, H are Hermitian and M, S, T are not', () => {
    same(transpose(SAMPLE), mat([[1, 3], [C(0, 2), 4]]))
    same(adjoint(SAMPLE), mat([[1, 3], [C(0, -2), 4]]))
    for (const A of [X, Y, Z, H]) expect(isHermitian(A)).toBe(true)
    for (const A of [SAMPLE, S, T, rotation(90)]) expect(isHermitian(A)).toBe(false)
    same(adjoint(S), mat([[1, 0], [0, C(0, -1)]]))
    // The product rule (AB)† = B†A†.
    same(adjoint(matMul(SAMPLE, S)), matMul(adjoint(S), adjoint(SAMPLE)))
  })

  it('part 04: every gate is unitary; the column check; S† undoes S; TT = S; stretch and shear are not', () => {
    for (const A of [X, Y, Z, H, S, T, rotation(30)]) expect(isUnitary(A)).toBe(true)
    const U = mat([[r, r], [C(0, r), C(0, -r)]])
    expect(isUnitary(U)).toBe(true)
    const c1 = [U[0][0], U[1][0]]
    const c2 = [U[0][1], U[1][1]]
    close(inner(c1, c1).re, 1, 9)
    close(cabs2(inner(c1, c2)), 0, 9)
    // Forgetting the conjugate gives 1, the wrong verdict.
    close((c1[0].re * c2[0].re - c1[1].im * c2[1].im) - 0, 1, 9)
    same(matMul(adjoint(S), S), I2)
    same(matMul(T, T), S)
    expect(isUnitary(STRETCH)).toBe(false)
    expect(isUnitary(SHEAR)).toBe(false)
    expect(isHermitian(mat([[2, 0], [0, 1]]))).toBe(true)
    expect(isUnitary(mat([[2, 0], [0, 1]]))).toBe(false)
    const v = applyReal(rotation(30), [Math.cos(1), Math.sin(1)])
    close(Math.hypot(...v), 1, 9)
  })

  it('part 05: [[2,1],[1,2]] has 3 and 1; X has ±1 with |+⟩, |−⟩; H has (0.924, 0.383) at 22.5°; turn 90° has ±i; S has 1 and i', () => {
    const sym = characteristic(SYM)
    close(sym.trace.re, 4, 9)
    close(sym.det.re, 3, 9)
    expect(eigenvalues(SYM).map((z) => z.re)).toEqual([3, 1].map((x) => expect.closeTo(x, 9)))
    const ex = eigen(X).pairs
    close(ex[0].value.re, 1, 9)
    close(ex[1].value.re, -1, 9)
    same(ex[0].vector, PLUS)
    const eh = eigen(H).pairs
    close(characteristic(H).det.re, -1, 9)
    close(eh[0].vector[0].re, 0.924)
    close(eh[0].vector[1].re, 0.383)
    close(Math.atan2(eh[0].vector[1].re, eh[0].vector[0].re) * 180 / Math.PI, 22.5, 6)
    close(eh[1].vector[0].re, 0.383)
    close(eh[1].vector[1].re, -0.924)
    close(Math.SQRT2 - 1, 0.414)
    const rot = eigenvalues(rotation(90))
    close(rot[0].im, 1, 9)
    close(rot[1].im, -1, 9)
    const es = eigen(S).pairs.map((p) => p.value)
    same([es], [[C(1), C(0, 1)]])
    expect(eigen(SHEAR).defective).toBe(true)
  })

  it('part 06: ⟨Z⟩ = −0.28 both ways, ⟨+|Z|+⟩ = 0, ⟨X⟩ = 0.96 with p = 0.98 and 0.02', () => {
    const { rows, mean } = readings(Z, SIX_EIGHT)
    close(rows[0].p, 0.36, 9)
    close(rows[1].p, 0.64, 9)
    close(mean, -0.28, 9)
    close(expectation(Z, SIX_EIGHT).re, -0.28, 9)
    close(expectation(Z, PLUS).re, 0, 9)
    close(expectation(X, SIX_EIGHT).re, 0.96, 9)
    const rx = readings(X, SIX_EIGHT)
    close(rx.rows[0].p, 0.98, 9)
    close(rx.rows[1].p, 0.02, 9)
    // The figure's preset angle gives the same state.
    same(realState(Math.atan2(0.8, 0.6) * 180 / Math.PI), SIX_EIGHT)
  })

  it('part 06: f(A) through the eigenvalues; A² of [[2,1],[1,2]] has 9 and 1; e^{−iHt} is unitary', () => {
    const sq = hermitianFunction(SYM, (l) => cmul(l, l))
    same(sq, matMul(SYM, SYM))
    same(sq, mat([[5, 4], [4, 5]]))
    const [l1, l2] = eigenvalues(sq)
    close(l1.re, 9, 9)
    close(l2.re, 1, 9)
    // The appended quiz drill: the larger eigenvalue of A² is 9.
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    close(json.quiz[7].drill.answer, l1.re, 9)
    // e^{−iZt/2} is diag(e^{−it/2}, e^{it/2}), unitary for any t.
    const t = 0.7
    const U = hermitianFunction(Z, (l) => expi(-l.re * t / 2))
    same(U, mat([[expi(-t / 2), 0], [0, expi(t / 2)]]))
    expect(isUnitary(U)).toBe(true)
    expect(isUnitary(hermitianFunction(SYM, (l) => expi(-l.re * t)))).toBe(true)
  })

  it('part 07: XY = iZ, YX = −iZ, [X, Y] = 2iZ, [X, Z] = −2iY; XS ≠ SX', () => {
    same(matMul(X, Y), matScale(Z, C(0, 1)))
    same(matMul(Y, X), matScale(Z, C(0, -1)))
    same(commutator(X, Y), matScale(Z, C(0, 2)))
    same(commutator(X, Z), matScale(Y, C(0, -2)))
    same(commutator(Z, X), matScale(Y, C(0, 2)))
    same(matMul(Y, Y), I2)
    const label = (p, q) => { const x = pauliProduct(p, q); return `${phaseLabel(x.phase)}${x.name}` }
    expect([label('X', 'Y'), label('Y', 'Z'), label('Z', 'X')]).toEqual(['iZ', 'iX', 'iY'])
    expect([label('Y', 'X'), label('Z', 'Y'), label('X', 'Z')]).toEqual(['−iZ', '−iX', '−iY'])
    same(matMul(X, S), mat([[0, C(0, 1)], [1, 0]]))
    same(matMul(S, X), mat([[0, 1], [C(0, 1), 0]]))
  })
})
