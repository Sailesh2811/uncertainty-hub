/**
 * @vitest-environment jsdom
 *
 * The cryptography track, chapter 3 of Q-Path, played through its figures
 * the way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './EntangledKeys'
import { BellGame, FakeSource, WornPairs } from './EntangledKeysWidgets'
import { PairCounts } from './TwoQubitsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { BELL } from '../../../lib/qpathTwoQubits'
import { CHSH_ANGLES, chsh, noisyBell, winRate } from '../../../lib/quantum/bellInequality'
import { CLASSICAL_SOURCE, DI_WERNER_V, diRate, siftedError, wernerPoint } from '../../../lib/quantum/e91'
import { seededRng } from '../../../lib/quantum/tomography'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')
const n = (label, key) => Number(label.match(new RegExp(`(\\d+) of ${key}`))[1])

describe('Q-Path cryptography, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('entangled-keys')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the pinned numbers', () => {
    expect(chsh(noisyBell(1), CHSH_ANGLES)).toBeCloseTo(2.828, 3)
    expect(chsh(CLASSICAL_SOURCE, CHSH_ANGLES)).toBeCloseTo(1.414, 3)
    expect(winRate(2)).toBeCloseTo(0.75, 9)
    expect(winRate(2.828)).toBeCloseTo(0.854, 2)
    expect(winRate(chsh(noisyBell(1), CHSH_ANGLES))).toBeCloseTo(0.854, 3)
    const w = wernerPoint(0.9)
    expect(w.S).toBeCloseTo(2.546, 3)
    expect(w.Q).toBeCloseTo(0.05, 9)
    expect(diRate(w.S, w.Q)).toBeCloseTo(0.225, 3)
    expect(DI_WERNER_V).toBeCloseTo(0.857, 3)
    const w8 = wernerPoint(0.8)
    expect(diRate(w8.S, w8.Q)).toBe(0)
    expect(siftedError(CLASSICAL_SOURCE, 90)).toBeCloseTo(0.5, 9)
  })

  it('steps 1 and 2: a Bell pair reads 00 or 11, up or down and sideways', () => {
    for (const gates of [[], [{ kind: 'H', on: 0 }, { kind: 'H', on: 1 }]]) {
      const complete = vi.fn()
      const { container } = render(<PairCounts complete={complete} state={BELL} gates={gates} />)
      expect(complete).not.toHaveBeenCalled()
      press(container, 'Measure 100 pairs')
      expect(complete).toHaveBeenCalledTimes(1)
      const label = counts(container)
      expect(n(label, '01') + n(label, '10')).toBe(0)
      expect(n(label, '00')).toBeGreaterThan(30)
      cleanup()
    }
  })

  it('step 3: written pairs agree up or down and disagree sideways, which completes it', () => {
    const complete = vi.fn()
    const { container } = render(<FakeSource complete={complete} random={seededRng(3)} />)
    press(container, 'Ask up or down')
    expect(complete).not.toHaveBeenCalled()
    const up = counts(container, 0)
    expect(n(up, '01') + n(up, '10')).toBe(0)
    press(container, 'Ask front or back')
    expect(complete).toHaveBeenCalledTimes(1)
    const side = counts(container, 1)
    const bad = n(side, '01') + n(side, '10')
    expect(bad).toBeGreaterThan(30)
    expect(bad).toBeLessThan(70)
  })

  it('step 5: both sources must play; real pairs beat 2 and written ones do not', () => {
    const complete = vi.fn()
    const { container } = render(<BellGame complete={complete} random={seededRng(5)} />)
    press(container, 'Play 400 rounds: entangled pairs')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Play 400 rounds: written pairs')
    expect(complete).toHaveBeenCalledTimes(1)
    const text = container.querySelector('.qpc-readout').textContent
    const real = Number(text.match(/Entangled pairs: score\s*([\d.]+)/)[1])
    const fake = Number(text.match(/Written pairs: score\s*(-?[\d.]+)/)[1])
    expect(real).toBeGreaterThan(2.3)
    expect(fake).toBeLessThan(2)
  })

  it('step 7: a score above 2 with no key left completes it', () => {
    const complete = vi.fn()
    const { container } = render(<WornPairs complete={complete} />)
    set(sliders(container)[0], 0.9)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 0.65) // score 1.84: no key, but no longer above 2
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 0.8) // score 2.26, key gone
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').textContent).toMatch(/Score\s*2\.26/)
  })
})
