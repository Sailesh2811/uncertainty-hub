/**
 * @vitest-environment jsdom
 *
 * Error-correction chapter 4 of Q-Path, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash), and pinning the loss rates the
 * races print (3000 rounds, a fresh mulberry32(7) per call).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheThreshold'
import { ErrorRain, GridRace, LambdaLadder } from './TheThresholdWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { lambdaOf, logicalErrorRate } from '../../../lib/quantum/surfaceCode'
import { mulberry32 } from '../../../lib/quantum/qpeChemistry'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const rate = (d, p) => logicalErrorRate(d, p, 3000, mulberry32(7)).rate

describe('Q-Path error correction, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-threshold')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('pins the loss rates: the 5 by 5 wins below the crossing and loses above it', () => {
    const pins = { 0.05: [0.04, 0.024], 0.1: [0.126, 0.13], 0.15: [0.225, 0.261], 0.2: [0.318, 0.388] }
    for (const [p, [d3, d5]] of Object.entries(pins)) {
      expect(Math.abs(rate(3, Number(p)) - d3)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(rate(5, Number(p)) - d5)).toBeLessThanOrEqual(0.01)
    }
    expect(Math.abs(rate(7, 0.05) - 0.012)).toBeLessThanOrEqual(0.01)
    expect(rate(5, 0.08)).toBeLessThan(rate(3, 0.08))
    expect(rate(5, 0.12)).toBeGreaterThan(rate(3, 0.12))
    expect(lambdaOf(rate(5, 0.05), rate(7, 0.05))).toBeCloseTo(2, 0)
  })

  it('step 1: ten rounds at 10 per cent complete it, not rounds at another rate', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorRain complete={complete} random={mulberry32(3)} />)
    press(container, 'Run ten rounds')
    expect(complete).not.toHaveBeenCalled() // the start is 5 per cent
    press(container, '10%')
    press(container, 'Run one round')
    for (let i = 0; i < 8; i++) press(container, 'Run one round')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Run one round')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-counts').getAttribute('aria-label')).toMatch(/Rounds at 10%: \d+ of kept, \d+ of lost out of 10/)
  })

  it('step 3: a race at 8 per cent, where the 5 by 5 wins, completes it', () => {
    const complete = vi.fn()
    const { container } = render(<GridRace complete={complete} goal="wins" start={0.15} />)
    press(container, 'Race 3000 rounds each')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('the bigger grid loses')
    press(container, '8%')
    press(container, 'Race 3000 rounds each')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('the bigger grid wins')
  })

  it('step 4: a race at 12 per cent, where the 5 by 5 loses, completes it', () => {
    const complete = vi.fn()
    const { container } = render(<GridRace complete={complete} goal="loses" start={0.05} />)
    press(container, 'Race 3000 rounds each')
    press(container, '10%')
    press(container, 'Race 3000 rounds each')
    expect(complete).not.toHaveBeenCalled() // 10 per cent is under the plan's 12
    press(container, '12%')
    press(container, 'Race 3000 rounds each')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: all three widths complete it and the factor per step is printed', () => {
    const complete = vi.fn()
    const { container } = render(<LambdaLadder complete={complete} />)
    press(container, 'Run 3 by 3')
    press(container, 'Run 5 by 5')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Run 7 by 7')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = container.querySelector('.qpc-readout').getAttribute('aria-label')
    expect(said).toBe(`3 to 5: divides by ${lambdaOf(rate(3, 0.05), rate(5, 0.05)).toFixed(1)}; 5 to 7: divides by ${lambdaOf(rate(5, 0.05), rate(7, 0.05)).toFixed(1)}`)
    expect(said).toContain('3 to 5: divides by 1.6')
    expect(said).toContain('5 to 7: divides by 2.0')
  })
})
