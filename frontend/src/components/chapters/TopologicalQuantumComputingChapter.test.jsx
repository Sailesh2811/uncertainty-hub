/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Topological Quantum Computing.
 *
 * The arithmetic is already pinned in figures/topological.test.js: the exact
 * splitting decay of the Kitaev chain, the fusion space counts, the 24
 * element braid group, and the two approximation curves. This file checks
 * what only the mounted chapter and the JSON on disk can answer: every page
 * renders without an em dash, figure numbers run 1..6 across the whole
 * chapter rather than restarting per page, the registry and the page list
 * agree, and the JSON dropped the theory-shaped fields the chapter replaces
 * while keeping what a research lesson still needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TopologicalQuantumComputingChapter from './TopologicalQuantumComputingChapter.jsx'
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
  '..', '..', '..', '..', 'backend', 'content', 'research', 'topological_quantum_computing.json',
)

describe('TopologicalQuantumComputingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('topological_quantum_computing')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<TopologicalQuantumComputingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('topological_quantum_computing')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<TopologicalQuantumComputingChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(6)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('topological_quantum_computing')
    const declared = chapterPagesFor('topological_quantum_computing').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
  })

  it('states the counting result the universality part turns on', () => {
    const pages = chapterPagesFor('topological_quantum_computing')
    const braidPage = pages.findIndex((p) => p.parts.some((x) => x.id === 'part-reach'))
    const { container } = render(<TopologicalQuantumComputingChapter page={braidPage} />)
    expect(container.textContent).toContain('24')
    expect(container.textContent).toMatch(/Fibonacci/)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON fields the chapter replaces, and keeps what a research lesson still needs', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    for (const dropped of [
      'overview',
      'historical_context',
      'motivation',
      'core_principles',
      'topological_phases_of_matter',
      'anyons',
      'majorana_zero_modes',
      'mathematical_foundation',
      'braiding_computation',
      'major_concepts',
      'comparison_with_gate_model',
      'hardware_considerations',
      'advantages',
      'challenges',
      'applications',
      'research_directions',
      'industry_relevance',
      'common_misconceptions',
      'interactive_modules',
      'quiz_questions',
      'glossary',
    ]) {
      expect(json[dropped]).toBeUndefined()
    }
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.open_questions.length).toBeGreaterThan(0)
    expect(json.id).toBe('topological_quantum_computing')
  })
})
