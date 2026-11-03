/**
 * @vitest-environment jsdom
 *
 * Q-Path machine-learning track, chapter 1, played through its figures the
 * way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './DataAsArrows'
import { NumberToArrow, SameShadow, ScalePicker, ThreeFeatures, TwoNumbers } from './DataAsArrowsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path machine learning, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('data-as-arrows')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: six different numbers, 0 and 10 among them', () => {
    const complete = vi.fn()
    const { container } = render(<NumberToArrow complete={complete} />)
    const [x] = sliders(container)
    for (const v of [1, 2, 4, 5]) set(x, v)
    expect(complete).not.toHaveBeenCalled() // six numbers but no 0 or 10
    set(x, 0)
    expect(complete).not.toHaveBeenCalled()
    set(x, 10)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('90 degrees')
  })

  it('step 2: 11 reaches 60 per cent only when both numbers are large', () => {
    const complete = vi.fn()
    const { container } = render(<TwoNumbers complete={complete} />)
    const [x, y] = sliders(container)
    set(x, 10)
    expect(complete).not.toHaveBeenCalled() // 3 still holds the second arrow low
    set(y, 9)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Found: 11')
  })

  it('step 4: at 18 degrees per unit, 7 shares the shadow of 3', () => {
    const complete = vi.fn()
    const { container } = render(<SameShadow complete={complete} />)
    const [b] = sliders(container)
    for (const v of [3, 5, 6, 8]) set(b, v)
    expect(complete).not.toHaveBeenCalled()
    set(b, 7)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: only 8 to 10 degrees per unit keep the classes apart', () => {
    const complete = vi.fn()
    const { container } = render(<ScalePicker complete={complete} />)
    const [s] = sliders(container)
    for (const v of [5, 7, 11, 15]) set(s, v)
    expect(complete).not.toHaveBeenCalled()
    set(s, 9)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 7: 101 must be the most likely pattern at 30 per cent or more', () => {
    const complete = vi.fn()
    const { container } = render(<ThreeFeatures complete={complete} />)
    const [a, b, c] = sliders(container)
    set(a, 8)
    set(b, 1)
    expect(complete).not.toHaveBeenCalled() // the third number is still 4
    set(c, 8)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Found: 101')
  })
})
