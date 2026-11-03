/**
 * @vitest-environment jsdom
 *
 * Chapter 15 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './SearchingByAmplification'
import { MarkBySign, MeasureShots, OpenBoxes, ReflectStep, RepeatRounds } from './SearchingByAmplificationWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const bars = (c) => c.querySelector('.qpc-bars').getAttribute('aria-label')
const counts = (c) => c.querySelector('.qpc-counts').getAttribute('aria-label')

describe('Q-Path chapter 15', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('searching-by-amplification')
    expect(chapter).toBeTruthy()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: opening boxes counts, and only the prize completes it', () => {
    const complete = vi.fn()
    const { container } = render(<OpenBoxes complete={complete} prize={5} />)
    press(container, 'Box 000, closed')
    press(container, 'Box 011, closed')
    expect(container.textContent).toContain('Boxes opened: 2')
    expect(container.querySelectorAll('.qpc-box.is-open').length).toBe(2)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Box 101, closed')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-box.is-prize')).not.toBeNull()
    expect(container.textContent).toContain('Found after 3 opens')
    expect(buttons(container, 'Box 111, closed')[0].disabled).toBe(true)
  })

  it('step 3: the box flips one sign and moves no chance, completing on the ask', () => {
    const complete = vi.fn()
    const { container } = render(<MarkBySign complete={complete} />)
    expect(buttons(container, 'Ask the box')[0].disabled).toBe(true)
    press(container, '110')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask the box')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(bars(container)).toContain('110 -0.35')
    expect(bars(container)).toContain('000 0.35')
    expect(container.querySelectorAll('.qpc-bars-bar.is-marked').length).toBe(1)
    expect(container.textContent).toContain('Every chance is still 12.5 per cent')
  })

  it('step 4: the reflection lifts the marked bar to 78 per cent', () => {
    const complete = vi.fn()
    const { container } = render(<ReflectStep complete={complete} marked="101" />)
    expect(container.textContent).toContain('Average of the bars: 0.27')
    expect(container.textContent).toContain('Chance of 101: 12.5 per cent')
    expect(container.querySelector('.qpc-bars-mean')).not.toBeNull()
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Reflect about the average')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Chance of 101: 78.1 per cent')
    expect(bars(container)).toContain('101 0.88')
    press(container, 'Reflect about the average')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: rounds climb to the peak and fall past it, completing on the third', () => {
    const complete = vi.fn()
    const { container } = render(<RepeatRounds complete={complete} marked="101" />)
    expect(buttons(container, 'Reflect')[0].disabled).toBe(true)
    press(container, 'Ask the box')
    press(container, 'Reflect')
    expect(container.textContent).toContain('Chance of 101: 78.1 per cent')
    press(container, 'Ask the box')
    press(container, 'Reflect')
    expect(container.textContent).toContain('Chance of 101: 94.5 per cent')
    expect(container.textContent).toContain('The peak: 94.5 per cent after 2 rounds')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask the box')
    press(container, 'Reflect')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Chance of 101: 33 per cent')
    expect(container.textContent).toContain('Past the peak')
    expect(container.querySelector('.qpc-plot').getAttribute('aria-label')).toContain('33% at 3')
    expect(container.querySelectorAll('.traced').length).toBe(4)
    press(container, 'Ask the box')
    press(container, 'Reflect')
    expect(complete).toHaveBeenCalledTimes(1)
    press(container, 'Start again')
    expect(container.textContent).toContain('Rounds: 0')
  })

  it('step 8: a hundred copies at the peak mostly land on the prize', () => {
    const complete = vi.fn()
    const { container } = render(<MeasureShots complete={complete} marked="101" rounds={2} shots={100} />)
    expect(container.textContent).toContain('about 95 of 100')
    press(container, 'Measure 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    const hits = Number(counts(container).match(/(\d+) of 101/)[1])
    expect(hits).toBeGreaterThan(80)
    press(container, 'Measure 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
