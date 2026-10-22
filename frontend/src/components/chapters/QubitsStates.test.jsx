/**
 * @vitest-environment jsdom
 *
 * The chapter is hand written JSX rather than generated from JSON, so nothing
 * else in the suite ever mounts it. This does, once per page, which is enough
 * to catch a bad import or a component used before it exists.
 *
 * It also pins the house voice: no em dashes anywhere a reader can see them,
 * in the chapter or in the lesson JSON that renders beneath it. That rule is
 * invisible to eslint and easy to undo one paragraph at a time.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as renderBare, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QubitsStates from './QubitsStates.jsx'
import { chapterPagesFor } from './chapterPages.js'
import BornRule from './figures/BornRule.jsx'
import MeasurementFigure from './figures/Measurement.jsx'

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

// Chapters name other lessons with <LessonLink>, which is a router Link.
const render = (ui, options) => renderBare(ui, { wrapper: MemoryRouter, ...options })

describe('QubitsStates', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor('qubits_states')
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<QubitsStates page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('\u2014')
      unmount()
    }
  })

  it('numbers its figures', () => {
    render(<QubitsStates page={1} />)
    expect(screen.getAllByText(/Fig\. \d/).length).toBeGreaterThan(0)
  })

  // The part 05 worked example says Fig. 5 opens on its 3-4-5 triangle, and
  // the part 09 figure prints the ket it samples from. Both used to disagree
  // with the numbers beside them.
  it('opens the Born rule figure on the worked example triangle', () => {
    const { container, unmount } = render(<BornRule />)
    expect(container.textContent).toContain('α = 0.60')
    expect(container.textContent).toContain('β = 0.80')
    unmount()
  })

  it('prints the measured ket from the angle it samples', () => {
    const { container, unmount } = render(<MeasurementFigure />)
    expect(container.textContent).toContain('0.80 |0⟩ + 0.60 |1⟩')
    unmount()
  })

  it('keeps em dashes out of the lesson content too', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const json = readFileSync(
      join(here, '..', '..', '..', '..', 'backend', 'content', 'beginner', 'qubits_states.json'),
      'utf8',
    )
    expect(json).not.toContain('—')
  })
})
