/**
 * @vitest-environment jsdom
 *
 * Chapter 13 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './Teleportation'
import { AliceMeasures, EntangleMessage, FixIt, MakePair, TenTeleports } from './TeleportationWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { branchFor } from '../../../lib/qpathTeleport'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const bars = (c, i = 0) => c.querySelectorAll('.qpc-bars')[i].getAttribute('aria-label')
/** A random source that plays the given values in a loop. */
const seq = (values) => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('Q-Path chapter 13', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('teleportation')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 2: making the pair puts bars only where Alice and Bob agree', () => {
    const complete = vi.fn()
    const { container } = render(<MakePair complete={complete} phi={30} />)
    expect(bars(container)).toBe('The three qubits: 000 0.87, 001 0.00, 010 0.00, 011 0.00, 100 0.50, 101 0.00, 110 0.00, 111 0.00')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Make the pair')
    expect(bars(container)).toBe('The three qubits: 000 0.61, 001 0.00, 010 0.00, 011 0.61, 100 0.35, 101 0.00, 110 0.00, 111 0.35')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: CNOT then H, in that order, spreads the message over all eight bars', () => {
    const complete = vi.fn()
    const { container } = render(<EntangleMessage complete={complete} phi={30} />)
    expect(buttons(container, 'H on the message')[0].disabled).toBe(true)
    press(container, 'CNOT message to Alice')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'H on the message')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(bars(container)).not.toMatch(/ [−-]?0\.00/)
  })

  it("step 4: Alice's two bits leave Bob with a twisted version of the message", () => {
    const complete = vi.fn()
    const { container } = render(<AliceMeasures complete={complete} phi={30} random={seq([0.8, 0.2])} />)
    expect(container.textContent).toContain('No arrow of its own yet')
    expect(complete).not.toHaveBeenCalled()
    press(container, "Measure Alice's two qubits")
    expect(complete).toHaveBeenCalledTimes(1)
    const raw = Math.round(branchFor(30, [1, 0]).bobRaw)
    expect(raw).toBe(-30)
    expect(container.textContent).toContain(`Bits 10. Bob's arrow is at ${raw}°, a twisted version`)
  })

  it('step 6: Bob fixes the arrow with X and Z, and bits 00 need a retry', () => {
    const complete = vi.fn()
    let values = [0.2, 0.2]
    let i = 0
    const random = () => values[i++ % values.length]
    const { container } = render(<FixIt complete={complete} phi={30} random={random} />)
    expect(container.textContent).toContain('Already there.')
    expect(buttons(container, "X on Bob's qubit")[0].disabled).toBe(true)
    expect(complete).not.toHaveBeenCalled()
    values = [0.8, 0.2]
    i = 0
    press(container, 'Retry')
    expect(container.textContent).toContain("Alice's two bits: 10")
    press(container, "X on Bob's qubit")
    press(container, "X on Bob's qubit")
    expect(complete).not.toHaveBeenCalled()
    press(container, "Z on Bob's qubit")
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Done.')
  })

  it('step 7: ten teleports all arrive and leave the message qubit a plain bit', () => {
    const complete = vi.fn()
    const { container } = render(<TenTeleports complete={complete} />)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Teleport 10 arrows')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('10 of 10')
    expect(container.querySelectorAll('tbody tr')).toHaveLength(10)
    for (const row of container.querySelectorAll('tbody tr')) expect(row.lastChild.textContent).toMatch(/^\|[01]⟩$/)
  })
})
