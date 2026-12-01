/**
 * @vitest-environment jsdom
 *
 * Molecules and drugs, chapter 1, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhyMoleculesAreHard'
import { BigCount, CountUp, SignFirst, SpreadThree, ThreeOrbitals } from './WhyMoleculesAreHardWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const bars = (c) => c.querySelector('.qpc-bars').getAttribute('aria-label')

describe('Q-Path molecules, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('why-molecules-are-hard')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('says big counts as powers of ten', () => {
    expect(render(<BigCount value={1024} />).container.textContent).toBe('1,024')
    expect(render(<BigCount value={2 ** 54} />).container.textContent).toBe('1.8 × 10¹⁶')
  })

  it('step 1: completes once all eight fillings have been made', () => {
    const complete = vi.fn()
    const { container } = render(<ThreeOrbitals complete={complete} />)
    const flip = (name) => fireEvent.click([...container.querySelectorAll('button')].find((b) => b.getAttribute('aria-label').startsWith(`${name} orbital:`)))
    // Gray code through the eight fillings: 000 100 110 010 011 111 101 001
    for (const name of ['Low', 'Middle', 'Low', 'High', 'Low', 'Middle']) {
      flip(name)
      expect(complete).not.toHaveBeenCalled()
    }
    flip('Low')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('8 of 8 fillings found')
  })

  it('step 3: completes at 54 orbitals, not before', () => {
    const complete = vi.fn()
    const { container } = render(<CountUp complete={complete} need={54} max={60} />)
    const [n] = sliders(container)
    set(n, 36)
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('output').textContent).toContain('36 orbitals')
    set(n, 54)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('output').textContent).toContain('1.8 × 10¹⁶')
  })

  it('step 5: H on every qubit spreads the eight bars evenly', () => {
    const complete = vi.fn()
    const { container } = render(<SpreadThree complete={complete} />)
    press(container, 'H on the first qubit')
    press(container, 'H on the second qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'H on the third qubit')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(bars(container)).toContain('000 0.35')
    expect(bars(container)).toContain('111 0.35')
  })

  it('step 6: only Z on the first qubit signs the right half', () => {
    const complete = vi.fn()
    const { container } = render(<SignFirst complete={complete} />)
    press(container, 'Z on the second qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Clear')
    press(container, 'Z on the first qubit')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(bars(container)).toContain('011 0.35')
    expect(bars(container)).toContain('100 -0.35')
  })
})
