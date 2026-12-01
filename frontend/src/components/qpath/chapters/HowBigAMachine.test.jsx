/**
 * @vitest-environment jsdom
 *
 * Molecules and drugs, chapter 5, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './HowBigAMachine'
import { CleanRun, MachineLadder, OrbitalsToQubits, PatchPicker } from './HowBigAMachineWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { COURSES } from '../../../lib/courses'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path molecules, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('how-big-a-machine')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the recap links to the applied course by its short name', () => {
    const recap = STEPS.at(-1)
    const { container } = render(<MemoryRouter>{recap.render({ done: true, complete: () => {} })}</MemoryRouter>)
    const link = container.querySelector('a')
    expect(link.getAttribute('href')).toBe('/learn?course=applied')
    expect(link.textContent).toBe(COURSES.find((c) => c.key === 'applied').short)
    expect(container.textContent).not.toMatch(/[–—]/)
  })

  it('step 1: completes at 76 orbitals with 2,196 logical qubits', () => {
    const complete = vi.fn()
    const { container } = render(<OrbitalsToQubits complete={complete} />)
    const [n] = sliders(container)
    set(n, 54)
    expect(complete).not.toHaveBeenCalled()
    set(n, 76)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Total logical qubits: 2,196')
  })

  it('step 3: completes only at 1 in 1,000 and 1 in a trillion: size 23, 1,058 each', () => {
    const complete = vi.fn()
    const { container } = render(<PatchPicker complete={complete} />)
    expect(container.textContent).toContain('Code size: 7')
    press(container, '1 in 1,000')
    expect(complete).not.toHaveBeenCalled()
    press(container, '1 in a trillion')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Code size: 23')
    expect(container.textContent).toContain('per logical one: 1,058')
    expect(container.textContent).toContain('2.3 million')
    press(container, '1 in 10,000')
    expect(container.textContent).toContain('Code size: 11')
    expect(container.textContent).toContain('per logical one: 242')
  })

  it('step 4: completes once all three bars are revealed', () => {
    const complete = vi.fn()
    const { container } = render(<MachineLadder complete={complete} />)
    press(container, 'Reveal Largest chips today')
    press(container, 'Reveal FeMoco, 2021 plan')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Reveal FeMoco, 2017 plan')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('10.0 million qubits')
  })

  it('step 6: the clean run is a coin toss between 500 and 900 gates', () => {
    const complete = vi.fn()
    const { container } = render(<CleanRun complete={complete} />)
    const [g] = sliders(container)
    set(g, 6) // 300 gates
    set(g, 20) // 1000 gates
    expect(complete).not.toHaveBeenCalled()
    set(g, 14) // 700 gates
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Chance of a clean run: 50%')
  })
})
