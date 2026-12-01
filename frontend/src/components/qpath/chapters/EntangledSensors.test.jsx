/**
 * @vitest-environment jsdom
 *
 * The sensing track, chapter 4, played through its figures the way a reader
 * would, holding `complete` to each step's own rule and the copy to the
 * plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './EntangledSensors'
import { FadeRace, GhzLadder, LinkedPair, PairFringe, TwoClocks } from './EntangledSensorsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path sensing, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('entangled-sensors')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: both clocks must run, and together they wobble by the root of two less', () => {
    const complete = vi.fn()
    const { container } = render(<TwoClocks complete={complete} />)
    press(container, 'Ask 100 copies', 1)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask 100 copies', 0)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container, 0)).toContain('out of 100')
    expect(container.textContent).toContain('by about 0.05; the two together by about 0.035')
  })

  it("step 3: the pair's dial at a half turn completes it", () => {
    const complete = vi.fn()
    const { container } = render(<LinkedPair complete={complete} />)
    const [field] = sliders(container)
    expect(container.textContent).toContain("the pair's dial turns 100.9")
    set(field, 4.5) // the pair at 90.8: a quarter turn
    set(field, 12)
    expect(complete).not.toHaveBeenCalled()
    set(field, 9)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain("the pair's dial turns 181.6")
  })

  it('step 4: ten traced points complete it, with the pair fringe half as long', () => {
    const complete = vi.fn()
    const { container } = render(<PairFringe complete={complete} />)
    const [field] = sliders(container)
    expect(container.textContent).toContain("the pair's every 17.84 µT")
    for (const b of [4, 8, 12, 16, 20, 24, 28, 32]) set(field, b)
    expect(complete).not.toHaveBeenCalled()
    set(field, 36)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: all four sizes complete it, with the period divided by N', () => {
    const complete = vi.fn()
    const { container } = render(<GhzLadder complete={complete} />)
    press(container, '2 linked')
    press(container, '3 linked')
    expect(complete).not.toHaveBeenCalled()
    press(container, '4 linked')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('the fringe repeats every 8.92 µT')
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('1 linked 35.7 µT')
  })

  it('step 7: the linked sensor wins at short waits and loses from 0.5 µs', () => {
    const complete = vi.fn()
    const { container } = render(<FadeRace complete={complete} />)
    const [wait] = sliders(container)
    const said = () => container.querySelector('.qpc-race').getAttribute('aria-label')
    expect(said()).toContain('4 separate 0.500, 4 linked 0.250')
    set(wait, 0.45)
    expect(complete).not.toHaveBeenCalled()
    set(wait, 0.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(said()).toContain('4 separate 0.642, 4 linked 0.680')
    expect(container.textContent).toContain('Past about 0.46 µs')
  })
})
