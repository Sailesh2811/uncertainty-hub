/**
 * @vitest-environment jsdom
 *
 * Molecules and drugs, chapter 4, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './FromEnergyToADrug'
import { ContactCurve, FoldFactor, OrderPipeline, TwoShapes } from './FromEnergyToADrugWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const card = (c, start) => fireEvent.click([...c.querySelectorAll('button')].find((b) => b.getAttribute('aria-label').startsWith(start)))

describe('Q-Path molecules, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('from-energy-to-a-drug')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: completes at the strongest binding, 0.75 angstrom, and reads -126.2', () => {
    const complete = vi.fn()
    const { container } = render(<ContactCurve complete={complete} />)
    const [r] = sliders(container)
    set(r, 8) // 0.70
    set(r, 10) // 0.80
    expect(complete).not.toHaveBeenCalled()
    set(r, 9) // 0.75
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Binding: −126.2 kcal/mol')
  })

  it('step 3: completes only with A at 0.75 and B at 1.10, and the gap is 36.3', () => {
    const complete = vi.fn()
    const { container } = render(<TwoShapes complete={complete} />)
    const [a, b] = sliders(container)
    set(b, 16) // B at 1.10 first
    expect(complete).not.toHaveBeenCalled()
    set(a, 10) // A at 0.80
    expect(complete).not.toHaveBeenCalled()
    set(a, 9) // A at 0.75
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('B minus A: +36.3 kcal/mol')
  })

  it('step 4: about a hundred to one at 2.7 kcal/mol', () => {
    const complete = vi.fn()
    const { container } = render(<FoldFactor complete={complete} />)
    const [g] = sliders(container)
    set(g, 20) // 2.0
    set(g, 30) // 3.0, 158 to 1
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('found 158 times')
    set(g, 27)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('found 95 times')
  })

  it('step 7: the funnel completes only in order', () => {
    const complete = vi.fn()
    const { container } = render(<OrderPipeline complete={complete} />)
    card(container, 'Make a handful')
    expect(container.textContent).toContain('Not that one yet.')
    card(container, 'Screen thousands')
    card(container, 'Refine the best')
    expect(complete).not.toHaveBeenCalled()
    card(container, 'Make a handful')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('In order.')
  })
})
