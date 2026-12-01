/**
 * @vitest-environment jsdom
 *
 * Chapter 17 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhatItIsBadAt'
import { LoadingCost, NoPeeking, TenLooks } from './WhatItIsBadAtWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const prizes = (c, i) => Number(c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label').match(/(\d+) of prize/)[1])

describe('Q-Path chapter 17', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(STEPS.length).toBe(7)
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('what-it-is-bad-at')
    expect(chapter).toBeTruthy()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: each look gives one pattern, and the tenth completes it', () => {
    const complete = vi.fn()
    const { container } = render(<TenLooks complete={complete} />)
    for (let i = 0; i < 9; i++) press(container, 'Measure a fresh copy')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelectorAll('.qpc-strip-cell').length).toBe(9)
    for (const cell of container.querySelectorAll('.qpc-strip-cell')) expect(cell.textContent).toMatch(/^[01]{3}$/)
    press(container, 'Measure a fresh copy')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Measurements: 10 of 10')
    expect(buttons(container, 'Measure a fresh copy')[0].disabled).toBe(true)
  })

  it('step 3: the clean search hits about 94.5 per cent, the peeked one 12.5, both runs complete it', () => {
    const complete = vi.fn()
    const { container } = render(<NoPeeking complete={complete} />)
    expect(container.textContent).toContain('Chance of 101: 94.5 per cent')
    expect(container.textContent).toContain('Chance of 101: 12.5 per cent')
    press(container, 'Run 100 without peeking')
    expect(complete).not.toHaveBeenCalled()
    expect(prizes(container, 0)).toBeGreaterThan(80)
    press(container, 'Run 100 with a peek')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(prizes(container, 1)).toBeLessThan(35)
    expect(container.textContent).toContain('the same as opening one box blind')
    press(container, 'Run 100 with a peek')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: loading outruns searching at every size, both ends complete it', () => {
    const complete = vi.fn()
    const { container } = render(<LoadingCost complete={complete} />)
    const slider = container.querySelector('input[type="range"]')
    expect(container.textContent).toContain('Steps to load: at least 1,024')
    expect(container.textContent).toContain('Search rounds: 25')
    fireEvent.change(slider, { target: { value: '3' } })
    expect(container.textContent).toContain('Steps to load: at least 8')
    expect(container.textContent).toContain('Search rounds: 2')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.change(slider, { target: { value: '30' } })
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Steps to load: at least 1,073,741,824')
    expect(container.textContent).toContain('Search rounds: 25,735')
    fireEvent.change(slider, { target: { value: '3' } })
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
