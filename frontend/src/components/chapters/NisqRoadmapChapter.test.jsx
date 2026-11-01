/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at NISQ Processors and the Roadmap.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the prose,
 * worked examples, self checks, captions, the recap and the quiz quote, on
 * the same lib/ft/roadmap.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NisqRoadmapChapter from './NisqRoadmapChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  circuitCounts, circuitFidelity, fidelityApprox, expectedFaults, maxDepth, mitigationOverhead, samplesForSigma,
  SYCAMORE, LAB_DEVICE, pForLambda, BELOW_2024, projectEps, distanceFromAnchor, patchQubits, rsaModel,
} from '../../lib/ft/roadmap.js'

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

const LESSON = 'nisq_and_roadmap'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const fix = (v, d) => v.toFixed(d)
const F = (w, d, e2 = LAB_DEVICE.e2) => circuitFidelity(circuitCounts(w, d), { ...LAB_DEVICE, e2 })

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<NisqRoadmapChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('NisqRoadmapChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NisqRoadmapChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<NisqRoadmapChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6])
  }, 30000)

  it('puts the cover first and the exit, which closes the Error Correction course, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<NisqRoadmapChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    for (const id of ['noise_model', 'surface_code', 'fault_tolerant_quantum_computing']) {
      expect(first.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
    first.unmount()

    const last = render(<NisqRoadmapChapter page={pages.length - 1} />)
    const text = last.container.textContent
    expect(text).toContain('Where this leaves you')
    expect(text).toContain('so does the Error Correction course')
    expect(text).toContain('Further reading')
    for (const id of ['running_on_hardware', 'benchmarking', 'qubit_modalities']) {
      expect(last.container.querySelector(`a[href="/lesson/${id}"]`)).not.toBeNull()
    }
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
    expect(json.level).toBe('advance')
    expect(json.chapter).toMatch(/NisqRoadmapChapter\.jsx/)
    expect(json.simulation.type).toBe('nisq_budget_lab')
    expect(json.guided_experiments).toHaveLength(3)
    expect(json.quiz).toHaveLength(7)
    for (const q of json.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(json[key]).toBeUndefined()
    }
  })
})

describe('the numbers the chapter quotes', () => {
  // SelfCheck answers stay out of the DOM until opened, so a quoted number
  // may live in the rendered text or in the chapter's source.
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'NisqRoadmapChapter.jsx'), 'utf8')
  const text = `${allText()} ${source}`
  const has = (s) => expect(text, s).toContain(s)

  it('part 02: 400, 200 and 20 operations, λ = 1.4, F 0.246 and 0.247; Fig. 1 readouts; 0.41 at 0.25%', () => {
    const c = circuitCounts(20, 20)
    expect(c).toEqual({ one: 400, two: 200, meas: 20 })
    expect(fix(expectedFaults(c, LAB_DEVICE), 1)).toBe('1.4')
    expect(fix(circuitFidelity(c, LAB_DEVICE), 3)).toBe('0.246')
    expect(fix(fidelityApprox(c, LAB_DEVICE), 3)).toBe('0.247')
    expect([fix(F(10, 20), 3), fix(F(50, 20), 4)]).toEqual(['0.496', '0.0299'])
    expect(fix(Math.exp(-1), 2)).toBe('0.37')
    expect(fix(F(20, 20, 0.0025), 2)).toBe('0.41')
    for (const s of ['F = 0.246', '0.247', 'width 10 keeps 0.496, width 20 keeps 0.246 and width 50 keeps 0.0299', '1.0 of the 1.4', 'roughly 0.41', '37%']) has(s)
  })

  it('part 03: depths 27, 54, 14 and 1 at width 50; 73, 27, 11 at 0.5%; 1,116 shots; 4.32 × 10⁻⁵', () => {
    expect(maxDepth(50, LAB_DEVICE, 0.01)).toBe(27)
    expect(maxDepth(50, { ...LAB_DEVICE, e2: 0.002 }, 0.01)).toBe(54)
    expect(maxDepth(50, { ...LAB_DEVICE, e2: 0.01 }, 0.01)).toBe(14)
    expect(maxDepth(50, { ...LAB_DEVICE, e2: 0.001 }, 0.01)).toBe(82)
    expect(maxDepth(50, LAB_DEVICE, 0.5)).toBe(1)
    expect([20, 50, 100].map((w) => maxDepth(w, LAB_DEVICE, 0.01))).toEqual([73, 27, 11])
    expect(Math.round(mitigationOverhead(F(50, 20)))).toBe(1116)
    expect(fix(0.99 ** 1000 * 1e5, 2)).toBe('4.32')
    expect(fix(Math.log(100), 1)).toBe('4.6')
    for (const s of ['27 layers at 0.5%, 54 at 0.2% and 14 at 1%', 'only 1 layer at width 50', '73, 27 and 11 layers', '1,116', '4.32 × 10⁻⁵', '82 layers against 27']) has(s)
  })

  it('part 04: Sycamore λ 6.46 and F 0.149%, 6.25 million samples', () => {
    expect(fix(expectedFaults(SYCAMORE.counts, SYCAMORE.errs), 2)).toBe('6.46')
    expect(fix(circuitFidelity(SYCAMORE.counts, SYCAMORE.errs) * 100, 3)).toBe('0.149')
    expect(samplesForSigma(0.002)).toBeCloseTo(6.25e6)
    for (const s of ['6.46', '0.149%', '0.224%', '6.25 million samples']) has(s)
  })

  it('part 05: p = 0.467%, distance 27 and 1,458, 7.10 × 10⁻⁷, distance 19 and 722, 0.655%, 9.5 steps', () => {
    expect(fix(pForLambda(2.14) * 100, 3)).toBe('0.467')
    expect(distanceFromAnchor(1e-6)).toBe(27)
    expect(patchQubits(27)).toBe(1458)
    expect(fix(projectEps(27) * 1e7, 2)).toBe('7.10')
    const four = { ...BELOW_2024, lambda: 4 }
    expect([distanceFromAnchor(1e-6, four), patchQubits(19)]).toEqual([19, 722])
    expect(fix(projectEps(3) * 100, 3)).toBe('0.655')
    expect(fix(Math.log(1430) / Math.log(2.14), 1)).toBe('9.5')
    expect(2 * 49 - 1).toBe(97)
    for (const s of ['p = 0.467%', 'distance 27', '1,458', '7.10 × 10⁻⁷', 'distance 19 and 722', '0.655%', '= 9.5', '97 in all']) has(s)
  })

  it('part 07: 9.03 million and 72,900 s at d = 27, 93.7 million and 234,900 s at d = 87', () => {
    const a = rsaModel(1e-3)
    expect([a.distance, a.qubits, a.seconds]).toEqual([27, 9025020, 72900])
    expect(fix(a.seconds / 3600, 1)).toBe('20.3')
    const b = rsaModel(pForLambda(2.14))
    expect([b.distance, fix(b.qubits / 1e6, 1), b.seconds]).toEqual([87, '93.7', 234900])
    expect(fix(b.seconds / 3600, 1)).toBe('65.3')
    for (const s of ['9.03 million', '9,025,020', '72,900', '20.3 hours', 'distance 87', '93.7 million', '234,900 s', '65.3 hours']) has(s)
  })

  it('the quiz keys agree with the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(fix(circuitFidelity(circuitCounts(20, 20), LAB_DEVICE), 3)).toBe('0.246')
    expect(quiz[1].explanation).toContain('0.246')
    expect(Math.round(mitigationOverhead(0.03) / 100) * 100).toBe(1100)
    expect(quiz[2].answer).toBe('About 1,100')
    expect(fix(projectEps(9) * 100, 3)).toBe('0.067')
    expect(fix(projectEps(5) * 100, 3)).toBe('0.306')
    expect(quiz[4].answer).toBe('About 0.067%')
  })
})
