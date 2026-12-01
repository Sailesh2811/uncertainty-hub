/**
 * @vitest-environment jsdom
 *
 * Chapter 19 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './ReadErrors'
import { MeasureSpill, PairReadout, ReadZeros, Unsmear } from './ReadErrorsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { smear, smearOne } from '../../../lib/qpathNoise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

/** A small seeded generator, so the sampled figures are repeatable. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('Q-Path chapter 19', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('read-errors')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    for (const s of STEPS) {
      const c = render(<MemoryRouter>{s.render({ done: false, complete: () => {} })}</MemoryRouter>).container
      expect(c.textContent).not.toMatch(/[–—]/)
      cleanup()
    }
    expect(STEPS.map((s) => s.id)).toEqual(['stray-ones', 'who-was-wrong', 'measure-spill', 'fair-coin', 'unsmear', 'pair', 'some-wrong', 'real-rates', 'recap'])
  })

  it('step 1: reading |0> a hundred times shows a few stray 1s and completes on the first run', () => {
    const complete = vi.fn()
    const { container } = render(<ReadZeros complete={complete} e0={0.05} e1={0.1} random={seeded(1)} />)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Measure 100')
    expect(complete).toHaveBeenCalledTimes(1)
    const label = counts(container)
    const ones = Number(/and (\d+) ones/.exec(label)[1])
    expect(ones).toBeGreaterThan(0)
    expect(ones).toBeLessThan(15)
    press(container, 'Measure 100')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: the spill is measured both ways and lands near 5 and 10 per cent', () => {
    const complete = vi.fn()
    const { container } = render(<MeasureSpill complete={complete} e0={0.05} e1={0.1} random={seeded(2)} />)
    press(container, 'Read 1000 of |0⟩')
    press(container, 'Read 1000 of |0⟩')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Read 1000 of |1⟩')
    expect(complete).toHaveBeenCalledTimes(1)
    const zeroOnes = Number(/and (\d+) ones/.exec(counts(container, 0))[1])
    const oneZeros = Number(/: (\d+) zeros/.exec(counts(container, 1))[1])
    expect(Math.abs(zeroOnes / 1000 - 0.05)).toBeLessThan(0.02)
    expect(Math.abs(oneZeros / 1000 - 0.1)).toBeLessThan(0.03)
    expect(container.textContent).toContain('The two spills are not the same size.')
  })

  it('step 4: a fair coin read on this machine says 1 47.5 per cent of the time', () => {
    expect(smearOne(0.5, 0.05, 0.1)).toBeCloseTo(0.475, 10)
    const step = STEPS.find((s) => s.id === 'fair-coin')
    const c = render(step.render({ done: false, complete: () => {} })).container
    expect(c.textContent).toContain('47.5 per cent')
  })

  it('step 5: completes only once the spill is undone and the estimate lands within 3 points', () => {
    const complete = vi.fn()
    const { container } = render(<Unsmear complete={complete} e0={0.05} e1={0.1} truth={0.3} random={seeded(3)} />)
    expect(buttons(container, 'Undo the spill')[0].disabled).toBe(true)
    press(container, 'Read 1000 more')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Undo the spill')
    for (let i = 0; i < 20 && complete.mock.calls.length === 0; i++) press(container, 'Read 1000 more')
    expect(complete).toHaveBeenCalledTimes(1)
    const label = container.querySelector('.qpc-readout').getAttribute('aria-label')
    const fixed = Number(/after undoing the spill: ([\d.]+) per cent/.exec(label)[1])
    expect(Math.abs(fixed - 30)).toBeLessThanOrEqual(3)
    expect(container.textContent).toContain('The hidden chance of 1 was 30 per cent.')
    press(container, 'Read 1000 more')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: the agreeing pair shows a few disagreements, near the 4.75 per cent each the model expects', () => {
    const complete = vi.fn()
    const { container } = render(<PairReadout complete={complete} e={0.05} random={seeded(4)} />)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Read 1000 pairs')
    expect(complete).toHaveBeenCalledTimes(1)
    const label = counts(container)
    const d01 = Number(/(\d+) of 01/.exec(label)[1])
    const d10 = Number(/(\d+) of 10/.exec(label)[1])
    expect(d01 + d10).toBeGreaterThan(50)
    expect(d01 + d10).toBeLessThan(150)
    const expected = smear([0.5, 0, 0, 0.5], 0.05, 0.05)
    expect(expected[1]).toBeCloseTo(0.0475, 10)
    expect(container.textContent).toContain(`${(expected[1] * 100).toFixed(1)} per cent on 01`)
  })
})
