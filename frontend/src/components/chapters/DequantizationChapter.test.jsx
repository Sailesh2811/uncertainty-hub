/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Dequantization and Honest Baselines.
 *
 * Every page renders without an em or en dash, figures run 1..7 across the
 * chapter, the cover and the exit panel sit where they belong, and the JSON
 * keeps what a research lesson needs (open questions, no quiz). The numbers
 * the worked examples quote are pinned against lib/quantum/dequantization.js
 * in that module's test; this file checks they appear in the chapter.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DequantizationChapter from './DequantizationChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  preferenceMatrix, meanErrorCurve, bestRankTail, fkvBound, tallyEntries, SMALL_MATRIX,
  costTang, tangCrossover, costQsvt, costBakshiTang, endToEnd,
} from '../../lib/quantum/dequantization.js'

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

const LESSON = 'dequantization'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', `${LESSON}.json`,
)

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'DequantizationChapter.jsx'), 'utf8')

describe('DequantizationChapter', () => {
  it('renders every page without an em or en dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<DequantizationChapter page={i} />)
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
      const { container, unmount } = render(<DequantizationChapter page={i} />)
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
    const first = render(<DequantizationChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<DequantizationChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
    for (const id of declared) expect(source).toContain(`show('${id}')`)
  })

  it('leaves the JSON with what a research lesson needs and no quiz', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('research')
    expect(json.simulation.type).toBe('dequantization_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.summary.content.length).toBeGreaterThan(200)
    expect(json.open_questions.length).toBeGreaterThanOrEqual(4)
    for (const q of json.open_questions) {
      expect(q.question.length).toBeGreaterThan(20)
      expect(q.importance.length).toBeGreaterThan(80)
    }
    for (const key of ['theory', 'quiz', 'core_principles', 'overview', 'workflow']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01 and 02: 39.86, 15,891, 10 to the 25.6 and the crossover 25.9', () => {
    expect(source).toContain('log₂(<Ten e={12} />) = 39.86')
    expect(source).toContain('15,891')
    const c = { m: 1e6, n: 1e6, k: 10, eps: 0.1 }
    expect(costTang(c).toFixed(1)).toBe('25.6')
    expect(tangCrossover(10, 0.1).toFixed(1)).toBe('25.9')
    expect(source).toContain('<Ten e={25.6} />')
    expect(source).toContain('x = 25.9')
  })

  it('part 03: row 1 drawn 406 times and entry (1, 2) 267 times with seed 1', () => {
    const t = tallyEntries(SMALL_MATRIX, 1000, 1)
    expect(t[0][0] + t[0][1]).toBe(406)
    expect(t[0][1]).toBe(267)
    expect(source).toContain('row 1 is drawn 406 times')
    expect(source).toContain('entry (1, 2) 267 times')
  })

  it('part 04: 0.124 and 0.313 at k = 10, 0.027 and 0.096 at k = 30, full rank 0.410 and 0.454', () => {
    const { A } = preferenceMatrix({})
    const { A: F } = preferenceMatrix({ fullRank: true })
    const f = (M, scheme) => meanErrorCurve(M, { scheme, K: 40, trials: 40, seed: 1 })
    const ls = f(A, 'ls'); const un = f(A, 'uniform'); const fl = f(F, 'ls'); const fu = f(F, 'uniform')
    const quoted = [ls[9], un[9], ls[29], un[29], fl[29], fu[29]].map((x) => x.toFixed(3))
    expect(quoted).toEqual(['0.124', '0.313', '0.027', '0.096', '0.410', '0.454'])
    for (const q of quoted) expect(source).toContain(q)
    const tail = bestRankTail(A, 5)
    expect(fkvBound(tail, 5, 10).toFixed(3)).toBe('0.543')
    expect(bestRankTail(F, 5).toFixed(3)).toBe('0.727')
  })

  it('part 05: 316 against 10 to the 15, a gap of 12.5 powers of ten', () => {
    const p = { d: 10, k: 10, eps: 0.1 }
    expect(Math.round(10 ** costQsvt(p))).toBe(316)
    expect((costBakshiTang(p) - costQsvt(p)).toFixed(1)).toBe('12.5')
    expect(source).toContain('12.5 powers of ten')
  })

  it('part 06: about 47 times cheaper for one number, about two million times dearer for all', () => {
    const one = endToEnd({ N: 1e6, s: 10, kappa: 100, eps: 0.01 })
    const all = endToEnd({ N: 1e6, s: 10, kappa: 100, eps: 0.01, readout: 'all' })
    expect(Math.round(one.classical / one.quantum)).toBe(47)
    expect(Math.round(all.quantum / all.classical / 1e6)).toBe(2)
    expect(source).toContain('about 47 times cheaper')
  })
})
