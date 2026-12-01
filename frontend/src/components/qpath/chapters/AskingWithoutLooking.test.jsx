/**
 * @vitest-environment jsdom
 *
 * Error-correction chapter 2 of Q-Path, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash), and pinning the parity check the
 * figures run.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AskingWithoutLooking'
import { CollapseDirect, HelperCheck, SidewaysChecks, SyndromeTable } from './AskingWithoutLookingWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { applyGateM, measureOneN, probOfN, zerosN } from '../../../lib/qpathMany'
import { runAny } from '../../../lib/qpathGates'
import { locate } from '../../../lib/quantum/bitFlipCode'
import { mulberry32 } from '../../../lib/quantum/qpeChemistry'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const bars = (c) => c.querySelector('.qpc-bars').getAttribute('aria-label')
const lights = (c) => c.querySelector('.qpc-lights').getAttribute('aria-label')
const rowText = (c, i) => c.querySelectorAll('tbody tr')[i].textContent

const ENCODE4 = [
  { kind: 'RY', on: 0, theta: 30 },
  { kind: 'CNOT', control: 0, target: 1 },
  { kind: 'CNOT', control: 0, target: 2 },
]
const CHECK = [{ kind: 'CNOT', control: 0, target: 3 }, { kind: 'CNOT', control: 1, target: 3 }]

describe('Q-Path error correction, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('asking-without-looking')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('pins the parity check: certain 0 on the clean state with the data exact, certain 1 after X on copy 2', () => {
    const clean = runAny(zerosN(4), ENCODE4)
    const checked = runAny(clean, CHECK)
    expect(probOfN(checked, 3, 0)).toBeCloseTo(1, 12)
    const { outcome, after } = measureOneN(checked, 3, () => 0.999)
    expect(outcome).toBe(0)
    after.forEach((x, i) => expect(x).toBeCloseTo(clean[i], 12))
    const flipped = runAny(applyGateM(clean, { kind: 'X', on: 1 }), CHECK)
    expect(probOfN(flipped, 3, 1)).toBeCloseTo(1, 12)
    expect(locate(1, 0)).toBe(0)
    expect(locate(1, 1)).toBe(1)
    expect(locate(0, 1)).toBe(2)
    expect(locate(0, 0)).toBe(null)
  })

  it('step 1: three readings of copy 1 collapse the bars and complete it', () => {
    const complete = vi.fn()
    const { container } = render(<CollapseDirect complete={complete} random={mulberry32(1)} />)
    expect(bars(container)).toMatch(/000 0\.87.*111 0\.50/)
    press(container, 'Measure copy 1')
    press(container, 'Measure copy 1')
    expect(complete).not.toHaveBeenCalled()
    expect(bars(container)).toMatch(/(000 1\.00)|(111 1\.00)/)
    press(container, 'Measure copy 1')
    expect(complete).toHaveBeenCalledTimes(1)
    const read = container.querySelector('.qpc-readout').getAttribute('aria-label').match(/read (.*)$/)[1].split(', ')
    expect(new Set(read).size).toBe(1)
  })

  it('step 2: the helper reads 0 and the bars are untouched', () => {
    const complete = vi.fn()
    const { container } = render(<HelperCheck complete={complete} want="quiet" />)
    expect(buttons(container, 'Read the helper')[0].disabled).toBe(true)
    press(container, 'CNOT copy 1 to helper')
    press(container, 'CNOT copy 2 to helper')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Read the helper')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(lights(container)).toContain('Helper: copies 1 and 2 off')
    expect(bars(container)).toMatch(/000 0\.87.*111 0\.50/)
  })

  it('step 4: a flip on copy 3 leaves the helper dark, a flip on copy 2 lights it', () => {
    const complete = vi.fn()
    const { container } = render(<HelperCheck complete={complete} flips want="lit" />)
    press(container, 'Flip copy 3')
    press(container, 'CNOT copy 1 to helper')
    press(container, 'CNOT copy 2 to helper')
    press(container, 'Read the helper')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Flip copy 2')
    press(container, 'CNOT copy 1 to helper')
    press(container, 'CNOT copy 2 to helper')
    press(container, 'Read the helper')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(lights(container)).toContain('Helper: copies 1 and 2 on')
    expect(bars(container)).toMatch(/010 0\.87.*101 0\.50/)
  })

  it('step 5: the four rows match locate, and only all four complete it', () => {
    const complete = vi.fn()
    const { container } = render(<SyndromeTable complete={complete} />)
    press(container, 'Run both checks')
    press(container, 'Flip copy 1')
    press(container, 'Run both checks')
    press(container, 'Flip copy 2')
    press(container, 'Run both checks')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Flip copy 3')
    press(container, 'Run both checks')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(rowText(container, 0)).toBe('No flipoffoffno flip')
    expect(rowText(container, 1)).toBe('Copy 1 flippedonoffcopy 1')
    expect(rowText(container, 2)).toBe('Copy 2 flippedononcopy 2')
    expect(rowText(container, 3)).toBe('Copy 3 flippedoffoncopy 3')
  })

  it('step 7: a sign flip is missed straight and caught sideways', () => {
    const complete = vi.fn()
    const { container } = render(<SidewaysChecks complete={complete} />)
    press(container, 'Run both checks')
    expect(lights(container)).toContain('Check A: copies 1 and 2 off, Check B: copies 2 and 3 off')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Sideways copies, sideways checks')
    press(container, 'Bit flip on copy 2')
    press(container, 'Run both checks')
    expect(lights(container)).toContain('copies 1 and 2 off, Check B: copies 2 and 3 off')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Sign flip on copy 2')
    press(container, 'Run both checks')
    expect(lights(container)).toContain('Check A: copies 1 and 2 on, Check B: copies 2 and 3 on')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
