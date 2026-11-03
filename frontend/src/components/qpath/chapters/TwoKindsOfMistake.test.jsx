/**
 * @vitest-environment jsdom
 *
 * Error-correction chapter 1 of Q-Path, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash), and pinning the encoded state the
 * figures draw.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TwoKindsOfMistake'
import { ErrorAsk, SidewaysVote, VoteBars } from './TwoKindsOfMistakeWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { FRONT, NORTH } from '../../../lib/qpathBloch'
import { applyGateM, probsN, sameStateN, zerosN } from '../../../lib/qpathMany'
import { runAny } from '../../../lib/qpathGates'
import { mulberry32 } from '../../../lib/quantum/qpeChemistry'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')
const bars = (c) => c.querySelector('.qpc-bars').getAttribute('aria-label')

const ENCODE = [
  { kind: 'RY', on: 0, theta: 30 },
  { kind: 'CNOT', control: 0, target: 1 },
  { kind: 'CNOT', control: 0, target: 2 },
]

describe('Q-Path error correction, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('two-kinds-of-mistake')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('pins the encoded state: 000 at 0.866, 111 at 0.5, and H Z H is X', () => {
    const s = runAny(zerosN(3), ENCODE)
    expect(s[0]).toBeCloseTo(0.866, 3)
    expect(s[7]).toBeCloseTo(0.5, 6)
    const z = applyGateM(s, { kind: 'Z', on: 1 })
    expect(z[7]).toBeCloseTo(-0.5, 6)
    expect(probsN(z)).toEqual(probsN(s))
    const H = [0, 1, 2].map((on) => ({ kind: 'H', on }))
    const hzh = runAny(s, [...H, { kind: 'Z', on: 1 }, ...H])
    expect(sameStateN(hzh, applyGateM(s, { kind: 'X', on: 1 }))).toBe(true)
  })

  it('step 1: a bit flip at the north pole reads 1 every time', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorAsk complete={complete} start={NORTH} want={{ error: 'X', key: 'z' }} allowed={['z']} />)
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    expect(counts(container)).toContain('20 of 0, 0 of 1')
    press(container, 'Sign flip (Z)')
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Bit flip (X)')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('0 of 0, 20 of 1')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: a sign flip at the north pole is invisible up or down', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorAsk complete={complete} start={NORTH} want={{ error: 'Z', key: 'z' }} allowed={['z']} />)
    press(container, 'Sign flip (Z)')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('20 of 0, 0 of 1')
  })

  it('step 4: a sign flip at the front shows only front or back', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorAsk complete={complete} start={FRONT} want={{ error: 'Z', key: 'x' }} allowed={['z', 'x']} />)
    press(container, 'Sign flip (Z)')
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Front or back')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('0 of +, 20 of −')
  })

  it('step 5: the sign flip turns the 111 bar negative and leaves the counts alone', () => {
    const complete = vi.fn()
    const { container } = render(<VoteBars complete={complete} random={mulberry32(5)} />)
    expect(bars(container)).toContain('000 0.87')
    press(container, 'Sign flip on copy 2')
    expect(bars(container)).toContain('111 -0.50')
    press(container, 'Measure 100 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'No error')
    press(container, 'Measure 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    for (const i of [0, 1]) {
      const n000 = Number(counts(container, i).match(/(\d+) of 000/)[1])
      expect(n000).toBeGreaterThan(60) // the chance is 75 per cent both times
      expect(n000).toBeLessThan(90)
    }
  })

  it('step 7: stored sideways, the vote names the copy the sign flip struck', () => {
    const complete = vi.fn()
    const { container } = render(<SidewaysVote complete={complete} random={mulberry32(9)} />)
    press(container, 'Read the three copies')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-readout').getAttribute('aria-label')).toContain('no copy disagrees')
    press(container, 'Sign flip on copy 2')
    expect(bars(container)).toMatch(/010 0\.87.*101 0\.50/)
    press(container, 'Read the three copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').getAttribute('aria-label')).toContain('the odd copy out is copy 2')
  })
})
