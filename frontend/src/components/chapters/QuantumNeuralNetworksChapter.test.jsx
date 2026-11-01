/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Neural Networks.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins the numbers the prose, the
 * worked examples, the recap and the quiz quote, on the same lib/ml/qnn.js
 * the figures and the lab draw from (lib/ml/qnn.test.js pins the rest).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumNeuralNetworksChapter from './QuantumNeuralNetworksChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import {
  fitRun, classifierRun, qcnnRun, correlatorRule, plateauPoint, runsPerStep, classifierModel, fitModel, paramCount,
} from '../../lib/ml/qnn.js'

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

const LESSON = 'quantum_neural_networks'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const f3 = (v) => v.toFixed(3)

function allText() {
  const pages = chapterPagesFor(LESSON)
  let text = ''
  for (let i = 0; i < pages.length; i += 1) {
    const { container, unmount } = render(<QuantumNeuralNetworksChapter page={i} />)
    text += ` ${container.textContent}`
    unmount()
  }
  return text
}

describe('QuantumNeuralNetworksChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumNeuralNetworksChapter page={i} />)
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
      const { container, unmount } = render(<QuantumNeuralNetworksChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7])
  }, 60000)

  it('puts the cover on the first page, and the exit panel, closing the elective on its capstone, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumNeuralNetworksChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumNeuralNetworksChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.textContent).toContain('so does the Classical and Quantum-Assisted Machine Learning elective')
    expect(last.container.querySelector('a[href="/projects/quantum-kernel-svm"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Schuld, R. Sweke and J. J. Meyer')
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
    expect(json.chapter).toMatch(/QuantumNeuralNetworksChapter\.jsx/)
    expect(json.simulation.type).toBe('qnn_lab')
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
    expect(Math.acos(0.8).toFixed(3)).toBe('0.644')
    expect(text).toContain('θ = 0.644')
    // Part 02.
    expect(f3(fitRun(2, 1).loss.at(-1))).toBe('0.320')
    expect(f3(fitRun(2, 2).amps[2])).toBe('0.800')
    expect(text).toContain('the loss stops at 0.320')
    // Part 03.
    expect(text).toContain('1,440 circuits per step')
    expect(text).toContain('172,800 over 120 steps')
    expect(text).toContain('−0.597')
    // Part 04.
    const c = classifierRun(3, 4)
    expect(text).toContain(`training points and ${f3(c.qnn.test)} on the test`)
    expect(text).toContain(`network scores ${f3(c.mlp.train)} and ${f3(c.mlp.test)}`)
    // Part 05.
    const q = qcnnRun()
    expect(text).toContain(`crosses zero at h = ${q.crossing.toFixed(2)}`)
    expect(text).toContain(`above the midpoint of the training values, ${f3(correlatorRule().threshold)}`)
    expect(text).toContain(`crosses at h = ${correlatorRule().crossing.toFixed(2)}`)
    // Part 07.
    for (const [n, d, cst, s] of [[2, 'deep', 'global', '0.277'], [6, 'deep', 'global', '0.0158'], [6, 'deep', 'local', '0.069'], [2, 'shallow', 'local', '0.345'], [6, 'shallow', 'local', '0.380']]) {
      const v = plateauPoint(n, d, cst)
      expect(v.toFixed(s.length - 2)).toBe(s)
      expect(text).toContain(s)
    }
  }, 60000)

  it('keys the quiz to the module', () => {
    const quiz = JSON.parse(readFileSync(contentPath(), 'utf8')).quiz
    expect(quiz[0].answer).toBe('3')
    expect(quiz[2].answer).toBe(runsPerStep(classifierModel(3), 40).toLocaleString('en-US'))
    expect(paramCount(classifierModel(3).ops)).toBe(18)
    expect(quiz[3].answer).toMatch(/^0\.320/)
    expect(f3(fitRun(3, 2).loss.at(-1))).toBe('0.320')
    expect(paramCount(fitModel(2).ops)).toBe(9)
    expect(quiz[5].answer).toBe('A shallow circuit with a local cost')
    expect(plateauPoint(6, 'shallow', 'local')).toBeGreaterThan(plateauPoint(2, 'shallow', 'local') * 0.9)
    expect(quiz[6].answer).toMatch(/one standard error/)
  })
})
