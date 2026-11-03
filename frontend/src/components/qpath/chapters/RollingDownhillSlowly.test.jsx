/**
 * @vitest-environment jsdom
 *
 * Optimisation and finance, chapter 3, played through its figures the way
 * a reader would, holding `complete` to each step's own rule, the blend to
 * lib/quantum/adiabatic.js through the pattern-order bridge, and the copy
 * to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './RollingDownhillSlowly'
import { BlendDial, EasyStart, GapPlot, RunAtSpeed, TwoSchedules } from './RollingDownhillSlowlyWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { narrowest, runChances, scoreOf } from '../../../lib/qpathOptimise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Optimisation and finance, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('rolling-downhill-slowly')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the numbers: 011 is the answer, the gap is 0.324 at 0.77, and the runs match the plan', () => {
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
    expect(narrowest().gap).toBeCloseTo(0.324, 3)
    expect(Math.abs(narrowest().s - 0.77)).toBeLessThan(0.01)
    expect(Math.abs(runChances(0.5)[3] - 0.16)).toBeLessThan(0.02)
    expect(Math.abs(runChances(8)[3] - 0.64)).toBeLessThan(0.02)
    expect(Math.abs(runChances(32)[3] - 0.94)).toBeLessThan(0.02)
    expect(runChances(16, 'linear')[3]).toBeCloseTo(0.787, 2)
    expect(runChances(16, 'adapted')[3]).toBeCloseTo(0.807, 2)
  })

  it('step 1: H on all three brings the easy score to −3', () => {
    const complete = vi.fn()
    const { container } = render(<EasyStart complete={complete} />)
    press(container, 'H on qubit 1')
    press(container, 'H on qubit 2')
    expect(container.textContent).toContain('Easy score: −2')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'H on qubit 3')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Easy score: −3')
  })

  it('step 2: the lowest state slides to 011 and completes at s = 1', () => {
    const complete = vi.fn()
    const { container } = render(<BlendDial complete={complete} />)
    expect(container.textContent).toContain('Chance of 011 in its lowest state: 12 per cent')
    set(sliders(container)[0], 10)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 20)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Chance of 011 in its lowest state: 100 per cent')
  })

  it('step 4: the marker completes only near the narrowest gap', () => {
    const complete = vi.fn()
    const { container } = render(<GapPlot complete={complete} />)
    set(sliders(container)[0], 50)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 77)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('gap 0.32')
  })

  it('step 5: only the slowest run passes 90 per cent', () => {
    const complete = vi.fn()
    const { container } = render(<RunAtSpeed complete={complete} />)
    press(container, 'T = 0.5')
    expect(container.textContent).toContain('chance of 011 16 per cent')
    press(container, 'T = 16')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'T = 32')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('chance of 011 94 per cent')
  })

  it('step 7: both schedules must run, and the slow one wins at T = 16', () => {
    const complete = vi.fn()
    const { container } = render(<TwoSchedules complete={complete} T={16} />)
    press(container, 'Run steady')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Run slow at the narrow point')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-race').getAttribute('aria-label')).toContain('steady 79 per cent, slow at the narrow point 81 per cent')
  })
})
