/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Machine Learning.
 *
 * The core arithmetic is already pinned in figures/qmlSurvey.test.js: the
 * exact frequency bound data re-uploading sets, the Gram-matrix separations
 * (quantum against classical, on an ordinary dataset), the kernel-target
 * alignment scores, and the trainability trend against re-uploading depth.
 * This file checks the things only the mounted chapter and the JSON on disk
 * can answer: every page renders without an em dash, figure numbers run
 * 1..5 across the whole chapter, the registry and page list agree, and the
 * JSON dropped the theory-shaped fields the chapter replaces while keeping
 * what a research lesson still needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumMachineLearningChapter from './QuantumMachineLearningChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'

// The chapter names other lessons with <LessonLink>, which needs a router.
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

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', 'quantum_machine_learning.json',
)

describe('QuantumMachineLearningChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('quantum_machine_learning')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumMachineLearningChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('quantum_machine_learning')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QuantumMachineLearningChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(5)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('quantum_machine_learning')
    const declared = chapterPagesFor('quantum_machine_learning').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(5)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON fields the chapter replaces, and keeps what a research lesson still needs', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.overview).toBeUndefined()
    expect(json.core_principles).toBeUndefined()
    expect(json.mathematical_foundation).toBeUndefined()
    expect(json.components).toBeUndefined()
    expect(json.workflow).toBeUndefined()
    expect(json.optimization_methods).toBeUndefined()
    expect(json.optimization_challenges).toBeUndefined()
    expect(json.hardware_considerations).toBeUndefined()
    expect(json.quantum_advantage_debate).toBeUndefined()
    expect(json.advantages).toBeUndefined()
    expect(json.challenges).toBeUndefined()
    expect(json.applications).toBeUndefined()
    expect(json.research_directions).toBeUndefined()
    expect(json.industry_relevance).toBeUndefined()
    expect(json.common_misconceptions).toBeUndefined()
    expect(json.interactive_modules).toBeUndefined()
    expect(json.historical_context).toBeUndefined()
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.open_questions.length).toBeGreaterThan(0)
    expect(json.id).toBe('quantum_machine_learning')
  })
})
