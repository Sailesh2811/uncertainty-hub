/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Networking.
 *
 * The arithmetic is already pinned in figures/quantumNetworking.test.js: the
 * exponential channel, the 400 km dark count wall, the repeater optimum, the
 * two fidelity fixed points and the 320 km key distribution range. This file
 * checks what only the mounted chapter and the JSON on disk can answer: every
 * page renders without an em dash, figure numbers run 1..6 across the whole
 * chapter rather than restarting per page, the registry and the page list
 * agree, and the JSON dropped the theory-shaped fields the chapter replaces
 * while keeping what a research lesson still needs.
 *
 * This is the last lesson of the course, so it also checks the one thing the
 * old JSON was missing: a research lesson renders open_questions where the
 * other tracks render a quiz, and this file's had none at all.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumNetworkingChapter from './QuantumNetworkingChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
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

const LESSON = 'quantum_networking'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'research', `${LESSON}.json`,
)

describe('QuantumNetworkingChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumNetworkingChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QuantumNetworkingChapter page={i} />)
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

  it('puts the cover on the first page and the exit panel on the last', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<QuantumNetworkingChapter page={0} />)
    // The cover eyebrow is derived from the course roster, not hand-written.
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<QuantumNetworkingChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(10)
    // Five reading pages of two parts each, about 800 words a page.
    expect(chapterPagesFor(LESSON).filter((p) => p.parts.length)).toHaveLength(5)
  })

  it('leaves the JSON with what a research lesson still needs and nothing the chapter replaces', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    expect(json.id).toBe(LESSON)
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.summary.content.length).toBeGreaterThan(200)
    // A research lesson completes on reading, and renders these in place of a
    // quiz. This file had none before the chapter was written.
    expect(json.open_questions.length).toBeGreaterThan(0)
    for (const q of json.open_questions) {
      expect(q.question.length).toBeGreaterThan(20)
      expect(q.importance.length).toBeGreaterThan(80)
    }
    for (const key of ['theory', 'core_principles', 'overview', 'workflow', 'quiz']) {
      expect(json[key]).toBeUndefined()
    }
  })

  it('keeps the JSON in the chapter\'s plain voice', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })
})
