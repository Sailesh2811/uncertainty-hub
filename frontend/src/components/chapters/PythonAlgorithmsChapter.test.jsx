/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Python, Data Structures and Algorithms.
 *
 * Two groups. The first pins every number the prose, worked examples, self
 * checks, captions and quiz quote, on the same lib/programming/algorithms.js
 * the figures draw from; the programs' printed output in figures/paListings.js
 * was produced by the sandboxed worker, and the exercises are run there by
 * backend/tests/test_code_exercises.py. The second is the ordinary chapter
 * invariants.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PythonAlgorithmsChapter from './PythonAlgorithmsChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { LISTINGS } from './figures/paListings.js'
import {
  cabs, cphase, COUNTS, COUNTS_ORDER, total, probabilities, byFrequency, sortedKeys, countOutcomes, bitLength, worstSteps,
  ITEMS, linearSearch, binarySearch, insertionSort, mergeSort, SORT_INPUTS, BELL_STEPS, bellState, matVec, range,
} from '../../lib/programming/algorithms.js'
import { outputMatches } from '../../lib/codeExercises.js'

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

globalThis.ResizeObserver = globalThis.ResizeObserver || class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const LESSON = 'python_and_algorithms'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'intermediate', `${LESSON}.json`,
)
const lesson = () => JSON.parse(readFileSync(contentPath(), 'utf8'))

describe('PythonAlgorithmsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<PythonAlgorithmsChapter page={i} />)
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
      const { container, unmount } = render(<PythonAlgorithmsChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(6)
  })

  it('shows each program as code with its printed output', () => {
    const { container, unmount } = render(<PythonAlgorithmsChapter page={0} />)
    const blocks = [...container.querySelectorAll('.chapter-code-body code')].map((c) => c.textContent)
    expect(blocks).toContain(LISTINGS.values.code)
    expect(blocks).toContain(LISTINGS.containers.code)
    unmount()
    let count = 0
    for (let i = 0; i < chapterPagesFor(LESSON).length; i += 1) {
      const r = render(<PythonAlgorithmsChapter page={i} />)
      count += r.container.querySelectorAll('.chapter-code').length
      r.unmount()
    }
    expect(count).toBe(Object.keys(LISTINGS).length)
  })

  it('puts the cover on the first page and the exit panel on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<PythonAlgorithmsChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<PythonAlgorithmsChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/qasm_and_qiskit"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/projects/statevector-simulator-from-scratch"]')).not.toBeNull()
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs, with five exercises', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const json = JSON.parse(raw)
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('intermediate')
    expect(json.chapter).toMatch(/PythonAlgorithmsChapter\.jsx/)
    expect(json.simulation.type).toBe('code_exercise_lab')
    expect(json.simulation.exercises).toHaveLength(5)
    for (const ex of json.simulation.exercises) {
      expect(outputMatches(ex.solution, ex.expect)).toBe(false) // expect is output, never code
      expect(ex.starter).not.toBe(ex.solution)
    }
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('keys the quiz, the exercises and the guided steps to the module', () => {
    const json = lesson()
    const q = json.quiz
    expect(q[0].answer).toBe(cabs(3, 4).toFixed(1))
    expect(q[2].answer).toBe(String(bitLength(1024)))
    expect(q[3].answer).toBe(String(insertionSort(range(10, 0, -1)).comparisons))
    expect(q[4].answer).toBe(String(mergeSort(SORT_INPUTS[16].reversed).comparisons))
    expect(insertionSort(SORT_INPUTS[16].reversed).comparisons).toBe(120)
    expect(q[5].answer).toBe(`[${matVec([[0, 1], [1, 0]], [1, 0]).join(' ')}]`)
    expect(q[6].answer).toBe(`['${byFrequency(COUNTS).slice(0, 2).join("', '")}']`)

    const ex = Object.fromEntries(json.simulation.exercises.map((e) => [e.id, e]))
    const c = countOutcomes(['00', '11', '01', '00', '11', '10', '00', '11'])
    expect(ex['count-outcomes'].expect[0]).toBe(`{${sortedKeys(c).map((k) => `'${k}': ${c[k]}`).join(', ')}}`)
    expect(ex['count-outcomes'].expect[1]).toBe(`agree ${(c['00'] + c['11']) / 8}`)
    const bs = (t) => { const r = binarySearch(ITEMS, t); return `(${r.index}, ${r.probes})` }
    expect(ex['binary-search'].expect).toEqual([bs(57), bs(58), bs(99)])
    expect(ex['merge-sort'].expect).toEqual([
      `merge ([1, 2, 3, 4, 5, 6, 7, 8], ${mergeSort(SORT_INPUTS[8].shuffled).comparisons})`,
      `insertion ${insertionSort(SORT_INPUTS[8].reversed).comparisons} merge ${mergeSort(SORT_INPUTS[8].reversed).comparisons}`,
    ])
    expect(ex['sort-by-frequency'].expect[0]).toBe(`['${byFrequency(COUNTS).join("', '")}']`)

    const steps = json.guided_experiments.flatMap((g) => g.steps).join(' ')
    expect(steps).toContain(`insertion ${insertionSort(SORT_INPUTS[16].reversed).comparisons} merge ${mergeSort(SORT_INPUTS[16].reversed).comparisons}`)
    expect(steps).toContain(bs(99))
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: abs(3 + 4j) is 5, phase 0.9273; 0.6 + 0.8j has size 1 and the same phase', () => {
    expect(cabs(3, 4)).toBe(5)
    expect(Number(cphase(3, 4).toFixed(4))).toBe(0.9273)
    expect(Math.round((cphase(3, 4) * 180) / Math.PI)).toBe(53)
    expect(cabs(0.6, 0.8)).toBeCloseTo(1, 12)
    expect(cphase(0.6, 0.8)).toBeCloseTo(cphase(3, 4), 12)
    expect(LISTINGS.values.output).toContain('0.5000000000000001')
  })

  it('part 02 and 03: 1,024 shots, 0.4912109375 for 11, agreement 0.9912109375, and 0.75 for eight shots', () => {
    expect(total(COUNTS)).toBe(1024)
    const p = probabilities(COUNTS)
    expect(p['00']).toBe(0.5)
    expect(p['11']).toBe(0.4912109375)
    expect(p['00'] + p['11']).toBe(0.9912109375)
    expect(LISTINGS.functions.output).toContain('0.9912109375')
    const c = countOutcomes(['00', '11', '01', '00', '11', '10', '00', '11'])
    expect((c['00'] + c['11']) / 8).toBe(0.75)
    expect(COUNTS_ORDER.filter((k) => COUNTS[k] > 100)).toEqual(['00', '11'])
  })

  it('part 04: 5, 11, 20 probes; at n = 1,024 the four counts are 11, 1,024, 9,217, 523,776; growth by 100 and about 13.3', () => {
    expect([16, 1024, 1_000_000].map(bitLength)).toEqual([5, 11, 20])
    const s = worstSteps(1024)
    expect([s.binary, s.linear, s.merge, s.insertion]).toEqual([11, 1024, 9217, 523776])
    expect((10000 * Math.log2(10000)) / (1000 * Math.log2(1000))).toBeCloseTo(13.3, 1)
    expect(Number(Math.log2(1000).toFixed(2))).toBe(9.97)
    expect(Number(Math.log2(10000).toFixed(1))).toBe(13.3)
  })

  it('part 05: 34 items; 57 at index 19 in 20 or 5 probes, via 16, 25, 20, 18, 19; 58 missing in 5; 0 via 16, 7, 3, 1, 0; never past 6', () => {
    expect(ITEMS).toHaveLength(34)
    expect(linearSearch(ITEMS, 57)).toEqual({ index: 19, probes: 20 })
    expect(binarySearch(ITEMS, 57)).toMatchObject({ index: 19, probes: 5, looked: [16, 25, 20, 18, 19] })
    expect(binarySearch(ITEMS, 58)).toMatchObject({ index: -1, probes: 5 })
    expect(binarySearch(ITEMS, 0).looked).toEqual([16, 7, 3, 1, 0])
    expect(Math.max(...range(0, 100).map((t) => binarySearch(ITEMS, t).probes))).toBe(6)
    expect(bitLength(34)).toBe(6)
    expect(2 ** 19).toBe(524288)
    expect(bitLength(1_000_000)).toBe(20)
  })

  it('part 06: 19 and 17; reversed 8 gives 28 and 12; reversed 16 gives 120 and 32; [3, 1, 2] takes 3; 1,000 reversed 499,500', () => {
    expect(insertionSort(SORT_INPUTS[8].shuffled).comparisons).toBe(19)
    expect(mergeSort(SORT_INPUTS[8].shuffled).comparisons).toBe(17)
    expect(insertionSort(SORT_INPUTS[8].reversed).comparisons).toBe(28)
    expect(mergeSort(SORT_INPUTS[8].reversed).comparisons).toBe(12)
    expect(insertionSort(SORT_INPUTS[8].sorted).comparisons).toBe(7)
    expect(insertionSort(SORT_INPUTS[16].reversed).comparisons).toBe(120)
    expect(mergeSort(SORT_INPUTS[16].reversed).comparisons).toBe(32)
    expect(insertionSort([3, 1, 2])).toEqual({ sorted: [1, 2, 3], comparisons: 3 })
    expect(insertionSort([3, 2, 1]).comparisons).toBe(3)
    expect(insertionSort(range(1000, 0, -1)).comparisons).toBe(499500)
    expect(Math.round(1000 * Math.log2(1000))).toBe(9966)
    expect(byFrequency(COUNTS)).toEqual(['00', '11', '01', '10'])
  })

  it('part 07 and 08: H|0> = 0.7071 each; the Bell state; memory for 20 and 40 qubits; 2^30 amplitudes is about 17 GB', () => {
    expect(BELL_STEPS[1].amps[0]).toBeCloseTo(0.70710678, 8)
    const psi = bellState()
    expect(psi.map((a) => Number((a * a).toFixed(2)))).toEqual([0.5, 0, 0, 0.5])
    expect(2 ** 20 * 16).toBe(16777216)
    expect(Number(((2 ** 40 * 16) / 1e13).toFixed(2))).toBe(1.76)
    expect(Math.round((2 ** 30 * 16) / 1e9)).toBe(17)
    expect(LISTINGS.statevector.output).toContain("{'00': 502, '11': 498}")
  })
})
