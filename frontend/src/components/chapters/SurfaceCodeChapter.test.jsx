/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Surface Codes.
 *
 * The core arithmetic (stabilisers commute, every single qubit error is
 * detected, every row and column is a valid logical operator of weight 3)
 * is checked directly against figures/surfaceCode.js. This file checks what
 * only the mounted chapter and the JSON on disk can answer: every page
 * renders without an em dash, figure numbers run 1..8 across the whole
 * chapter, and the registry and page list agree.
 *
 * Unlike the other advanced chapters, this lesson's JSON theory is left in
 * place rather than removed: the task that added this chapter was scoped to
 * not touch backend/content/advance/surface_code.json at all. The registry's
 * own doc comment already says a chapter-backed lesson's JSON theory simply
 * stops being read, so leaving it is harmless.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import SurfaceCodeChapter from './SurfaceCodeChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'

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
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'surface_code.json',
)

describe('SurfaceCodeChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('surface_code')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<SurfaceCodeChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('surface_code')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<SurfaceCodeChapter page={i} />)
      const nums = screen.getAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(8)
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain('surface_code')
    const declared = chapterPagesFor('surface_code').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(8)
  })

  it('keeps the JSON on disk usable by the lab and the quiz', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.id).toBe('surface_code')
    expect(json.simulation).toBeTruthy()
    expect(json.quiz.length).toBeGreaterThan(0)
  })
})
