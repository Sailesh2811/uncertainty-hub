/**
 * @vitest-environment jsdom
 *
 * Chapter 16 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './FindingARhythm'
import { FourierStep, HiddenPeriod, OffsetSlider, RepeatingList, Stripes } from './FindingARhythmWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const levels = (c, i = 0) => c.querySelectorAll('.qpc-levels')[i].getAttribute('aria-label')
const counted = (c) => {
  const label = c.querySelector('.qpc-counts').getAttribute('aria-label')
  return [...label.matchAll(/(\d+) of (\d+)/g)].map((m) => ({ n: Number(m[1]), k: Number(m[2]) }))
}

describe('Q-Path chapter 16', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('finding-a-rhythm')
    expect(chapter).toBeTruthy()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: the list repeats 1, 2, 4, 8 and only the period 4 completes it', () => {
    const complete = vi.fn()
    const { container } = render(<RepeatingList complete={complete} />)
    expect(buttons(container, '4')[0].disabled).toBe(true)
    for (let i = 0; i < 5; i++) press(container, 'Next x')
    expect(container.textContent).toContain('x = 0: 1')
    expect(container.textContent).toContain('x = 3: 8')
    expect(container.textContent).toContain('x = 4: 1')
    expect(container.textContent).toContain('x = 6: ?')
    press(container, '8')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).not.toBeNull()
    press(container, '4')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('1, 2, 4, 8, then back to 1')
  })

  it('step 3: stripes light one bar in every period, all three periods complete it', () => {
    const complete = vi.fn()
    const { container } = render(<Stripes complete={complete} />)
    press(container, 'Period 4')
    expect(levels(container)).toContain('0 0.50, 1 0.00, 2 0.00, 3 0.00, 4 0.50')
    expect(container.textContent).toContain('4 of the 16 bars are lit')
    press(container, 'Period 2')
    expect(levels(container)).toContain('0 0.35, 1 0.00, 2 0.35')
    press(container, 'Period 2')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Period 8')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(levels(container)).toContain('8 0.71')
    press(container, 'Period 4')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: the Fourier step makes peaks at 0, 4, 8 and 12 of a quarter each', () => {
    const complete = vi.fn()
    const { container } = render(<FourierStep complete={complete} />)
    expect(container.textContent).toContain('Lit bars at 0, 4, 8, 12')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Fourier step')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Peaks at 0, 4, 8, 12')
    expect(container.textContent).toContain('Each peak: 25 per cent')
    expect(levels(container)).toContain('0 25%, 1 0%')
    expect(levels(container)).toContain('12 25%')
    expect(container.textContent).toContain('gives back the period, 4')
    cleanup()
    const c2 = render(<FourierStep complete={vi.fn()} period={8} />).container
    press(c2, 'Fourier step')
    expect(c2.textContent).toContain('Peaks at 0, 2, 4, 6, 8, 10, 12, 14')
  })

  it('step 6: answers land only on the peaks, and only the right period completes it', () => {
    const complete = vi.fn()
    const { container } = render(<HiddenPeriod complete={complete} period={4} offset={1} />)
    expect(buttons(container, 'Period 4')[0].disabled).toBe(true)
    press(container, 'Measure 20 copies')
    const rows = counted(container)
    expect(rows.reduce((s, r) => s + r.n, 0)).toBe(20)
    for (const r of rows) if (r.n > 0) expect(r.k % 4).toBe(0)
    press(container, 'Measure 20 copies')
    expect(counted(container).reduce((s, r) => s + r.n, 0)).toBe(40)
    press(container, 'Period 8')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).not.toBeNull()
    press(container, 'Period 4')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('The answers sat 4 apart')
  })

  it('step 7: every start moves the stripes and leaves the peaks, all four complete it', () => {
    const complete = vi.fn()
    const { container } = render(<OffsetSlider complete={complete} />)
    const slider = container.querySelector('input[type="range"]')
    expect(container.textContent).toContain('Peaks at 0, 4, 8, 12')
    for (const v of [1, 2]) {
      fireEvent.change(slider, { target: { value: String(v) } })
      expect(container.textContent).toContain('Peaks at 0, 4, 8, 12')
    }
    expect(container.textContent).toContain('Lit bars at 2, 6, 10, 14')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.change(slider, { target: { value: '3' } })
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Lit bars at 3, 7, 11, 15')
    expect(container.textContent).toContain('Peaks at 0, 4, 8, 12')
    expect(levels(container, 1)).toContain('4 25%')
    fireEvent.change(slider, { target: { value: '0' } })
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
