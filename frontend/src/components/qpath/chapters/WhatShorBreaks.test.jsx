/**
 * @vitest-environment jsdom
 *
 * The cryptography track, chapter 4 of Q-Path, played through its figures
 * the way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhatShorBreaks'
import { BaseTable, Divisors, MachineLadder, OrbitStrip, PeakReader } from './WhatShorBreaksWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import {
  coprimes,
  countingProbabilities,
  factorsFromOrder,
  multiplicativeOrder,
  orbit,
  periodFindingState,
} from '../../../lib/quantum/shor'
import { seededRng } from '../../../lib/quantum/tomography'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])

describe('Q-Path cryptography, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('what-shor-breaks')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the pinned numbers', () => {
    expect(orbit(7, 15, 8)).toEqual([1, 7, 4, 13, 1, 7, 4, 13])
    expect(multiplicativeOrder(7, 15)).toBe(4)
    const p = countingProbabilities(periodFindingState(15, 7, 4))
    p.forEach((v, k) => expect(v).toBeCloseTo(k % 4 === 0 ? 0.25 : 0, 9))
    expect(factorsFromOrder(15, 7, 4)).toMatchObject({ factors: [3, 5], reason: 'ok' })
    expect(factorsFromOrder(15, 14, 2).reason).toBe('minus-one')
    expect(coprimes(15).length).toBe(7)
  })

  it('step 1: finding 3 and 5 completes it', () => {
    const complete = vi.fn()
    const { container } = render(<Divisors complete={complete} />)
    press(container, '2')
    press(container, '3')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('15 ÷ 3 = 5, remainder 0')
    press(container, '5')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('15 = 3 × 5')
  })

  it('step 2: the period of 7 is 4, and a wrong guess does not complete', () => {
    const complete = vi.fn()
    const { container } = render(<OrbitStrip complete={complete} />)
    press(container, '7')
    expect(container.querySelector('.qpc-strip').getAttribute('aria-label')).toContain('1, 7, 4, 13, 1, 7, 4, 13')
    press(container, 'Period 3')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeTruthy()
    press(container, 'Period 4')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: readings land on multiples of 4 and the spacing 4 completes it', () => {
    const complete = vi.fn()
    const { container } = render(<PeakReader complete={complete} random={seededRng(16)} />)
    press(container, 'Measure 10 times')
    const label = container.querySelector('.qpc-counts').getAttribute('aria-label')
    const seen = [...label.matchAll(/\d+ of (\d+)/g)].map((m) => Number(m[1]))
    expect(seen.length).toBeGreaterThan(0)
    for (const k of seen) expect(k % 4).toBe(0)
    press(container, 'Spacing 8')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Spacing 4')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 5: 7, 14 and two more complete it, and 14 fails', () => {
    const complete = vi.fn()
    const { container } = render(<BaseTable complete={complete} />)
    press(container, 'Try 7')
    press(container, 'Try 14')
    press(container, 'Try 2')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Try 11')
    expect(complete).toHaveBeenCalledTimes(1)
    const rows = [...container.querySelectorAll('tbody tr')]
    expect(rows[0].textContent).toContain('3 × 5')
    expect(rows[1].className).toBe('is-error')
  })

  it('step 7: revealing all four bars completes it', () => {
    const complete = vi.fn()
    const { container } = render(<MachineLadder complete={complete} />)
    const reveals = [...container.querySelectorAll('button')].filter((b) => b.textContent === 'Reveal')
    expect(reveals.length).toBe(4)
    reveals.slice(0, 3).forEach((b) => fireEvent.click(b))
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === 'Reveal'))
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('20,000,000')
  })
})
