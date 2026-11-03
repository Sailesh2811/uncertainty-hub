/**
 * @vitest-environment jsdom
 *
 * Optimisation and finance, chapter 2, played through its figures the way
 * a reader would, holding `complete` to each step's own rule, the scores
 * to lib/quantum/adiabatic.js through the pattern-order bridge, and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AChoiceInQubits'
import { DecisionSwitches, LowestBar, MarkAndReflect, SignFlipMeasure, SpreadAndMeasure } from './AChoiceInQubitsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { groverChance } from '../../../lib/qpathMany'
import { scoreOf } from '../../../lib/qpathOptimise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Optimisation and finance, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-choice-in-qubits')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the bridge: 011 scores 0, 101 scores 4, and Grover reaches 78.1 then 94.5 per cent', () => {
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
    expect(groverChance(3, '011', 1)).toBeCloseTo(0.7812, 4)
    expect(groverChance(3, '011', 2)).toBeCloseTo(0.9453, 4)
  })

  it('step 1: the switches complete at 011, the 3 and the 4 moved', () => {
    const complete = vi.fn()
    const { container } = render(<DecisionSwitches complete={complete} />)
    press(container, 'The 2: 0. Press to flip.')
    expect(container.textContent).toContain('Pattern 100')
    expect(container.textContent).toContain('score 100')
    press(container, 'The 2: 1. Press to flip.')
    press(container, 'The 3: 0. Press to flip.')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'The 4: 0. Press to flip.')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Pile A 7, pile B 7, score 0')
  })

  it('step 2: tapping a higher bar says so, the lowest bar completes', () => {
    const complete = vi.fn()
    const { container } = render(<LowestBar complete={complete} />)
    press(container, '101: 4')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeTruthy()
    press(container, '011: 0')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: measuring before the spread does not complete, after it does', () => {
    const complete = vi.fn()
    const { container } = render(<SpreadAndMeasure complete={complete} shots={40} />)
    press(container, 'Measure 40 copies')
    expect(complete).not.toHaveBeenCalled()
    expect(counts(container)).toContain('40 of 000')
    press(container, 'H on all three')
    press(container, 'Measure 40 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('out of 40')
    expect(counts(container)).not.toContain('40 of 000')
  })

  it('step 5: the flip keeps the chance at 12.5 per cent and completes on the measurement', () => {
    const complete = vi.fn()
    const { container } = render(<SignFlipMeasure complete={complete} shots={40} />)
    press(container, 'Measure 40 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Flip the sign of 011')
    expect(container.textContent).toContain('Chance of 011: 12.5 per cent')
    expect(container.querySelector('.qpc-bars').getAttribute('aria-label')).toContain('011 -0.35')
    press(container, 'Measure 40 copies')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 7: one round is 78.1 per cent, two rounds pass 90 and complete', () => {
    const complete = vi.fn()
    const { container } = render(<MarkAndReflect complete={complete} />)
    press(container, 'Reflect about the average')
    expect(container.textContent).toContain('Chance of 011: 12.5 per cent')
    press(container, 'Mark 011')
    press(container, 'Reflect about the average')
    expect(container.textContent).toContain('Chance of 011: 78.1 per cent')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Mark 011')
    press(container, 'Reflect about the average')
    expect(container.textContent).toContain('Chance of 011: 94.5 per cent')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
