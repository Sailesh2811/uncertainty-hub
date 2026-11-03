/**
 * @vitest-environment jsdom
 *
 * Chapter 12 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhyItCannotBeCopied'
import { CopyArrow, CopyBit, CopyGap, TryAnything } from './WhyItCannotBeCopiedWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { cnot, product } from '../../../lib/qpathTwoQubits'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const bars = (c, i = 0) => c.querySelectorAll('.qpc-bars')[i].getAttribute('aria-label')

describe('Q-Path chapter 12', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('why-it-cannot-be-copied')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the numbers: CNOT on the arrow at 45 makes the agreeing pair, two copies are a quarter each', () => {
    const made = cnot(product(45, 0), 0)
    expect(made[0]).toBeCloseTo(Math.SQRT1_2, 9)
    expect(made[3]).toBeCloseTo(Math.SQRT1_2, 9)
    expect(Math.abs(made[1]) + Math.abs(made[2])).toBeLessThan(1e-9)
    for (const x of product(45, 45)) expect(x * x).toBeCloseTo(0.25, 9)
  })

  it('step 1: copying a 0 and a 1 completes it, once', () => {
    const complete = vi.fn()
    const { container } = render(<CopyBit complete={complete} />)
    press(container, 'CNOT')
    expect(container.textContent).toContain('0 and a fresh 0 give 00')
    press(container, 'CNOT')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(container.querySelector('.qpc-switch'))
    press(container, 'CNOT')
    expect(container.textContent).toContain('1 and a fresh 0 give 11')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: CNOT on the arrow at 45 gives 00 and 11, and Compare completes it', () => {
    const complete = vi.fn()
    const { container } = render(<CopyArrow complete={complete} />)
    expect(buttons(container, 'Compare with two copies')[0].disabled).toBe(true)
    press(container, 'CNOT onto a fresh 0')
    expect(bars(container)).toBe('What CNOT made: 00 0.71, 01 0.00, 10 0.00, 11 0.71')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Compare with two copies')
    expect(bars(container, 1)).toBe('Two copies of the arrow: 00 0.50, 01 0.50, 10 0.50, 11 0.50')
    expect(container.textContent).toContain('25%')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: no program passes all three arrows, and the reveal completes it after three failed checks', () => {
    const complete = vi.fn()
    const { container } = render(<TryAnything complete={complete} />)
    press(container, 'Check on all three arrows')
    expect(container.textContent).toContain('Arrow at 0°: copied')
    expect(container.textContent).toContain('Arrow at 90°: not copied')
    press(container, 'CNOT from the first qubit to the second')
    press(container, 'Check on all three arrows')
    expect(container.textContent).toContain('Arrow at 90°: copied')
    expect(container.textContent).toContain('Arrow at 45°: not copied')
    expect(buttons(container, 'Show me why')).toHaveLength(0)
    press(container, 'H on the second qubit')
    press(container, 'Turn 45 degrees on the first qubit')
    press(container, 'Check on all three arrows')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Show me why')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('No program can do it.')
  })

  it('step 6: the gap is 0.50 at 45 and closes at 0', () => {
    const complete = vi.fn()
    const { container } = render(<CopyGap complete={complete} />)
    expect(container.querySelector('output').textContent).toContain('0.50')
    const [angle] = sliders(container)
    set(angle, 30)
    expect(complete).not.toHaveBeenCalled()
    set(angle, 1)
    expect(complete).not.toHaveBeenCalled()
    set(angle, 0)
    expect(container.querySelector('output').textContent).toContain('0.00')
    expect(complete).toHaveBeenCalledTimes(1)
    set(angle, 90)
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
