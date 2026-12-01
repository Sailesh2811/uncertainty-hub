/**
 * @vitest-environment jsdom
 *
 * The sensing track, chapter 3, played through its figures the way a reader
 * would, holding `complete` to each step's own rule and the copy to the
 * plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './NoiseSetsTheLimit'
import { BestWait, ErrorBarPlot, EightRuns, FadingFringe, ShotsLadder } from './NoiseSetsTheLimitWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const seeded = (s = 7) => () => {
  s = (s * 16807) % 2147483647
  return (s - 1) / 2147483646
}

describe('Q-Path sensing, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('noise-sets-the-limit')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: eight runs complete it, each a dot near fifty', () => {
    const complete = vi.fn()
    const { container } = render(<EightRuns complete={complete} />)
    expect(container.textContent).toContain('exactly 50 per cent')
    for (let i = 0; i < 7; i++) press(container, 'Ask 100 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    const dots = container.querySelectorAll('.qpc-dots.is-measured .qpc-dot')
    expect(dots).toHaveLength(8)
    const said = container.querySelector('.qpc-dots').getAttribute('aria-label').split(': ')[1].split(', ').map(Number)
    for (const n of said) {
      expect(n).toBeGreaterThan(25)
      expect(n).toBeLessThan(75)
    }
  })

  it('step 3: all four sizes complete it, and the spread halves with four times the shots', () => {
    const complete = vi.fn()
    const { container } = render(<ShotsLadder complete={complete} random={seeded(11)} />)
    for (const n of [25, 100, 400]) press(container, `20 runs of ${n}`)
    expect(complete).not.toHaveBeenCalled()
    press(container, '20 runs of 1600')
    expect(complete).toHaveBeenCalledTimes(1)
    const rows = [...container.querySelectorAll('.qpc-table tbody tr')].map((r) => [...r.querySelectorAll('td')].map((td) => Number(td.textContent)))
    expect(rows.map((r) => r[2])).toEqual([0.1, 0.05, 0.025, 0.013])
    for (const [, measured, predicted] of rows) {
      expect(measured).toBeGreaterThan(predicted * 0.4)
      expect(measured).toBeLessThan(predicted * 1.8)
    }
  })

  it('step 4: visiting 100 and 1000 shots completes it, with the pinned error bars', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorBarPlot complete={complete} />)
    const [shots] = sliders(container)
    expect(container.textContent).toContain('±0.057 µT')
    set(shots, 0)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('±0.57 µT')
    set(shots, 3)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('±0.180 µT')
  })

  it('step 6: the fringe fades and the wait of 4 µs completes it', () => {
    const complete = vi.fn()
    const { container } = render(<FadingFringe complete={complete} />)
    const [wait] = sliders(container)
    set(wait, 2)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('the fringe is 0.37 of its full height')
    set(wait, 4)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('the fringe is 0.02 of its full height')
  })

  it('step 7: only a wait within 0.15 of 1.41 µs completes it', () => {
    const complete = vi.fn()
    const { container } = render(<BestWait complete={complete} />)
    const [wait] = sliders(container)
    set(wait, 1)
    expect(container.textContent).toContain('field error is 0.231 µT') // the plan's 0.23
    set(wait, 2)
    expect(complete).not.toHaveBeenCalled()
    set(wait, 1.4)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('field error is 0.209 µT')
  })
})
