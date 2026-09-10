/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Fault Tolerant Quantum Computing.
 *
 * The arithmetic is already pinned in figures/faultTolerance.test.js: the
 * Pauli propagation that breaks the shared ancilla circuit, the concatenation
 * recursion, the Eastin-Knill table, the distillation fixed point, and the
 * resource model reproducing a published code distance. This file checks what
 * only the mounted chapter and the JSON on disk can answer: every page renders
 * without an em dash, figure numbers run 1..6 across the whole chapter rather
 * than restarting per page, the registry and the page list agree, and the JSON
 * dropped the theory-shaped fields the chapter replaces while keeping what a
 * research lesson still needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import FaultTolerantQuantumComputingChapter from './FaultTolerantQuantumComputingChapter.jsx'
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

const LESSON = 'fault_tolerant_quantum_computing'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', `${LESSON}.json`,
)

describe('FaultTolerantQuantumComputingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<FaultTolerantQuantumComputingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<FaultTolerantQuantumComputingChapter page={i} />)
      const nums = screen.getAllByText(/Fig\. \d+/).map((el) => Number(el.textContent.match(/\d+/)[0]))
      expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(seen[0]).toBe(1)
    expect(seen[seen.length - 1]).toBe(6)
  })

  it('puts the cover on the first page and the lab rail on the last', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<FaultTolerantQuantumComputingChapter page={0} />)
    expect(first.container.textContent).toContain('Research · Chapter 5')
    expect(first.container.textContent).not.toContain('End of research chapter 5')
    first.unmount()

    const last = render(<FaultTolerantQuantumComputingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('End of research chapter 5')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(6)
  })

  it('leaves the JSON with what a research lesson still needs and nothing the chapter replaces', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.open_questions.length).toBeGreaterThan(0)
    expect(json.summary.content.length).toBeGreaterThan(200)
    // The chapter supplies the theory now, so none of these may come back.
    for (const key of ['theory', 'core_principles', 'overview', 'workflow', 'quiz']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('keeps the JSON in the chapter\'s plain voice', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })
})
