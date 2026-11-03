/**
 * @vitest-environment jsdom
 *
 * The sensing track, chapter 2, played through its figures the way a reader
 * would, holding `complete` to each step's own rule and the copy to the
 * plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheFringeThatReadsAField'
import { BiasTwins, RamseySteps, SlopeProbe, TraceFringe, WrapPuzzle } from './TheFringeThatReadsAFieldWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')
const zeros = (c, i) => Number(counts(c, i).match(/(\d+) zeros/)[1])

describe('Q-Path sensing, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-fringe-that-reads-a-field')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: three gates complete it and end at 41 per cent chance of 0', () => {
    const complete = vi.fn()
    const { container } = render(<RamseySteps complete={complete} />)
    expect(container.textContent).toContain('Dial +100.87°')
    press(container, 'Next gate')
    press(container, 'Next gate')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Next gate')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of 0: 41 per cent')
  })

  it('step 2: twelve traced points complete it', () => {
    const complete = vi.fn()
    const { container } = render(<TraceFringe complete={complete} />)
    const [field] = sliders(container)
    for (const b of [3, 6, 9, 12, 15, 18, 21, 24, 27, 30]) set(field, b)
    expect(complete).not.toHaveBeenCalled() // 11 points with the start
    set(field, 33)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-plot').getAttribute('aria-label')).toContain('0.95 at 33')
  })

  it('step 4: only a home field from 6 to 10 µT is steep enough', () => {
    const complete = vi.fn()
    const { container } = render(<SlopeProbe complete={complete} />)
    const [home] = sliders(container)
    for (const b of [0, 2, 4, 5, 11, 15]) set(home, b)
    expect(complete).not.toHaveBeenCalled()
    set(home, 6)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('a change of 0.080')
  })

  it('step 6: the bias turn makes 1 µT visible, and both runs complete it', () => {
    const complete = vi.fn()
    const { container } = render(<BiasTwins complete={complete} />)
    press(container, 'Ask 200 copies', 0)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask 200 copies', 1)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(zeros(container, 0)).toBeGreaterThan(190) // 99 per cent
    expect(zeros(container, 1)).toBeGreaterThan(55) // 41 per cent
    expect(zeros(container, 1)).toBeLessThan(110)
    expect(container.textContent).toContain('by 1 points in A and by 9 points in B')
  })

  it('step 7: 3 and 38.7 µT agree at 1 µs and part at a shorter wait', () => {
    const complete = vi.fn()
    const { container } = render(<WrapPuzzle complete={complete} />)
    press(container, 'Run both fields')
    expect(complete).not.toHaveBeenCalled()
    expect(zeros(container, 0)).toBeGreaterThan(170) // 93 per cent each
    expect(zeros(container, 1)).toBeGreaterThan(170)
    press(container, '0.5 µs')
    press(container, 'Run both fields')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(zeros(container, 0)).toBeGreaterThan(185) // 98 per cent
    expect(zeros(container, 1)).toBeLessThan(15) // 2 per cent
  })
})
