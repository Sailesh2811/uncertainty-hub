/**
 * @vitest-environment jsdom
 *
 * The sensing track, chapter 1, played through its figures the way a reader
 * would, holding `complete` to each step's own rule and the copy to the
 * plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AClockMadeOfAQubit'
import { BlindQuestion, FrontReads, HiddenField, QuarterTurn, TickClock } from './AClockMadeOfAQubitWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path sensing, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-clock-made-of-a-qubit')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: the dial turns about 50 degrees per half microsecond and completes at 3 µs', () => {
    const complete = vi.fn()
    const { container } = render(<TickClock complete={complete} />)
    press(container, 'Wait 0.5 µs')
    expect(container.textContent).toContain('turned 50.4 degrees')
    for (let i = 0; i < 4; i++) press(container, 'Wait 0.5 µs')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Wait 0.5 µs')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(buttons(container, 'Wait 0.5 µs')[0].disabled).toBe(true)
  })

  it('step 2: a quarter turn completes it, by field times wait', () => {
    const complete = vi.fn()
    const { container } = render(<QuarterTurn complete={complete} />)
    const [field, wait] = sliders(container)
    set(wait, 1)
    expect(complete).not.toHaveBeenCalled() // 10 µT for 1 µs is 100.9 degrees
    set(field, 9)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('90.8 degrees')
  })

  it('step 4: up or down stays a fair coin at every wait', () => {
    const complete = vi.fn()
    const { container } = render(<BlindQuestion complete={complete} />)
    press(container, '0.5 µs')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of 0: 50 per cent')
    press(container, '1.5 µs')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of 0: 50 per cent')
  })

  it('step 5: front counts follow the turn and three waits complete it', () => {
    const complete = vi.fn()
    const { container } = render(<FrontReads complete={complete} shots={200} />)
    press(container, 'Ask 200 copies')
    const front = Number(counts(container).match(/(\d+) of \+/)[1])
    expect(front).toBeGreaterThan(140) // 82 per cent at 0.5 µs
    press(container, '1.5 µs')
    press(container, 'Ask 200 copies')
    expect(Number(counts(container).match(/(\d+) of \+/)[1])).toBeLessThan(30) // 6 per cent
    expect(complete).not.toHaveBeenCalled()
    press(container, '1 µs')
    press(container, 'Ask 200 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-table tbody tr')).toHaveLength(3)
  })

  it('step 7: the hidden field is found only after asking, and only near 6 µT', () => {
    const complete = vi.fn()
    const { container } = render(<HiddenField complete={complete} />)
    const [guess] = sliders(container)
    set(guess, 6)
    expect(complete).not.toHaveBeenCalled() // nothing measured yet
    set(guess, 10)
    press(container, 'Ask 200 copies')
    expect(complete).not.toHaveBeenCalled()
    const front = Number(counts(container).match(/(\d+) of \+/)[1])
    expect(front).toBeGreaterThan(125) // 75 per cent of 200
    expect(front).toBeLessThan(175)
    set(guess, 6.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Found.')
  })
})
