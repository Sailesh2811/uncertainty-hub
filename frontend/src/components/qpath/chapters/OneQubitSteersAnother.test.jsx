/**
 * @vitest-environment jsdom
 *
 * Chapter 11 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './OneQubitSteersAnother'
import { CnotBackwards, OneThenRest, OrderTwins, PlaceCnot } from './OneQubitSteersAnotherWidgets'
import GateLabN from '../player/GateLabN'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button, [role="button"]')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path chapter 11', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('one-qubit-steers-another')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: with the second qubit as control, 01 goes to 11 and all four patterns complete it', () => {
    const complete = vi.fn()
    const { container } = render(<CnotBackwards complete={complete} />)
    const sw = container.querySelectorAll('.qpc-switch')
    press(container, 'CNOT') // 00
    fireEvent.click(sw[0])
    press(container, 'CNOT') // 10
    expect(container.textContent).toContain('10 goes to 10')
    fireEvent.click(sw[1])
    press(container, 'CNOT') // 11
    expect(container.textContent).toContain('11 goes to 01')
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(sw[0])
    press(container, 'CNOT') // 01
    expect(container.textContent).toContain('01 goes to 11')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: the dot and the plus must land on the wanted wires', () => {
    const complete = vi.fn()
    const { container } = render(<PlaceCnot complete={complete} want={{ control: 2, target: 0 }} />)
    press(container, 'Wire first')
    press(container, 'Wire third')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).not.toBeNull()
    press(container, 'Start again')
    press(container, 'Wire third')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Wire first')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Done.')
  })

  it('step 4: H on the first then CNOT makes the agreeing pair', () => {
    const complete = vi.fn()
    const goal = (p) => near(p[0], 0.5) && near(p[3], 0.5) && p[1] <= 0.01 && p[2] <= 0.01
    const { container } = render(<GateLabN complete={complete} n={2} goal={goal} goalText="agree" />)
    press(container, 'CNOT from the first qubit to the second')
    press(container, 'H on the first qubit')
    expect(complete).not.toHaveBeenCalled() // the wrong order
    press(container, 'Clear')
    press(container, 'H on the first qubit')
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: both programs must run, and only A ever reads 11', () => {
    const complete = vi.fn()
    const { container } = render(<OrderTwins complete={complete} shots={100} />)
    press(container, 'Measure 100 pairs', 1)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Measure 100 pairs', 0)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container, 0)).toMatch(/0 of 01, 0 of 10/)
    expect(counts(container, 1)).toMatch(/0 of 01, \d+ of 10, 0 of 11/)
    expect(Number(counts(container, 1).match(/(\d+) of 10/)[1])).toBeGreaterThan(30)
  })

  it('step 7: H then two CNOTs make three that agree', () => {
    const complete = vi.fn()
    const goal = (p) => near(p[0], 0.5) && near(p[7], 0.5) && p.slice(1, 7).every((x) => x <= 0.01)
    const { container } = render(<GateLabN complete={complete} n={3} goal={goal} goalText="three agree" />)
    press(container, 'H on the first qubit')
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'CNOT from the second qubit to the third')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 9: the other two always match the first, and three triples complete', () => {
    const complete = vi.fn()
    const random = vi.spyOn(Math, 'random')
    try {
      const { container } = render(<OneThenRest complete={complete} need={3} />)
      for (const r of [0.2, 0.8, 0.9]) {
        random.mockReturnValue(r)
        press(container, 'Measure the first')
        expect(buttons(container, 'Measure the other two')[0].disabled).toBe(false)
        random.mockReturnValue(0.5) // whatever the coin, the rest are decided
        press(container, 'Measure the other two')
        if (r !== 0.9) expect(complete).not.toHaveBeenCalled()
        press(container, 'New triple')
      }
      expect(complete).toHaveBeenCalledTimes(1)
      expect(container.textContent).toContain('000 111 111')
    } finally {
      random.mockRestore()
    }
  })
})
