/**
 * @vitest-environment jsdom
 *
 * Error-correction chapter 5 of Q-Path, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash), and pinning the scaling numbers
 * the chapter prints.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheCostOfACleanQubit'
import { RateLadder, RevealBars, TargetFinder } from './TheCostOfACleanQubitWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { P_STEPS, distanceForTarget, patchQubits, surfaceLadder } from '../../../lib/quantum/ftScaling'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const slider = (c) => c.querySelector('input[type="range"]')
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const readout = (c) => c.querySelector('.qpc-readout').getAttribute('aria-label')
const step = (id) => STEPS.find((s) => s.id === id)

describe('Q-Path error correction, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-cost-of-a-clean-qubit')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('pins the scaling numbers the chapter prints', () => {
    const ladder = surfaceLadder(1e-3)
    expect(ladder.map((r) => r.qubits)).toEqual([18, 50, 98, 162, 242, 338, 450])
    ladder.forEach((r, i) => expect(r.rate).toBeCloseTo(10 ** -(3 + i), 3 + i + 2))
    expect(distanceForTarget(1e-3, 1e-12)).toBe(23)
    expect(patchQubits(23)).toBe(1058)
    expect(distanceForTarget(1e-4, 1e-12)).toBe(11)
    expect(patchQubits(11)).toBe(242)
    expect(distanceForTarget(5e-3, 1e-12)).toBe(73)
    expect(patchQubits(73)).toBe(10658)
    expect(distanceForTarget(1e-2, 1e-12)).toBe(null)
    expect(Math.round(20e6 / 1058)).toBe(18904)
    expect(Math.round(1058 / patchQubits(7))).toBe(11)
  })

  it('step 1: the slider completes it only at 0.1 per cent', () => {
    const complete = vi.fn()
    const { container } = render(<RateLadder complete={complete} />)
    set(slider(container), P_STEPS.indexOf(2e-3))
    expect(complete).not.toHaveBeenCalled()
    set(slider(container), P_STEPS.indexOf(1e-3))
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-table').textContent).toContain('4501 in 1,000,000,000')
  })

  it('step 2: 1 in a trillion at 0.1 per cent is width 23, 1058 qubits', () => {
    const complete = vi.fn()
    const { container } = render(<TargetFinder complete={complete} goal={step('target').render({ complete }).props.goal} goalText="x" />)
    expect(readout(container)).toContain('needs width 11') // what distanceForTarget returns (rounding puts the exact edge at 9 one step over)
    press(container, '1 in a billion')
    expect(complete).not.toHaveBeenCalled()
    press(container, '1 in a trillion')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(readout(container)).toBe('At 0.1%, 1 in a trillion needs width 23, 1,058 qubits')
  })

  it('step 4: no width reaches the target at the threshold', () => {
    const complete = vi.fn()
    const { container } = render(<TargetFinder complete={complete} goal={step('too-noisy').render({ complete }).props.goal} goalText="x" startTarget={1e-12} />)
    set(slider(container), P_STEPS.indexOf(5e-3))
    expect(readout(container)).toContain('needs width 73, 10,658 qubits')
    set(slider(container), P_STEPS.indexOf(7e-3))
    expect(complete).not.toHaveBeenCalled()
    set(slider(container), P_STEPS.indexOf(1e-2))
    expect(complete).toHaveBeenCalledTimes(1)
    expect(readout(container)).toContain('no width reaches')
  })

  it('steps 5 and 8: the bars complete it once every one is revealed', () => {
    const items = step('gap').render({ complete: () => {} }).props.items
    expect(items.map((it) => it.value)).toEqual([98, 1058])
    const complete = vi.fn()
    const { container } = render(<RevealBars complete={complete} items={items} label="Gap" />)
    press(container, `Reveal ${items[1].label}`)
    expect(complete).not.toHaveBeenCalled()
    press(container, `Reveal ${items[0].label}`)
    expect(complete).toHaveBeenCalledTimes(1)
    const bill = step('bill').render({ complete: () => {} }).props.items
    expect(bill.map((it) => Math.round(it.value))).toEqual([20000000, 18904, 6190])
  })

  it('the recap links to the Error Correction course', () => {
    const { container } = render(<MemoryRouter>{step('recap').render({ complete: () => {}, done: true })}</MemoryRouter>)
    const link = container.querySelector('a')
    expect(link.getAttribute('href')).toBe('/learn?course=faulttolerance')
    expect(link.textContent).toBe('Error Correction')
  })
})
