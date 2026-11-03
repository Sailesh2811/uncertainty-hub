/**
 * @vitest-environment jsdom
 *
 * Q-Path machine-learning track, chapter 3, played through its figures the
 * way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './HowAlikeAreTwoStates'
import { KernelVote, MeasureOverlap, OverlapDial, TwoKernels } from './HowAlikeAreTwoStatesWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path machine learning, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('how-alike-are-two-states')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: 45 degrees from the fixed arrow is 50 per cent alike', () => {
    const complete = vi.fn()
    const { container } = render(<OverlapDial complete={complete} />)
    const [a] = sliders(container)
    set(a, 50)
    set(a, 60)
    expect(complete).not.toHaveBeenCalled()
    set(a, 65)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: three pairs measured, one with the numbers equal, which counts all zeros', () => {
    const complete = vi.fn()
    const { container } = render(<MeasureOverlap complete={complete} />)
    const [x, y] = sliders(container)
    press(container, 'Ask 100 copies') // (2, 6)
    set(y, 9)
    press(container, 'Ask 100 copies') // (2, 9)
    set(x, 4)
    press(container, 'Ask 100 copies') // (4, 9)
    expect(complete).not.toHaveBeenCalled() // three pairs, none equal
    set(y, 4)
    press(container, 'Ask 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('100 zeros and 0 ones')
  })

  it('step 4: the vote ties at 5 and only there', () => {
    const complete = vi.fn()
    const { container } = render(<KernelVote complete={complete} />)
    const [x] = sliders(container)
    set(x, 4.5)
    expect(container.textContent).toContain('+0.37')
    set(x, 5.5)
    expect(complete).not.toHaveBeenCalled()
    set(x, 5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('a tie')
  })

  it('step 6: at (0, 5) the separate and linked kernels differ by a half', () => {
    const complete = vi.fn()
    const { container } = render(<TwoKernels complete={complete} />)
    const [x, y] = sliders(container)
    set(x, 1)
    expect(complete).not.toHaveBeenCalled()
    set(x, 0)
    set(y, 5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('50% against 0%')
  })
})
