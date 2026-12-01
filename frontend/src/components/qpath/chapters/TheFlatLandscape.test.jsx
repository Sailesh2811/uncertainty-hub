/**
 * @vitest-environment jsdom
 *
 * Q-Path machine-learning track, chapter 4, played through its figures the
 * way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash). Random circuits are
 * sampled 40 at a time, as the plan asks, from a seeded generator.
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheFlatLandscape'
import { DialWave, GrowIt, ShallowCompare, SlopeUnderShots } from './TheFlatLandscapeWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { mulberry32 } from '../../../lib/qpathLearn'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const levels = (c, i = 0) => c.querySelectorAll('.qpc-levels')[i].getAttribute('aria-label')

describe('Q-Path machine learning, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-flat-landscape')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: ten different dial settings trace the wave', () => {
    const complete = vi.fn()
    const { container } = render(<DialWave complete={complete} />)
    const [t] = sliders(container)
    for (let i = 1; i <= 8; i++) set(t, 15 * i)
    set(t, 15)
    expect(complete).not.toHaveBeenCalled() // nine with the start
    set(t, 300)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('A smooth wave')
  })

  it('step 2: all four sizes, and the typical slope falls as the qubits grow', () => {
    const complete = vi.fn()
    const { container } = render(<GrowIt complete={complete} samples={40} random={mulberry32(5)} />)
    for (const n of [2, 4, 6]) press(container, `${n} qubits`)
    expect(complete).not.toHaveBeenCalled()
    press(container, '8 qubits')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = levels(container)
    const v = [2, 4, 6, 8].map((n) => Number(said.match(new RegExp(`${n} qubits ([0-9.]+)`))[1]))
    expect(v[0]).toBeGreaterThan(0.2)
    expect(v[3]).toBeLessThan(0.06)
    expect(v[3]).toBeLessThan(v[1])
  })

  it('step 4: three settings are needed, one of them at 8 qubits', () => {
    const complete = vi.fn()
    const { container } = render(<SlopeUnderShots complete={complete} random={mulberry32(2)} />)
    press(container, 'Measure 20 circuits')
    press(container, '1000 shots')
    press(container, 'Measure 20 circuits')
    press(container, '4 qubits')
    press(container, 'Measure 20 circuits')
    expect(complete).not.toHaveBeenCalled() // three settings, none at 8
    press(container, '8 qubits')
    press(container, '100 shots')
    press(container, 'Measure 20 circuits')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Theory expects 65 per cent at 8 qubits and 100 shots')
    const right = Number(container.querySelector('.qpc-counts').getAttribute('aria-label').match(/(\d+) of right sign/)[1])
    expect(right).toBeGreaterThanOrEqual(6)
    expect(right).toBeLessThanOrEqual(20)
  })

  it('step 6: all three depths; at one layer the local slope dwarfs the global one', () => {
    const complete = vi.fn()
    const { container } = render(<ShallowCompare complete={complete} samples={40} random={mulberry32(5)} />)
    press(container, '4 layers')
    expect(complete).not.toHaveBeenCalled()
    press(container, '1 layer')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = levels(container)
    const global = Number(said.match(/Every qubit asked ([0-9.]+)/)[1])
    const local = Number(said.match(/One qubit asked ([0-9.]+)/)[1])
    expect(global).toBeLessThan(0.05)
    expect(local).toBeGreaterThan(0.35)
  })
})
