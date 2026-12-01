/**
 * @vitest-environment jsdom
 *
 * Chapter 8 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './RotationsNotFlips'
import { AnyTurn, FewestTurns, FixedPoints, HalfTurns, MakeGate } from './RotationsNotFlipsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name) => fireEvent.click(buttons(c, name)[0])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path chapter 8', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('rotations-not-flips')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: X moves the point everywhere but on its own axis', () => {
    const complete = vi.fn()
    const { container } = render(<FixedPoints complete={complete} />)
    press(container, 'X')
    press(container, 'X')
    press(container, 'X')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Chapter 2 found one of them')
    const [lean, dial] = sliders(container)
    set(lean, 90)
    set(dial, 180) // the back point, on the X axis
    press(container, 'X')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('sits on the axis of the turn')
  })

  it('step 2: Z from two starting points completes, and never moves the odds', () => {
    const complete = vi.fn()
    const { container } = render(<HalfTurns complete={complete} gate={{ kind: 'Z' }} startAt="east" />)
    const odds = () => container.querySelector('.qpc-odds').getAttribute('aria-label')
    press(container, 'Z')
    expect(odds()).toContain('50 per cent')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Z')
    expect(complete).not.toHaveBeenCalled() // the same starting point again
    press(container, 'Start at |0⟩')
    press(container, 'Z')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(odds()).toContain('chance of 0: 100 per cent')
  })

  it('step 4: H from both poles ticks both boxes', () => {
    const complete = vi.fn()
    const { container } = render(<HalfTurns complete={complete} gate={{ kind: 'H' }} wanted={['north', 'south']} startAt="north" />)
    press(container, 'H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(1)
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of 0: 50 per cent')
    press(container, 'H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(1) // the same pole again
    press(container, 'Start at |1⟩')
    press(container, 'H')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(2)
  })

  it('step 5: a quarter turn about the side axis then of the dial lands on the east point', () => {
    const complete = vi.fn()
    const { container } = render(<AnyTurn complete={complete} />)
    const [amount] = sliders(container)
    set(amount, 90)
    press(container, 'Apply the turn') // RY 90: north to front
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Pole axis')
    press(container, 'Apply the turn') // RZ 90: front to east
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-chip').length).toBe(2)
    expect(container.textContent).toContain('On the east point in 2 turns')
  })

  it('step 7: H X H passes all three tests and H X does not', () => {
    const complete = vi.fn()
    const { container } = render(<MakeGate complete={complete} want={{ kind: 'Z' }} allowed={['H', 'X']} />)
    press(container, 'H')
    press(container, 'X')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'H')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(3)
  })

  it('step 8: H S Z reaches the west point in three, and a longer route is told so', () => {
    const complete = vi.fn()
    const { container } = render(<FewestTurns complete={complete} within={3} />)
    press(container, 'H')
    press(container, 'S, a quarter turn about the pole axis')
    press(container, 'S, a quarter turn about the pole axis')
    press(container, 'S, a quarter turn about the pole axis')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Reached, in 4')
    press(container, 'Clear')
    press(container, 'H')
    press(container, 'S, a quarter turn about the pole axis')
    press(container, 'Z')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Reached in 3')
  })
})
