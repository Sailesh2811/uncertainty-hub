/**
 * @vitest-environment jsdom
 *
 * The cryptography track, chapter 2 of Q-Path, played through its figures
 * the way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './EveLeavesFingerprints'
import { BeEve, CatchCurve, ErrorRate, NoiseBudget, SecretShare } from './EveLeavesFingerprintsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { ABORT_QBER, predictedQber, secretFraction } from '../../../lib/quantum/bb84'
import { bitsToCatch, maxHiddenFraction, undetected } from '../../../lib/quantum/qkdAttacks'
import { seededRng } from '../../../lib/quantum/tomography'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path cryptography, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('eve-leaves-fingerprints')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the pinned numbers', () => {
    expect(predictedQber(1, 0)).toBeCloseTo(0.25, 9)
    expect(predictedQber(0.5, 0)).toBeCloseTo(0.125, 9)
    expect(secretFraction(0.05)).toBeCloseTo(0.427, 3)
    expect(secretFraction(0.1)).toBeCloseTo(0.062, 3)
    expect(ABORT_QBER).toBeCloseTo(0.11, 3)
    expect(undetected(1, 17)).toBeCloseTo(0.0075, 4)
    expect(bitsToCatch(1, 0.01)).toBe(17)
    expect(maxHiddenFraction(0.02)).toBeCloseTo(0.375, 3)
  })

  it('step 1: completes after the eighth interception, and only then', () => {
    const complete = vi.fn()
    const { container } = render(<BeEve complete={complete} random={seededRng(1)} />)
    for (let k = 0; k < 7; k++) press(container, 'Intercept and resend')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Front or back')
    press(container, 'Intercept and resend')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('tbody tr').length).toBe(8)
    expect(buttons(container, 'Intercept and resend')[0].disabled).toBe(true)
  })

  it('step 3: a full attack leaves about a quarter wrong and completes', () => {
    const complete = vi.fn()
    const { container } = render(<ErrorRate complete={complete} random={seededRng(3)} />)
    set(sliders(container)[0], 0.5)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 1)
    expect(complete).toHaveBeenCalledTimes(1)
    const wrong = Number(container.querySelector('.qpc-readout').textContent.match(/Wrong\s*([\d.]+)%/)[1])
    expect(wrong).toBeGreaterThan(17)
    expect(wrong).toBeLessThan(33)
  })

  it('step 4: seventeen compared bits complete it', () => {
    const complete = vi.fn()
    const { container } = render(<CatchCurve complete={complete} />)
    set(sliders(container)[0], 16)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 17)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('0.75%')
  })

  it('step 6: both sides of the 11% line are needed', () => {
    const complete = vi.fn()
    const { container } = render(<SecretShare complete={complete} />)
    set(sliders(container)[0], 0.05)
    expect(container.textContent).toContain('43%')
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 0.15)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toMatch(/still secret\s*0%/)
  })

  it('step 8: 2% fibre noise leaves Eve room on 38% of the qubits', () => {
    const complete = vi.fn()
    const { container } = render(<NoiseBudget complete={complete} />)
    set(sliders(container)[0], 0.05)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 0.02)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').textContent).toContain('38%')
  })
})
