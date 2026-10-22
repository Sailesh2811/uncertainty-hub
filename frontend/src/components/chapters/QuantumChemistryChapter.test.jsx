/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Quantum Chemistry.
 *
 * The arithmetic is already pinned in figures/quantumChemistry.test.js: the
 * electronic structure calculation against its textbook values, the exact
 * operator weights for both fermionic encodings, the resource counts, and the
 * four-qubit Pauli Hamiltonian whose ground state agrees with the closed-form
 * answer. This file checks what only the mounted chapter and the JSON on disk
 * can answer: every page renders without an em dash, figure numbers run 1..5
 * across the whole chapter rather than restarting per page, the registry and
 * the page list agree, and the JSON dropped the theory-shaped fields the
 * chapter replaces while keeping what a research lesson still needs.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuantumChemistryChapter from './QuantumChemistryChapter.jsx'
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
  '..', '..', '..', '..', 'backend', 'content', 'research', 'quantum_chemistry.json',
)

describe('QuantumChemistryChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('quantum_chemistry')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QuantumChemistryChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      unmount()
    }
  })

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor('quantum_chemistry')
    for (let i = 0; i < pages.length; i += 1) {
      const { unmount } = render(<QuantumChemistryChapter page={i} />)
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
    expect(CHAPTER_LESSON_IDS).toContain('quantum_chemistry')
    const declared = chapterPagesFor('quantum_chemistry').flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(5)
  })

  it('shows the real calculation on the first page, not a described one', () => {
    const { container } = render(<QuantumChemistryChapter page={0} />)
    // The textbook energies, produced by the figure's own calculation.
    expect(container.textContent).toContain('-1.11672')
    expect(container.textContent).toContain('-1.13728')
  })

  it('shows a fifteen-term Hamiltonian and a shot count on the costs page', () => {
    const pages = chapterPagesFor('quantum_chemistry')
    const index = pages.findIndex((p) => p.parts.some((x) => x.id === 'part-measure'))
    const { container } = render(<QuantumChemistryChapter page={index} />)
    expect(container.textContent).toContain('14 plus a constant')
    expect(container.textContent).toMatch(/million/)
  })

  it('keeps em dashes out of the lesson content too', () => {
    expect(readFileSync(contentPath(), 'utf8')).not.toContain('—')
  })

  it('drops the JSON fields the chapter replaces, and keeps what a research lesson still needs', () => {
    const json = JSON.parse(readFileSync(contentPath(), 'utf8'))
    for (const dropped of [
      'theory',
      'historical_context',
      'motivation',
      'core_principles',
      'electronic_structure_problem',
      'molecular_representation',
      'mathematical_foundation',
      'classical_quantum_chemistry_methods',
      'born_oppenheimer_approximation',
      'basis_sets',
      'second_quantization',
      'fermionic_operators',
      'molecular_encoding',
      'benchmark_molecules',
      'quantum_algorithms',
      'ansatz_design',
      'hardware_constraints',
      'nisq_vs_fault_tolerant_chemistry',
      'measurement_challenges',
      'error_mitigation',
      'applications',
      'industry_ecosystem',
      'advantages',
      'limitations',
      'research_frontiers',
      'quantum_advantage_debate',
      'common_misconceptions',
      'assessment',
      'thought_experiments',
    ]) {
      expect(json[dropped]).toBeUndefined()
    }
    expect(json.level).toBe('research')
    expect(json.simulation).toBeTruthy()
    expect(json.open_questions.length).toBeGreaterThan(0)
    expect(json.id).toBe('quantum_chemistry')
  })
})
