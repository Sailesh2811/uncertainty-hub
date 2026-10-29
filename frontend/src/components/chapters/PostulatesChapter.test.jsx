/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at The Postulates in Dirac Notation.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, traps and captions quote, on the same
 * lib/qm/postulates.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PostulatesChapter from './PostulatesChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  X, Y, Z, inner, bra, norm, PSI_EXAMPLE, KETS, overlap2, globalPhase, A_OBS, SZ1, D_OBS, QUTRIT_STATES,
  eigenpairs, fromSpectrum, spectrum, outcomes, expectation, variance, spread, commutator, commute, robertson,
  xyUncertainty, hamiltonian, evolve, boxProbability, BOX, gaussianDeltaP, TWO_QUBIT_STATES, measureLeft,
} from '../../lib/qm/postulates.js'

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

const LESSON = 'postulates_and_dirac'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('PostulatesChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PostulatesChapter page={i} />)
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
      const { container, unmount } = render(<PostulatesChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('puts the cover on the first page and the exit panel, pointing on to 1D potentials, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PostulatesChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PostulatesChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/one_dimensional_potentials"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Shankar')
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
    expect(json.chapter).toMatch(/PostulatesChapter\.jsx/)
    expect(json.simulation.type).toBe('postulates_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the maths module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    const b = bra(PSI_EXAMPLE)
    close(b[1].im, -0.8)
    expect(quiz[0].answer).toBe('(3/5, −4i/5)')
    expect(spectrum(A_OBS).map((g) => Math.round(g.value))).toEqual([2, -3])
    expect(quiz[1].answer).toBe('Only 2 or −3')
    close(outcomes(A_OBS, KETS.zero)[0].p, Number(quiz[2].answer))
    close(Math.sqrt(0.8), 0.894, 3)
    close(expectation(A_OBS, KETS.zero), 1)
    const after = outcomes(D_OBS, QUTRIT_STATES.tilted.psi)[0].post
    close(after[0].re, Math.SQRT1_2)
    close(after[1].re, Math.SQRT1_2)
    expect(quiz[4].answer).toBe('(|0⟩ + |1⟩)/√2')
    close(robertson(X, Y, KETS.zero).bound, Number(quiz[6].answer))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: unit length, the bra, 0.64 and 0.5, and a global phase changes nothing', () => {
    close(norm(PSI_EXAMPLE), 1)
    close(overlap2(KETS.one, PSI_EXAMPLE), 0.64)
    close(overlap2(KETS.plus, PSI_EXAMPLE), 0.5)
    close(inner(KETS.one, PSI_EXAMPLE).im, 0.8)
    const minus = globalPhase(PSI_EXAMPLE, Math.PI)
    for (const k of Object.values(KETS)) close(overlap2(k, minus), overlap2(k, PSI_EXAMPLE))
  })

  it('part 02: A has 2 and −3 at 26.5° and −63.5°, and Σ a P rebuilds it', () => {
    const [a1, a2] = eigenpairs(A_OBS)
    close(a1.value, 2)
    close(a2.value, -3)
    expect((Math.atan2(a1.vector[1].re, a1.vector[0].re) * 180) / Math.PI).toBeCloseTo(26.57, 2)
    const ang2 = (Math.atan2(a2.vector[1].re, a2.vector[0].re) * 180) / Math.PI
    expect(ang2).toBeCloseTo(-63.43, 2)
    const back = fromSpectrum(spectrum(A_OBS))
    close(back[0][1].re, 2)
    close(back[1][1].re, -2)
  })

  it('part 03: 0.8 and 0.2, the eigenvector after, and the three-level cases', () => {
    const [o2, o3] = outcomes(A_OBS, KETS.zero)
    close(o2.p, 0.8)
    close(o3.p, 0.2)
    close(o2.post[0].re, 2 / Math.sqrt(5))
    close(outcomes(A_OBS, o2.post)[0].p, 1)
    const d = outcomes(D_OBS, QUTRIT_STATES.tilted.psi)
    close(d[0].p, 0.5)
    expect(outcomes(SZ1, QUTRIT_STATES.tilted.psi).map((o) => o.p)).toEqual([
      expect.closeTo(0.25, 9), expect.closeTo(0.25, 9), expect.closeTo(0.5, 9),
    ])
  })

  it('part 04: ⟨A⟩ = 1, ⟨A²⟩ = 5, ΔA = 2 for |0⟩; −2 and 2 for |1⟩; ⟨Z⟩ = 0 and ΔZ = 1 for |+⟩', () => {
    close(expectation(A_OBS, KETS.zero), 1)
    close(variance(A_OBS, KETS.zero) + 1, 5)
    close(spread(A_OBS, KETS.zero), 2)
    close(expectation(A_OBS, KETS.one), -2)
    close(spread(A_OBS, KETS.one), 2)
    close(expectation(Z, KETS.plus), 0)
    close(spread(Z, KETS.plus), 1)
    // Near θ = 53° the state is the eigenvector for 2.
    expect((2 * Math.atan(0.5) * 180) / Math.PI).toBeCloseTo(53.13, 2)
  })

  it('part 05: [X, Y] = 2iZ; 0.625 against 0.5; equality at |0⟩ and at φ = 0; Sz and D commute', () => {
    const c = commutator(X, Y)
    close(c[0][0].im, 2)
    close(c[1][1].im, -2)
    const r = xyUncertainty(60, 45)
    close(r.product, 0.625)
    close(r.bound, 0.5)
    close(robertson(X, Y, KETS.zero).product, 1)
    for (const t of [10, 45, 120]) close(xyUncertainty(t, 0).product, xyUncertainty(t, 0).bound)
    expect(commute(SZ1, D_OBS)).toBe(true)
    close(spread(X, KETS.plus), 0, 7)
  })

  it('part 06: P(+) is 0.5 at 0.25 µs and 0 at 0.5 µs; P(0) stays 0.5; X takes |0⟩ to |1⟩ at 0.5 µs', () => {
    const H = hamiltonian(Z)
    close(overlap2(KETS.plus, evolve(H, 0.25, KETS.plus)), 0.5)
    close(overlap2(KETS.plus, evolve(H, 0.5, KETS.plus)), 0)
    close(overlap2(KETS.minus, evolve(H, 0.5, KETS.plus)), 1)
    close(overlap2(KETS.plus, evolve(H, 1, KETS.plus)), 1)
    close(overlap2(KETS.zero, evolve(H, 0.33, KETS.plus)), 0.5)
    close(overlap2(KETS.one, evolve(hamiltonian(X), 0.5, KETS.zero)), 1)
  })

  it('part 07: 0.091 and 0.818, Δx = 0.181, Δp = π, product 0.568; a Gaussian of 0.1 needs Δp = 5', () => {
    expect(boxProbability(0, 0.25)).toBeCloseTo(0.091, 3)
    close(boxProbability(0, 0.25), 0.25 - 1 / (2 * Math.PI))
    expect(boxProbability(0.25, 0.75)).toBeCloseTo(0.818, 3)
    close(boxProbability(0.25, 0.75), 0.5 + 1 / Math.PI)
    expect(BOX.deltaX).toBeCloseTo(0.181, 3)
    close(BOX.deltaP, Math.PI)
    expect(BOX.deltaX * BOX.deltaP).toBeCloseTo(0.568, 3)
    close(gaussianDeltaP(0.1), 5)
  })

  it('part 08: Bell gives ½ and |0⟩; the three-term state gives 2/3 with |+⟩ and 1/3 with |0⟩', () => {
    const bell = measureLeft(TWO_QUBIT_STATES.bell.psi, 0)
    close(bell.p, 0.5)
    close(overlap2(KETS.zero, bell.right), 1)
    const three0 = measureLeft(TWO_QUBIT_STATES.three.psi, 0)
    close(three0.p, 2 / 3)
    expect(three0.p.toFixed(3)).toBe('0.667')
    close(overlap2(KETS.plus, three0.right), 1)
    const three1 = measureLeft(TWO_QUBIT_STATES.three.psi, 1)
    close(three1.p, 1 / 3)
    close(overlap2(KETS.zero, three1.right), 1)
  })

  it('part 09: |1⟩ gives 0.2, 0.8 and ⟨A⟩ = −2', () => {
    const [o2, o3] = outcomes(A_OBS, KETS.one)
    close(o2.p, 0.2)
    close(o3.p, 0.8)
    close(2 * o2.p - 3 * o3.p, -2)
  })
})
