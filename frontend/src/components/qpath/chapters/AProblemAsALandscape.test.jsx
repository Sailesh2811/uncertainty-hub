/**
 * @vitest-environment jsdom
 *
 * Optimisation and finance, chapter 1, played through its figures the way
 * a reader would, holding `complete` to each step's own rule, the scores
 * to lib/quantum/adiabatic.js through the pattern-order bridge, and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AProblemAsALandscape'
import { Doubling, PatternWalk, PilesGame, TerrainWalk } from './AProblemAsALandscapeWidgets'
import { bestChange, pileScores, scoreOf, timeToList, toQpathOrder } from '../../../lib/qpathOptimise'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { partitionCosts } from '../../../lib/quantum/adiabatic'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Optimisation and finance, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-problem-as-a-landscape')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the bridge: 011 scores 0 and 101 scores 4, and the Q-Path order is the pattern order', () => {
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
    expect(scoreOf('000')).toBe(196)
    expect(pileScores().map((it) => `${it.key}:${it.value}`).join(' ')).toBe('000:196 001:36 010:64 011:0 100:100 101:4 110:16 111:16')
    const laid = toQpathOrder(partitionCosts([5, 2, 3, 4]), 3)
    expect(laid[parseInt('011', 2)]).toBe(0)
    expect(laid[parseInt('101', 2)]).toBe(4)
    expect(bestChange('100')).toBe('101')
    expect(bestChange('101')).toBe(null)
    expect(bestChange('000')).toBe('001')
    expect(bestChange('001')).toBe('011')
  })

  it('step 1: moving the 3 and the 4 to pile B gives seven and seven and completes, the 2 stays', () => {
    const complete = vi.fn()
    const { container } = render(<PilesGame complete={complete} />)
    press(container, '3 in pile A. Press to move it to the other pile.')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Score (A minus B) squared: 64')
    press(container, '4 in pile A. Press to move it to the other pile.')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-piles').getAttribute('aria-label')).toBe('Pile A holds 7, pile B holds 7, score 0')
    expect(buttons(container, '2 in pile A. Press to move it to the other pile.')).toHaveLength(1)
  })

  it('step 3: the downhill walk from 1 sticks at 3', () => {
    const complete = vi.fn()
    const { container } = render(<TerrainWalk complete={complete} start={1} />)
    expect(buttons(container, 'Step left')[0].disabled).toBe(true)
    press(container, 'Step right')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Step right')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Position 3, height 4')
    expect(container.textContent).toContain('Stuck')
    expect(buttons(container, 'Step right')[0].disabled).toBe(true)
  })

  it('step 5: the best single change from 100 is 101, and then every change is uphill', () => {
    const complete = vi.fn()
    const { container } = render(<PatternWalk complete={complete} start="100" />)
    expect(buttons(container, 'Move the 2: pattern 000, score 196')[0].disabled).toBe(true)
    press(container, 'Best single change')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('At 101, score 4')
    expect(buttons(container, 'Best single change')[0].disabled).toBe(true)
    cleanup()
    const again = vi.fn()
    const c2 = render(<PatternWalk complete={again} start="000" />).container
    press(c2, 'Best single change')
    expect(again).not.toHaveBeenCalled()
    press(c2, 'Best single change')
    expect(again).toHaveBeenCalledTimes(1)
    expect(c2.textContent).toContain('At 011, score 0')
  })

  it('step 7: the slider completes at 40 decisions and the times are computed', () => {
    const complete = vi.fn()
    const { container } = render(<Doubling complete={complete} start={3} target={40} />)
    set(sliders(container)[0], 20)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('1,048,576')
    set(sliders(container)[0], 40)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(timeToList(40)).toBe('18 minutes')
    expect(timeToList(60)).toBe('37 years')
  })
})
