/**
 * @vitest-environment jsdom
 *
 * Chapter 5 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './Entanglement'
import { ImpossibleBuild, OneThenOther } from './EntanglementWidgets'
import { GateLab, PairCounts } from './TwoQubitsWidgets'
import { BELL } from '../../../lib/qpathTwoQubits'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name) => fireEvent.click(buttons(c, name)[0])
const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol

describe('Q-Path chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('entanglement')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('steps 1 and 8: a hundred pairs only ever read 00 or 11, before and after H on both', () => {
    for (const gates of [[], [{ kind: 'H', on: 0 }, { kind: 'H', on: 1 }]]) {
      const complete = vi.fn()
      const { container, unmount } = render(<PairCounts complete={complete} state={BELL} gates={gates} label="pairs" />)
      press(container, 'Measure 100 pairs')
      expect(complete).toHaveBeenCalledTimes(1)
      const label = container.querySelector('.qpc-counts').getAttribute('aria-label')
      expect(label).toMatch(/0 of 01, 0 of 10/)
      expect(label).toContain('out of 100')
      unmount()
    }
  })

  it('step 3: two checks, then asking why, completes; no pair of arrows is accepted', () => {
    const complete = vi.fn()
    const { container } = render(<ImpossibleBuild complete={complete} />)
    expect(buttons(container, 'Show me why it cannot be done').length).toBe(0)
    press(container, 'Check')
    press(container, 'Check')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Show me why it cannot be done')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('It cannot be done.')
  })

  it('step 5: the agreeing pair then X on one qubit makes the disagreeing pair', () => {
    const complete = vi.fn()
    const goal = (p) => near(p[1], 0.5) && near(p[2], 0.5) && p[0] <= 0.01 && p[3] <= 0.01
    const { container } = render(<GateLab complete={complete} goal={goal} goalText="disagree" />)
    press(container, 'H on the first qubit')
    press(container, 'CNOT')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'X on the second qubit')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: the second qubit always matches the first, and three pairs complete', () => {
    const complete = vi.fn()
    const random = vi.spyOn(Math, 'random')
    try {
      const { container } = render(<OneThenOther complete={complete} need={3} />)
      for (const r of [0.2, 0.8, 0.9]) {
        random.mockReturnValue(r)
        press(container, 'Measure first')
        expect(buttons(container, 'Measure second')[0].disabled).toBe(false)
        random.mockReturnValue(0.5) // whatever the coin, the second is decided
        press(container, 'Measure second')
        press(container, 'New pair')
      }
      expect(complete).toHaveBeenCalledTimes(1)
      expect(container.textContent).toContain('00 11 11')
    } finally {
      random.mockRestore()
    }
  })
})
