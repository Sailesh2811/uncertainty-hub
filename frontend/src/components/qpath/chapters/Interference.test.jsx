/**
 * @vitest-environment jsdom
 *
 * Chapter 3 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './Interference'
import { AimCertain, FringeTrace, PathSum, PeekRun, SignFlip } from './InterferenceWidgets'
import { fringe } from '../../../lib/qpathQubit'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const button = (c, name) => [...c.querySelectorAll('button')].find((b) => b.textContent.trim() === name)
const press = (c, name) => fireEvent.click(button(c, name))

describe('Q-Path chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('interference')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the fringe is cos squared of the turn, so 60 degrees gives a quarter', () => {
    expect(fringe(0)).toBeCloseTo(1)
    expect(fringe(45)).toBeCloseTo(0.5)
    expect(fringe(60)).toBeCloseTo(0.25) // the fringe-check answer
    expect(fringe(90)).toBeCloseTo(0) // the puzzle's answer
  })

  it('step 2: the pieces to 1 cancel only at 45', () => {
    const complete = vi.fn()
    const { container } = render(<PathSum complete={complete} cancelAt={1} start={20} />)
    const dial = container.querySelector('[role="slider"]')
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 35
    expect(complete).not.toHaveBeenCalled()
    fireEvent.keyDown(dial, { key: 'ArrowUp' }) // 36
    for (let i = 0; i < 9; i++) fireEvent.keyDown(dial, { key: 'ArrowUp' }) // 45
    expect(dial.getAttribute('aria-valuenow')).toBe('45')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-pieces-group').length).toBe(2)
  })

  it('step 4: H with Z off and with Z on ticks both boxes', () => {
    const complete = vi.fn()
    const { container } = render(<SignFlip complete={complete} />)
    press(container, 'Apply H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(1)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Z off')
    press(container, 'Apply H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(2)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: the curve completes once enough points are traced', () => {
    const complete = vi.fn()
    const { container } = render(<FringeTrace complete={complete} need={4} />)
    const slider = container.querySelector('input[type="range"]')
    for (const v of [5, 10, 5]) fireEvent.change(slider, { target: { value: String(v) } })
    expect(complete).not.toHaveBeenCalled() // 0, 5, 10: three points
    fireEvent.change(slider, { target: { value: '15' } })
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-fringe .traced').length).toBe(4)
  })

  it('step 7: completes only once both programs have run, and A gives 0 every time', () => {
    const complete = vi.fn()
    const { container } = render(<PeekRun complete={complete} />)
    const runs = [...container.querySelectorAll('button')].filter((b) => b.textContent === 'Run 100')
    fireEvent.click(runs[0])
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(runs[1])
    expect(complete).toHaveBeenCalledTimes(1)
    const counts = container.querySelectorAll('.qpc-counts')
    expect(counts[0].getAttribute('aria-label')).toContain('100 zeros and 0 ones')
  })

  it('step 9: only a turn of 90 gives 1 every time', () => {
    const complete = vi.fn()
    const { container } = render(<AimCertain complete={complete} want={1} />)
    const slider = container.querySelector('input[type="range"]')
    fireEvent.change(slider, { target: { value: '85' } })
    press(container, 'Run and measure 50')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.change(slider, { target: { value: '90' } })
    press(container, 'Run and measure 50')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
