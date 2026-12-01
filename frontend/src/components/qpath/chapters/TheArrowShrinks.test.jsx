/**
 * @vitest-environment jsdom
 *
 * Chapter 18 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheArrowShrinks'
import { FadeOdds, Race, TwoClocks, WaitTicks } from './TheArrowShrinksWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { MODALITY_BY_KEY } from '../../chapters/figures/modalities'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path chapter 18', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-arrow-shrinks')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    for (const s of STEPS) {
      const c = render(<MemoryRouter>{s.render({ done: false, complete: () => {} })}</MemoryRouter>).container
      expect(c.textContent).not.toMatch(/[–—]/)
      cleanup()
    }
  })

  it('step 1: five ticks of waiting shrink the point inside the globe and complete the step', () => {
    const complete = vi.fn()
    const { container } = render(<WaitTicks complete={complete} need={5} />)
    for (let i = 0; i < 4; i++) press(container, 'Wait one tick')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Wait one tick')
    expect(complete).toHaveBeenCalledTimes(1)
    const globe = container.querySelector('[role="img"]')
    expect(globe.getAttribute('aria-label')).toMatch(/\d+ per cent of the way out/)
    expect(container.textContent).toContain('Waited: 5 ticks')
  })

  it('step 3: the chance of front reads 75 only at the halving time, 7 ticks of a 10-tick clock', () => {
    const complete = vi.fn()
    const { container } = render(<FadeOdds complete={complete} T2={10} want={75} />)
    const [time] = sliders(container)
    set(time, 10)
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of front: 68 per cent')
    set(time, 7)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of front: 75 per cent')
    set(time, 6)
    set(time, 7)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: completes only once the sideways clock is shorter than the height clock', () => {
    const complete = vi.fn()
    const { container } = render(<TwoClocks complete={complete} />)
    const [sideways, height] = sliders(container)
    set(sideways, 15)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('The height goes first.')
    set(height, 20)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('The sideways part goes first.')
  })

  it('step 6: the 3-gate program scores above 0.9 and the 7-gate program below it', () => {
    const complete = vi.fn()
    const { container } = render(<Race complete={complete} T1={40} T2={20} bar={0.9} />)
    press(container, 'Next gate')
    press(container, 'Next gate')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Next gate')
    expect(complete).toHaveBeenCalledTimes(1)
    const short = (1 + Math.exp(-3 / 20)) / 2
    expect(container.textContent).toContain(short.toFixed(2))
    for (let i = 0; i < 4; i++) press(container, 'Next gate')
    const long = (1 + Math.exp(-7 / 20)) / 2
    expect(long).toBeLessThan(0.9)
    expect(container.textContent).toContain(`${long.toFixed(2)} for 7 gates`)
    expect(buttons(container, 'Next gate')[0].disabled).toBe(true)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 8: the gate budget is the platform table, not a typed number', () => {
    const chip = MODALITY_BY_KEY.transmon
    const step = STEPS.find((s) => s.id === 'real-numbers')
    const c = render(step.render({ done: false, complete: () => {} })).container
    expect(c.textContent).toContain(`About ${Math.round(chip.t2 / chip.gate1).toLocaleString('en-US')}`)
    expect(STEPS.map((s) => s.id)).toEqual(['wait', 'long-wait', 'fade', 'which-first', 'two-clocks', 'race', 'double', 'real-numbers', 'recap'])
  })
})
