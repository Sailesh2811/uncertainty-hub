/**
 * @vitest-environment jsdom
 *
 * Chapter 14 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AnsweredInOneTry'
import { BoxAsSign, HiddenRule, OneTry, PiecesOfRules, TwoInputBox } from './AnsweredInOneTryWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const bars = (c, i = 0) => c.querySelectorAll('.qpc-bars')[i].getAttribute('aria-label')
const outcome = (c) => c.querySelector('.qpc-outcome-value')?.textContent.replace('Measured ', '')

describe('Q-Path chapter 14', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('answered-in-one-try')
    expect(chapter).toBeTruthy()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: both inputs must be asked, and only the right classification completes it', () => {
    const complete = vi.fn()
    const { container } = render(<HiddenRule complete={complete} rule="same" />)
    expect(buttons(container, 'Constant')[0].disabled).toBe(true)
    press(container, 'Ask with 0')
    expect(container.textContent).toContain('in 0 → out 0')
    press(container, 'Ask with 1')
    expect(container.textContent).toContain('in 1 → out 1')
    expect(container.textContent).toContain('Questions asked: 2')
    press(container, 'Constant')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).not.toBeNull()
    press(container, 'Balanced')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('The rule was same, which is balanced')
    cleanup()
    const constant = vi.fn()
    const c2 = render(<HiddenRule complete={constant} rule="one" />).container
    press(c2, 'Ask with 0')
    press(c2, 'Ask with 1')
    expect(c2.textContent).toContain('in 0 → out 1')
    press(c2, 'Constant')
    expect(constant).toHaveBeenCalledTimes(1)
  })

  it('step 3: every rule flips signs without moving a chance, and all four complete it', () => {
    const complete = vi.fn()
    const { container } = render(<BoxAsSign complete={complete} />)
    expect(bars(container)).toContain('0 0.71, 1 0.71')
    press(container, 'Same')
    expect(bars(container)).toContain('0 0.71, 1 -0.71')
    expect(container.querySelectorAll('.qpc-bars-bar.is-marked').length).toBe(1)
    expect(container.textContent).toContain('Chance of 0: 50 per cent, chance of 1: 50 per cent')
    press(container, 'Opposite')
    expect(bars(container)).toContain('0 -0.71, 1 0.71')
    press(container, 'Always 1')
    expect(bars(container)).toContain('0 -0.71, 1 -0.71')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Always 0')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: constant reads 0 and balanced reads 1 in one run, all four runs complete it', () => {
    const complete = vi.fn()
    const { container } = render(<OneTry complete={complete} />)
    press(container, 'Run once')
    expect(outcome(container)).toBe('0')
    expect(container.textContent).toContain('so the rule is constant')
    press(container, 'Same')
    press(container, 'Run once')
    expect(outcome(container)).toBe('1')
    expect(container.textContent).toContain('so the rule is balanced')
    press(container, 'Opposite')
    press(container, 'Run once')
    expect(outcome(container)).toBe('1')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Always 1')
    press(container, 'Run once')
    expect(outcome(container)).toBe('0')
    expect(complete).toHaveBeenCalledTimes(1)
    press(container, 'Run once')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: the pieces agree for a constant rule and cancel for a balanced one', () => {
    const complete = vi.fn()
    const { container } = render(<PiecesOfRules complete={complete} />)
    expect(bars(container, 1)).toContain('sum 1.00')
    expect(bars(container, 2)).toMatch(/sum -?0.00/)
    press(container, 'Always 1')
    expect(complete).not.toHaveBeenCalled()
    expect(bars(container, 1)).toContain('sum -1.00')
    press(container, 'Opposite')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(bars(container, 1)).toMatch(/sum -?0.00/)
    expect(bars(container, 2)).toContain('sum -1.00')
    expect(container.textContent).toContain('The answer is 1 for certain')
  })

  it('step 7: two inputs read 00 for constant and never 00 for balanced', () => {
    const complete = vi.fn()
    const { container } = render(<TwoInputBox complete={complete} />)
    press(container, 'Run once')
    expect(outcome(container)).toBe('00')
    press(container, 'Always 1')
    press(container, 'Run once')
    expect(outcome(container)).toBe('00')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Bits differ')
    press(container, 'Run once')
    expect(outcome(container)).not.toBe('00')
    expect(container.textContent).toContain('so the rule is balanced')
    expect(complete).toHaveBeenCalledTimes(1)
    press(container, 'First bit is 0')
    press(container, 'Run once')
    expect(outcome(container)).toBe('10')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
