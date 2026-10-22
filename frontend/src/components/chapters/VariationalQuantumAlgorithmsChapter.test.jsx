/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Variational Quantum Algorithms.
 *
 * The core arithmetic is already pinned in figures/vqaSurvey.test.js: the
 * one-layer equivalence between the product and entangled ansatz families,
 * the expressibility gap that opens at greater depth, the exact Haar
 * reference, and the optimizer-race comparisons. This file checks the things
 * only the mounted chapter and the JSON on disk can answer: every page
 * renders without an em dash, figure numbers run 1..5 across the whole
 * chapter, the registry and page list agree, and the JSON dropped the
 * theory-shaped fields the chapter replaces while keeping what a research
 * lesson still needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import VariationalQuantumAlgorithmsChapter from './VariationalQuantumAlgorithmsChapter.jsx'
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
  '..', '..', '..', '..', 'backend', 'content', 'research', 'variational_quantum_algorithms.json',
)

describe('VariationalQuantumAlgorithmsChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('variational_quantum_algorithms')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<VariationalQuantumAlgorithmsChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('variational_quantum_algorithms')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<VariationalQuantumAlgorithmsChapter page={i} />)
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
    expect(CHAPTER_LESSON_IDS).toContain('variational_quantum_algorithms')
    const declared = chapterPagesFor('variational_quantum_algorithms').flatMap((p) => p.parts.map((x) => x.id))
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
    expect(json.popular_algorithms).toBeUndefined()
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.open_questions.length).toBeGreaterThan(0)
    expect(json.id).toBe('variational_quantum_algorithms')
  })
})
