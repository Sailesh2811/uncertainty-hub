/**
 * @vitest-environment jsdom
 *
 * Chapter 4 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TwoQubits'
import { CnotTable, GateLab, MeasureTwo, TwoDials, TwoSwitches } from './TwoQubitsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name) => fireEvent.click(buttons(c, name)[0])
const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol

describe('Q-Path chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('two-qubits')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: all four patterns complete the switches', () => {
    const complete = vi.fn()
    const { container } = render(<TwoSwitches complete={complete} />)
    const sw = container.querySelectorAll('.qpc-switch')
    fireEvent.click(sw[0]) // 10
    fireEvent.click(sw[1]) // 11
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(sw[0]) // 01
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: first arrow at |1⟩ and second at |0⟩ makes 10 certain', () => {
    const complete = vi.fn()
    const { container } = render(
      <TwoDials complete={complete} goal={(p) => p[2] >= 0.98} goalText="10" start={[30, 10]} />,
    )
    const [first, second] = container.querySelectorAll('[role="slider"]')
    fireEvent.keyDown(first, { key: 'End' }) // 90
    expect(complete).not.toHaveBeenCalled()
    fireEvent.keyDown(second, { key: 'Home' }) // 0
    expect(complete).toHaveBeenCalledTimes(1)
    const label = container.querySelector('.qpc-bars').getAttribute('aria-label')
    expect(label).toContain('10 1.00')
  })

  it('step 4: both arrows at 45 make every pattern a quarter', () => {
    const complete = vi.fn()
    const { container } = render(
      <TwoDials complete={complete} goal={(p) => p.every((x) => near(x, 0.25))} goalText="25%" start={[0, 0]} />,
    )
    const [first, second] = container.querySelectorAll('[role="slider"]')
    for (let i = 0; i < 3; i++) fireEvent.keyDown(first, { key: 'ArrowUp', shiftKey: true })
    expect(complete).not.toHaveBeenCalled()
    for (let i = 0; i < 3; i++) fireEvent.keyDown(second, { key: 'ArrowUp', shiftKey: true })
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: completes after three different patterns, and Measure waits for Reset', () => {
    const complete = vi.fn()
    const random = vi.spyOn(Math, 'random')
    try {
      const { container } = render(<MeasureTwo complete={complete} need={3} />)
      const outcomes = [0.1, 0.4, 0.6, 0.9] // 00, 01, 10, 11 from four equal bars
      for (const [i, r] of outcomes.entries()) {
        random.mockReturnValue(r)
        press(container, 'Measure both')
        expect(buttons(container, 'Measure both')[0].disabled).toBe(true)
        if (i < 2) expect(complete).not.toHaveBeenCalled()
        press(container, 'Reset')
      }
      expect(complete).toHaveBeenCalled()
      expect(container.textContent).toContain('00 01 10')
    } finally {
      random.mockRestore()
    }
  })

  it('step 6: X on the second qubit makes 01 certain and X on the first does not', () => {
    const complete = vi.fn()
    const { container } = render(<GateLab complete={complete} goal={(p) => p[1] >= 0.98} goalText="01" cnot={false} />)
    expect(buttons(container, 'CNOT').length).toBe(0)
    press(container, 'X on the first qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Clear')
    press(container, 'X on the second qubit')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 8: every pattern through CNOT fills the table', () => {
    const complete = vi.fn()
    const { container } = render(<CnotTable complete={complete} />)
    const sw = container.querySelectorAll('.qpc-switch')
    press(container, 'CNOT') // 00
    fireEvent.click(sw[1])
    press(container, 'CNOT') // 01
    fireEvent.click(sw[0])
    press(container, 'CNOT') // 11
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('11 goes to 10')
    fireEvent.click(sw[1])
    press(container, 'CNOT') // 10
    expect(container.textContent).toContain('10 goes to 11')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 10: H on the first then CNOT makes the agreeing pair', () => {
    const complete = vi.fn()
    const goal = (p) => near(p[0], 0.5) && near(p[3], 0.5) && p[1] <= 0.01 && p[2] <= 0.01
    const { container } = render(<GateLab complete={complete} goal={goal} goalText="agree" />)
    press(container, 'H on the first qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'CNOT')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-chip').length).toBe(2)
  })
})
