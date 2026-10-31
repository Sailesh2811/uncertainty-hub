/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Linear Programming.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins the numbers the prose, the
 * worked examples, the recap and the quiz quote, on the same
 * lib/optimisation/linear.js the figures and the lab draw from
 * (lib/optimisation/linear.test.js pins the rest).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LinearProgrammingChapter from './LinearProgrammingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  simplex, vertices, bestVertex, basicSolutions, shadowPrices, dualOf, dualSimplex, revisedAt, rhsRange, pivotLog,
  objectiveAt, isFeasible, kleeMinty, FACTORY, DIET, INFEASIBLE, UNBOUNDED, TIED, BEALE,
} from '../../lib/optimisation/linear.js'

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

const LESSON = 'linear_programming'
const S = (xs) => xs.map(String)

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<LinearProgrammingChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('LinearProgrammingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LinearProgrammingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 60000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<LinearProgrammingChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 60000)

  it('puts the cover on the first page, and the exit panel on the practice page, pointing on to integer programming', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<LinearProgrammingChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<LinearProgrammingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/integer_programming"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Hillier and G. J. Lieberman')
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
    expect(json.chapter).toMatch(/LinearProgrammingChapter\.jsx/)
    expect(json.simulation.type).toBe('simplex_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('quotes the numbers the module computes', () => {
    const text = allText()
    // Part 01.
    expect(isFeasible(FACTORY, [2, 6])).toBe(true)
    expect(String(objectiveAt(FACTORY, [2, 6]))).toBe('36')
    expect(isFeasible(FACTORY, [4, 6])).toBe(false)
    expect(text).toContain('It earns Z = 3 × 2 + 5 × 6 = 36')
    // Part 02.
    expect(vertices(FACTORY).map((p) => `(${p.x}, ${p.y}) earns ${p.z}`)).toEqual(
      ['(0, 0) earns 0', '(4, 0) earns 12', '(4, 3) earns 27', '(2, 6) earns 36', '(0, 6) earns 30'],
    )
    expect(text).toContain('(0, 0) earns 0, (4, 0) earns 12, (4, 3) earns 27, (2, 6) earns 36 and (0, 6) earns 30')
    expect(vertices(TIED).filter((p) => p.z.eq(18)).map((p) => `${p.x},${p.y}`)).toEqual(['4,3', '2,6'])
    expect(text).toContain('(4, 3) and (2, 6) both earn 18')
    // Part 03.
    const all = basicSolutions(FACTORY)
    expect([all.length, all.filter((s) => s.feasible).length, all.filter((s) => !s.singular && !s.feasible).length, all.filter((s) => s.singular).length]).toEqual([10, 5, 3, 2])
    expect(text).toContain('5 give a feasible solution (the five corners), 3 give a negative value, and 2 cannot be solved')
    const x1x2s3 = all.find((s) => s.basis.join(',') === 'x1,x2,s3')
    expect(String(x1x2s3.values[4])).toBe('−6')
    const x1x2s1 = all.find((s) => s.basis.join(',') === 'x1,x2,s1')
    expect(S(x1x2s1.values)).toEqual(['2', '6', '2', '0', '0'])
    // C(50, 25) ≈ 1.3 × 10¹⁴.
    let c = 1
    for (let k = 1; k <= 25; k += 1) c = (c * (25 + k)) / k
    expect((c / 1e14).toFixed(1)).toBe('1.3')
    // Part 04.
    const f = simplex(FACTORY)
    expect(pivotLog(f).map((p) => `${p.enter}/${p.leave}`)).toEqual(['x2/s2', 'x1/s3'])
    expect(S(f.steps[0].r.slice(0, 2))).toEqual(['−3', '−5'])
    expect(f.steps[0].ratios.map((q) => (q ? String(q) : null))).toEqual([null, '6', '9'])
    expect(f.steps[1].ratios.map((q) => (q ? String(q) : null))).toEqual(['4', null, '2'])
    expect([String(f.steps[1].z), String(f.steps[2].z)]).toEqual(['30', '36'])
    expect(S(f.steps[2].r)).toEqual(['0', '0', '0', '3/2', '1'])
    expect(text).toContain('The Z row is now 0, 0, 0, 3/2, 1')
    expect(simplex(FACTORY, { rule: 'bland' }).pivots).toBe(3)
    // Part 05.
    for (const method of ['bigM', 'twoPhase']) {
      const r = simplex(DIET, { method })
      expect(S(r.x)).toEqual(['6/5', '8/5'])
      expect(String(r.z)).toBe('36/5')
    }
    expect(String(simplex(DIET).steps[0].r[1])).toBe('−4M + 3')
    expect(simplex(DIET, { method: 'twoPhase' }).steps.filter((s) => s.phase === 1).map((s) => String(s.z))).toEqual(['−10', '−2', '0'])
    expect(text).toContain('with cost 36/5 = 7.2')
    expect(text).toContain('a1 + a2 = 2')
    // Part 06.
    expect(simplex(INFEASIBLE).status).toBe('infeasible')
    expect(simplex(INFEASIBLE).pivots).toBe(1)
    expect(simplex(UNBOUNDED).status).toBe('unbounded')
    expect(simplex(TIED).tied).toBe(true)
    expect(simplex(BEALE)).toMatchObject({ status: 'cycling', pivots: 6 })
    expect(String(simplex(BEALE, { rule: 'bland' }).z)).toBe('5/4')
    expect([simplex(kleeMinty(3)).pivots, simplex(kleeMinty(4)).pivots]).toEqual([7, 15])
    expect(text).toContain('returns to the first basis after 6 pivots')
    expect(text).toContain('7 pivots for n = 3, 15 for n = 4')
    // Part 07.
    expect(dualOf(FACTORY)).toMatchObject({ c: [4, 12, 18], b: [3, 5] })
    expect(S(shadowPrices(f))).toEqual(['0', '3/2', '1'])
    expect(String(simplex(dualOf(FACTORY)).z)).toBe('36')
    expect(String(objectiveAt(dualOf(FACTORY), [1, 2, 1]))).toBe('46')
    expect(String(objectiveAt(FACTORY, [1, 1]))).toBe('8')
    expect(text).toContain('Weak duality: 8 ≤ optimum ≤ 46')
    expect(S(simplex(dualOf(DIET)).x)).toEqual(['4/5', '3/5'])
    // Part 08.
    expect(dualSimplex(DIET).pivots).toBe(2)
    const rv = revisedAt(FACTORY, ['s1', 'x2', 'x1'])
    expect(rv.Binv.map(S)).toEqual([['1', '1/3', '−1/3'], ['0', '1/2', '0'], ['0', '−1/3', '1/3']])
    expect(S(rv.xB)).toEqual(['2', '6', '2'])
    expect(S(rv.y)).toEqual(['0', '3/2', '1'])
    expect(rhsRange(FACTORY, 1)).toMatchObject({ low: 6, high: 18 })
    expect(rhsRange(FACTORY, 2)).toMatchObject({ low: 12, high: 24 })
    const z = (b2, b3 = 18) => String(simplex({ ...FACTORY, b: [4, b2, b3] }).z)
    expect([z(0), z(6), z(14), z(18), z(20)]).toEqual(['12', '27', '39', '45', '45'])
    expect(z(12, 20)).toBe('38')
    expect(text).toContain('Drag b2 to 14: Z = 39')
    expect(text).toContain('Twenty hours earn 45, not 48')
    expect(text).toContain('What is the best profit at 20 hours?')
    expect(bestVertex(FACTORY).z.valueOf()).toBe(36)
  }, 60000)

  it('keys the quiz to the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe(String(objectiveAt(FACTORY, [4, 3])))
    const f = simplex(FACTORY)
    expect(quiz[2].answer).toBe(pivotLog(f)[0].enter)
    expect(quiz[3].answer).toBe(pivotLog(f)[0].leave)
    expect(String(shadowPrices(f)[1])).toBe('3/2')
    expect(quiz[5].answer).toMatch(/3\/2/)
    expect(simplex(UNBOUNDED).status).toBe('unbounded')
    expect(quiz[6].answer).toBe('The problem is unbounded')
  })
})
