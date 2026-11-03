/**
 * @vitest-environment jsdom
 *
 * Chapter 10 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './FourShadowsThenEight'
import { DoublingSlider, MeasureSpread, ThreeDials, ThreeSwitches } from './FourShadowsThenEightWidgets'
import GateLabN from '../player/GateLabN'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name) => fireEvent.click(buttons(c, name)[0])
const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path chapter 10', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('four-shadows-then-eight')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: all eight patterns complete the switches, seven do not', () => {
    const complete = vi.fn()
    const { container } = render(<ThreeSwitches complete={complete} />)
    const sw = container.querySelectorAll('.qpc-switch')
    // A Gray-code walk: 000 100 110 010 011 111 101, then 001 is the eighth.
    fireEvent.click(sw[0])
    fireEvent.click(sw[1])
    fireEvent.click(sw[0])
    fireEvent.click(sw[2])
    fireEvent.click(sw[0])
    fireEvent.click(sw[1])
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('7 of 8 patterns found')
    fireEvent.click(sw[0])
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('8 of 8 patterns found')
  })

  it('step 3: arrows at |1⟩, |0⟩, |1⟩ make 101 certain', () => {
    const complete = vi.fn()
    const { container } = render(
      <ThreeDials complete={complete} goal={(p) => p[5] >= 0.98} goalText="101" start={[20, 60, 10]} />,
    )
    const [first, second, third] = container.querySelectorAll('[role="slider"]')
    fireEvent.keyDown(first, { key: 'End' }) // 90
    fireEvent.keyDown(second, { key: 'Home' }) // 0
    expect(complete).not.toHaveBeenCalled()
    fireEvent.keyDown(third, { key: 'End' }) // 90
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-bars').getAttribute('aria-label')).toContain('101 1.00')
  })

  it('step 4: one H per qubit spreads the eight bars evenly, two of three does not', () => {
    const complete = vi.fn()
    const { container } = render(
      <GateLabN complete={complete} n={3} single={['H']} cnot={false} goal={(p) => p.every((x) => near(x, 0.125))} goalText="spread" />,
    )
    expect(buttons(container, 'X on the first qubit').length).toBe(0)
    press(container, 'H on the first qubit')
    press(container, 'H on the second qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'H on the third qubit')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Done.')
  })

  it('step 6: completes after four different patterns, and Measure waits for Reset', () => {
    const complete = vi.fn()
    const random = vi.spyOn(Math, 'random')
    try {
      const { container } = render(<MeasureSpread complete={complete} need={4} />)
      const outcomes = [0.05, 0.2, 0.2, 0.45, 0.95] // 000, 001, 001 again, 011, 111 from eight equal bars
      for (const [i, r] of outcomes.entries()) {
        random.mockReturnValue(r)
        press(container, 'Measure all three')
        expect(buttons(container, 'Measure all three')[0].disabled).toBe(true)
        if (i < 4) expect(complete).not.toHaveBeenCalled()
        press(container, 'Reset')
      }
      expect(complete).toHaveBeenCalledTimes(1)
      expect(container.textContent).toContain('000 001 011 111')
    } finally {
      random.mockRestore()
    }
  })

  it('step 7: the slider prints 2 to the n bars and completes at ten qubits', () => {
    const complete = vi.fn()
    const { container } = render(<DoublingSlider complete={complete} start={1} max={10} />)
    const slider = container.querySelector('input[type="range"]')
    set(slider, 3)
    expect(container.querySelector('output').textContent).toContain('8 bars')
    expect(container.querySelector('.qpc-bars')).not.toBeNull()
    set(slider, 9)
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('output').textContent).toContain('512 bars')
    expect(container.querySelector('.qpc-bars')).toBeNull()
    set(slider, 10)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('output').textContent).toContain('1024 bars')
    expect(container.querySelector('.qpc-strip').getAttribute('aria-label')).toContain('2, 4, 8, 16, 32, 64, 128, 256, 512, 1024')
  })
})
