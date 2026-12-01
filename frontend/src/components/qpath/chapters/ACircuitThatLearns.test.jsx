/**
 * @vitest-environment jsdom
 *
 * Q-Path machine-learning track, chapter 2, played through its figures the
 * way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './ACircuitThatLearns'
import { Descent, LossCurve, LossMeter, ModelDial, StepSize } from './ACircuitThatLearnsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path machine learning, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-circuit-that-learns')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: 5 answers 0 at 85 per cent once the dial is back by 22.5', () => {
    const complete = vi.fn()
    const { container } = render(<ModelDial complete={complete} />)
    const [t] = sliders(container)
    set(t, 20)
    set(t, -20)
    expect(complete).not.toHaveBeenCalled() // 82 per cent
    set(t, -22.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('chance of 0 85%')
  })

  it('step 2: the loss falls to 0.10 near −22.5 and not at −15', () => {
    const complete = vi.fn()
    const { container } = render(<LossMeter complete={complete} />)
    const [t] = sliders(container)
    set(t, 0)
    expect(container.textContent).toContain('Loss 0.22')
    set(t, -15)
    expect(complete).not.toHaveBeenCalled() // 0.107
    set(t, -22.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Loss 0.091')
  })

  it('step 3: twelve different dials trace the curve', () => {
    const complete = vi.fn()
    const { container } = render(<LossCurve complete={complete} />)
    const [t] = sliders(container)
    for (let i = 0; i < 10; i++) set(t, -90 + 7.5 * i)
    set(t, -90) // a repeat adds nothing
    expect(complete).not.toHaveBeenCalled() // 11 with the start
    set(t, 90)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: descent from 30 reaches the floor within 3 degrees in about nine steps', () => {
    const complete = vi.fn()
    const { container } = render(<Descent complete={complete} />)
    for (let i = 0; i < 6; i++) press(container, 'Take one step')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Take one step')
    expect(complete).toHaveBeenCalledTimes(1)
    press(container, 'Take one step')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Within 3 degrees')
  })

  it('step 6: a run at 4000 and a run at 1000 or less are both needed', () => {
    const complete = vi.fn()
    const { container } = render(<StepSize complete={complete} />)
    press(container, 'Run 8 steps')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Size 4000')
    press(container, '1000')
    press(container, 'Run 8 steps')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
