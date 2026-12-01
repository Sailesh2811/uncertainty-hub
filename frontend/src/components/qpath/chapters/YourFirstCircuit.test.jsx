/**
 * @vitest-environment jsdom
 *
 * Chapter 22 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './YourFirstCircuit'
import { BuildPair, BuildThree, NameParts, OpenSandbox, StepThrough } from './YourFirstCircuitWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path chapter 22', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('your-first-circuit')
    expect(chapter).not.toBeNull()
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: completes once every kind of part has been tapped', () => {
    const complete = vi.fn()
    const { container } = render(<NameParts complete={complete} />)
    press(container, 'Wire q0')
    expect(container.querySelector('.qpc-readout').textContent).toContain('A wire')
    press(container, 'Wire q1')
    press(container, 'H gate on q0')
    press(container, 'Measurement of q1')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('3 of 4')
    press(container, 'CNOT, control q0, target q1')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').textContent).toContain('The dot and the plus')
    press(container, 'Measurement of q0')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: the bars follow the slider and the end of the circuit completes it', () => {
    const complete = vi.fn()
    const { container } = render(<StepThrough complete={complete} />)
    const [slider] = sliders(container)
    const bars = () => container.querySelector('.qpc-bars').getAttribute('aria-label')
    expect(bars()).toContain('00')
    set(slider, 1)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('After H on the first wire')
    set(slider, 2)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('After the CNOT')
    expect(bars()).toContain('11')
  })

  it('step 4: the drawing follows the gates and the pair completes it', () => {
    const complete = vi.fn()
    const { container } = render(<BuildPair complete={complete} />)
    const drawing = () => container.querySelector('.qpc-circuit').getAttribute('aria-label')
    expect(drawing()).toContain('no gates')
    press(container, 'CNOT from the first qubit to the second')
    press(container, 'H on the first qubit')
    expect(complete).not.toHaveBeenCalled()
    expect(drawing()).toContain('1: CNOT')
    press(container, 'Clear')
    expect(drawing()).toContain('no gates')
    press(container, 'H on the first qubit')
    expect(complete).not.toHaveBeenCalled()
    expect(drawing()).toContain('1: H gate on q0')
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(drawing()).toContain('2: CNOT, control q0, target q1')
    expect(container.textContent).toContain('Done.')
  })

  it('step 5: the Sandbox link is there and the checklist completes when every box is ticked', () => {
    const complete = vi.fn()
    const { container } = render(
      <MemoryRouter>
        <OpenSandbox complete={complete} />
      </MemoryRouter>,
    )
    expect(container.querySelector('a[href="/sandbox"]')).not.toBeNull()
    const boxes = container.querySelectorAll('input[type="checkbox"]')
    expect(boxes.length).toBe(4)
    fireEvent.click(boxes[0])
    fireEvent.click(boxes[1])
    fireEvent.click(boxes[2])
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(boxes[3])
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 7: three qubits agree after H and two CNOTs along the chain', () => {
    const complete = vi.fn()
    const { container } = render(<BuildThree complete={complete} />)
    press(container, 'H on the first qubit')
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'CNOT from the second qubit to the third')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-circuit').getAttribute('aria-label')).toContain('3 wires')
  })
})
