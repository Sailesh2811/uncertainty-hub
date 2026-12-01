/**
 * @vitest-environment jsdom
 *
 * Molecules and drugs, chapter 2, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './OrbitalsBecomeQubits'
import { OneFilling, SeparateArrows, TiltPair, TwoLevels } from './OrbitalsBecomeQubitsWidgets'
import { PairCounts } from './TwoQubitsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { H2_BOND, groundPhi, h2Terms, pairState } from '../../../lib/qpathMolecules'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const flip = (c, name) => fireEvent.click([...c.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${name}:`)))
const key = (el, k, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.keyDown(el, { key: k })
}

describe('Q-Path molecules, chapter 2', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('orbitals-become-qubits')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: completes at 0.70 angstrom, not before', () => {
    const complete = vi.fn()
    const { container } = render(<TwoLevels complete={complete} need={0.7} />)
    const [r] = sliders(container)
    set(r, 10) // 0.80
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('output').textContent).toBe('0.80 Å')
    set(r, 8) // 0.70
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Pair in the low orbital: −1.1173')
  })

  it('step 3: pattern 10 reads the Hartree-Fock energy and completes', () => {
    const complete = vi.fn()
    const { container } = render(<OneFilling complete={complete} />)
    flip(container, 'High orbital')
    expect(container.textContent).toContain('+0.4748 hartree')
    flip(container, 'Low orbital')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('not two electrons (four)')
    flip(container, 'High orbital')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('−1.1170 hartree')
  })

  it('step 4: the tilt completes only inside the chemical window, from -5 to -8 degrees', () => {
    const complete = vi.fn()
    const { container } = render(<TiltPair complete={complete} start={0} />)
    const dial = container.querySelector('[role="slider"]')
    key(dial, 'ArrowDown', 4)
    expect(complete).not.toHaveBeenCalled()
    key(dial, 'ArrowDown')
    expect(complete).toHaveBeenCalledTimes(1)
    key(dial, 'ArrowDown')
    expect(container.textContent).toContain('Energy: −1.1372')
    expect(container.querySelector('.qpc-bars').getAttribute('aria-label')).toContain('01 -0.10')
  })

  it('step 6: two separate arrows cannot be checked into the ground state; the reveal completes', () => {
    const complete = vi.fn()
    const { container } = render(<SeparateArrows complete={complete} />)
    press(container, 'Check')
    expect(buttons(container, 'Show me why it cannot be done')).toHaveLength(0)
    press(container, 'Check')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Show me why it cannot be done')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('about −0.11')
  })

  it('step 7: the ground state reads 10 nearly every time', () => {
    const complete = vi.fn()
    const ground = pairState(groundPhi(h2Terms(H2_BOND)))
    const { container } = render(<PairCounts complete={complete} state={ground} />)
    press(container, 'Measure 100 pairs')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = container.querySelector('.qpc-counts').getAttribute('aria-label')
    expect(said).toContain('0 of 00')
    expect(said).toContain('0 of 11')
    expect(Number(said.match(/(\d+) of 10/)[1])).toBeGreaterThan(90)
  })
})
