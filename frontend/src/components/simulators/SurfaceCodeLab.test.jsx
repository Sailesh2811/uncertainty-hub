/**
 * @vitest-environment jsdom
 *
 * The surface code lab mounts on the chapter's lattice, lights checks when a
 * qubit is clicked, and its lesson JSON is in the chapter-backed schema.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import SurfaceCodeLab from './SurfaceCodeLab.jsx'

const json = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', 'surface_code.json',
), 'utf8'))

afterEach(cleanup)

describe('SurfaceCodeLab', () => {
  it('draws eight checks and nine qubits, and a click on q4 lights two Z checks', () => {
    const { container } = render(<SurfaceCodeLab lesson={json} />)
    expect(container.querySelectorAll('.surface-lab-face')).toHaveLength(8)
    expect(container.querySelectorAll('.surface-lab-face.is-x')).toHaveLength(4)
    const q4 = screen.getByRole('button', { name: /Data qubit 4:/ })
    fireEvent.click(q4)
    const fired = container.querySelectorAll('.surface-lab-face.is-fired')
    expect(fired).toHaveLength(2)
    fired.forEach((f) => expect(f.classList.contains('is-z')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: /Decode/ }))
    expect(container.textContent).toContain('Corrected')
    expect(container.textContent).not.toMatch(/[–—]/)
  })

  it('reports a logical error for X on q0 and q1', () => {
    const { container } = render(<SurfaceCodeLab lesson={json} />)
    fireEvent.click(screen.getByRole('button', { name: /Data qubit 0:/ }))
    fireEvent.click(screen.getByRole('button', { name: /Data qubit 1:/ }))
    fireEvent.click(screen.getByRole('button', { name: /Decode/ }))
    expect(container.textContent).toContain('Logical X error')
  })

  it('has a lesson JSON in the chapter schema', () => {
    expect(Object.keys(json).sort()).toEqual(['chapter', 'guided_experiments', 'id', 'level', 'quiz', 'simulation', 'title'])
    expect(json.guided_experiments.length).toBeGreaterThanOrEqual(3)
    expect(json.quiz.length).toBeGreaterThanOrEqual(5)
    for (const q of json.quiz) {
      expect(Object.keys(q).sort()).toEqual(['answer', 'explanation', 'options', 'question'])
      expect(q.options).toContain(q.answer)
    }
  })
})
