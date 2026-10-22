/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at QAOA.
 *
 * The core physics is already pinned in figures/qaoa.test.js: the cost layer
 * changing nothing to probability, the p = 1 landscape, the warm-started
 * depth curve, sampling, and the restart spread. This file checks the things
 * only the mounted chapter and the JSON on disk can answer: every page
 * renders without an em dash, figure numbers run 1..9 across the whole
 * chapter, the registry and page list agree, and the JSON dropped its theory
 * while keeping what the chapter does not replace.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QaoaChapter from './QaoaChapter.jsx'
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
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'qaoa.json',
)

describe('QaoaChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('qaoa')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QaoaChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('qaoa')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QaoaChapter page={i} />)
      const nums = screen.queryAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      // The practice page holds the lab and the check, not figures.
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(9)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('qaoa')
    const declared = chapterPagesFor('qaoa').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON theory the chapter replaces, and keeps what it does not', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.theory).toBeUndefined()
    expect(json.algorithm_structure).toBeUndefined()
    expect(json.circuit_examples).toBeUndefined()
    expect(json.simulation).toBeTruthy()
    expect(json.simulation.type).toBe('qaoa_optimizer')
    expect(json.guided_experiments.length).toBeGreaterThan(0)
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})
