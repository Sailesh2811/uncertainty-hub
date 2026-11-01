/**
 * @vitest-environment jsdom
 *
 * Chapter 2 of Q-Path, played through its figures. Each task is done the way
 * a reader would do it (buttons, the dial's keyboard slider, the range input)
 * and must call `complete` exactly when the step says it does; a task that
 * could be passed without the idea it teaches is a wrong task. The copy is
 * also held to the plain-voice rule (no em or en dash) like every chapter.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './GatesTurnTheArrow'
import {
  BuildProgram,
  FlipZero,
  HFromPoles,
  PredictProgram,
  TurnDial,
  TwoPrograms,
  UndoLab,
  XMirror,
  ZInvisible,
} from './GatesTurnTheArrowWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const button = (c, name) => [...c.querySelectorAll('button')].find((b) => b.textContent.trim() === name)
const press = (c, name) => fireEvent.click(button(c, name))

describe('Q-Path chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('gates-turn-the-arrow')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: X twice completes', () => {
    const complete = vi.fn()
    const { container } = render(<FlipZero complete={complete} />)
    press(container, 'X')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'X')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: X completes only on the arrow it leaves alone, at 45', () => {
    const complete = vi.fn()
    const { container } = render(<XMirror complete={complete} />)
    press(container, 'X')
    expect(complete).not.toHaveBeenCalled()
    const dial = container.querySelector('[role="slider"]')
    fireEvent.keyDown(dial, { key: 'Home' }) // 0
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 15
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 30
    fireEvent.keyDown(dial, { key: 'ArrowUp', shiftKey: true }) // 45
    expect(dial.getAttribute('aria-valuenow')).toBe('45')
    press(container, 'X')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: completes only after measuring before, applying Z and measuring after', () => {
    const complete = vi.fn()
    const { container } = render(<ZInvisible complete={complete} />)
    expect(button(container, 'Z').disabled).toBe(true)
    press(container, 'Measure 100 before')
    press(container, 'Z')
    expect(button(container, 'Measure 100 before').disabled).toBe(true)
    press(container, 'Measure 100 after')
    expect(complete).toHaveBeenCalledTimes(1)
    const counts = container.querySelectorAll('.qpc-counts')
    expect(counts.length).toBe(2)
  })

  it('step 6: H from |0⟩ and from |1⟩ ticks both boxes', () => {
    const complete = vi.fn()
    const { container } = render(<HFromPoles complete={complete} />)
    press(container, 'H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(1)
    press(container, 'Start at |1⟩')
    press(container, 'H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(2)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 7: a turn of 60 from |0⟩ lands on the mark; two turns of 30 do too', () => {
    const complete = vi.fn()
    const { container } = render(<TurnDial complete={complete} target={60} />)
    press(container, 'Turn') // 30
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Turn') // 60
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 8: H then Z lands |0⟩ on minus 45, and so does X then H', () => {
    for (const route of [['H', 'Z'], ['X', 'H']]) {
      const complete = vi.fn()
      const { container, unmount } = render(<BuildProgram complete={complete} start={0} target={-45} />)
      press(container, route[0])
      expect(complete).not.toHaveBeenCalled()
      press(container, route[1])
      expect(complete).toHaveBeenCalledTimes(1)
      expect(container.querySelectorAll('.qpc-chip').length).toBe(2)
      unmount()
    }
  })

  it('step 9: the question appears only after both programs have run', () => {
    vi.useFakeTimers()
    try {
      const complete = vi.fn()
      const { container } = render(<TwoPrograms complete={complete} />)
      expect(container.querySelector('.qpc-choice')).toBeNull()
      for (const b of [...container.querySelectorAll('button')].filter((x) => x.textContent === 'Run')) fireEvent.click(b)
      act(() => { vi.advanceTimersByTime(3000) })
      expect(container.querySelector('.qpc-choice')).not.toBeNull()
      fireEvent.click(container.querySelectorAll('.qpc-option')[1])
      expect(complete).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('step 10: each gate twice in a row ticks its box, and X then Z does not', () => {
    const complete = vi.fn()
    const { container } = render(<UndoLab complete={complete} start={20} />)
    press(container, 'X')
    press(container, 'Z')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(0)
    press(container, 'Z')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(1)
    press(container, 'X')
    press(container, 'X')
    press(container, 'H')
    press(container, 'H')
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(3)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 12: from |1⟩ both two-gate routes reach 45', () => {
    for (const route of [['H', 'Z'], ['X', 'H']]) {
      const complete = vi.fn()
      const { container, unmount } = render(<BuildProgram complete={complete} start={90} target={45} />)
      press(container, route[0])
      press(container, route[1])
      expect(complete).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  it('step 13: the run and the measurement wait for the prediction, and H Z H gives 1 every time', () => {
    vi.useFakeTimers()
    try {
      const complete = vi.fn()
      const { container } = render(<PredictProgram complete={complete} />)
      expect(button(container, 'Run')).toBeUndefined()
      fireEvent.click(container.querySelectorAll('.qpc-option')[2])
      press(container, 'Run')
      act(() => { vi.advanceTimersByTime(3000) })
      press(container, 'Measure 100 copies')
      expect(complete).toHaveBeenCalledTimes(1)
      expect(container.querySelector('.qpc-counts').getAttribute('aria-label')).toContain('0 zeros and 100 ones')
    } finally {
      vi.useRealTimers()
    }
  })
})
