/**
 * @vitest-environment jsdom
 *
 * Chapter 6 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheHiddenAngle'
import { DialGates, DialPuzzle, DialTurn, HLens, SameShadows } from './TheHiddenAngleWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])

describe('Q-Path chapter 6', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-hidden-angle')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: completes once both arrows have been measured, and both give a coin', () => {
    const complete = vi.fn()
    const { container } = render(<SameShadows complete={complete} shots={40} />)
    press(container, 'Measure 40', 0)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Measure 40', 1)
    expect(complete).toHaveBeenCalledTimes(1)
    for (const c of container.querySelectorAll('.qpc-counts')) expect(c.getAttribute('aria-label')).toContain('out of 40')
  })

  it('step 2: the dial completes at six marks and the odds never move', () => {
    const complete = vi.fn()
    const { container } = render(<DialTurn complete={complete} need={6} />)
    const dial = container.querySelector('[role="slider"]')
    const odds = () => container.querySelector('.qpc-odds').getAttribute('aria-label')
    const before = odds()
    for (let i = 0; i < 4; i++) fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 45, 90, 135, 180
    expect(complete).not.toHaveBeenCalled()
    expect(odds()).toBe(before)
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 225: the sixth mark
    expect(complete).toHaveBeenCalledTimes(1)
    expect(dial.getAttribute('aria-valuenow')).toBe('225')
    expect(odds()).toContain('50 per cent')
  })

  it('step 4: two S gates or four T gates land the dial on 180', () => {
    const complete = vi.fn()
    const { container } = render(<DialGates complete={complete} goal={180} />)
    press(container, 'S, a quarter turn of the dial')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'S, a quarter turn of the dial')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('exactly what Z does')
    cleanup()
    const again = vi.fn()
    const second = render(<DialGates complete={again} goal={180} />).container
    for (let i = 0; i < 4; i++) press(second, 'T, an eighth of a turn of the dial')
    expect(again).toHaveBeenCalledTimes(1)
    expect(second.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('50 per cent')
  })

  it('step 5: completes once the dial has visited 90 and 270, where H gives a coin', () => {
    const complete = vi.fn()
    const { container } = render(<HLens complete={complete} wanted={[90, 270]} />)
    const dial = container.querySelector('[role="slider"]')
    const oddsAfterH = () => container.querySelector('.qpc-odds').getAttribute('aria-label')
    expect(oddsAfterH()).toContain('chance of 0: 100 per cent')
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 45
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 90
    expect(oddsAfterH()).toContain('chance of 0: 50 per cent')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.keyDown(dial, { key: 'End' }) // 180
    expect(oddsAfterH()).toContain('chance of 0: 0 per cent')
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true })
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 270
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-fringe .traced').length).toBeGreaterThanOrEqual(4)
  })

  it('step 8: S, S, H gives 1 every time, and H alone does not', () => {
    const complete = vi.fn()
    const { container } = render(<DialPuzzle complete={complete} want={1} shots={30} />)
    press(container, 'H')
    press(container, 'Run and measure 30')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-counts').getAttribute('aria-label')).toContain('30 zeros and 0 ones')
    press(container, 'Clear')
    press(container, 'S, a quarter turn of the dial')
    press(container, 'S, a quarter turn of the dial')
    press(container, 'H')
    press(container, 'Run and measure 30')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-counts').getAttribute('aria-label')).toContain('0 zeros and 30 ones')
    expect(container.querySelectorAll('.qpc-chip').length).toBe(3)
  })
})
