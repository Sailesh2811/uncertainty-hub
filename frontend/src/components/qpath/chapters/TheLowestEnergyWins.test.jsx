/**
 * @vitest-environment jsdom
 *
 * Molecules and drugs, chapter 3, played through its figures the way a
 * reader would, holding `complete` to each step's own rule and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheLowestEnergyWins'
import { BondScan, DialDescent, NoisyReadout, TwoQuestions } from './TheLowestEnergyWinsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path molecules, chapter 3', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-lowest-energy-wins')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: the energy appears once both questions have been asked', () => {
    const complete = vi.fn()
    const { container } = render(<TwoQuestions complete={complete} phi={-20} shots={200} />)
    press(container, 'Ask 200 copies up or down')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('ask both questions')
    press(container, 'Ask 200 copies front or back')
    expect(complete).toHaveBeenCalledTimes(1)
    const up = container.querySelectorAll('.qpc-counts')[0].getAttribute('aria-label')
    expect(Number(up.match(/(\d+) of up/)[1])).toBeGreaterThan(150) // the chance of up is 88 per cent at -20 degrees
    const energy = Number(container.textContent.match(/\(front or back\)= ([−+]\d\.\d{4})/)[1].replace('−', '-'))
    expect(energy).toBeGreaterThan(-1.25) // exact -1.0471, give or take the sampling
    expect(energy).toBeLessThan(-0.85)
  })

  it('step 3: the descent completes once the best is within chemical accuracy', () => {
    const complete = vi.fn()
    const { container } = render(<DialDescent complete={complete} start={30} />)
    const [dial] = sliders(container)
    set(dial, -20)
    set(dial, -10)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Best so far: −1.1309 at -10°')
    set(dial, -6)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Above the true lowest by 0.1 mHa')
    expect(container.querySelectorAll('.qpc-plot circle.traced')).toHaveLength(4)
  })

  it('step 5: completes once both the perfect and the 5% machine have been seen', () => {
    const complete = vi.fn()
    const { container } = render(<NoisyReadout complete={complete} start={0.02} />)
    expect(container.textContent).toContain('32.6 mHa')
    press(container, '5% wrong readings')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('81.6 mHa')
    press(container, '0% wrong readings')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('−1.1373')
  })

  it('step 6: the scan completes at the bottom of the curve, 0.75 angstrom', () => {
    const complete = vi.fn()
    const { container } = render(<BondScan complete={complete} />)
    const [r] = sliders(container)
    set(r, 20) // 1.30
    set(r, 12) // 0.90
    expect(complete).not.toHaveBeenCalled()
    set(r, 9) // 0.75
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('output').textContent).toBe('0.75 Å reads −1.1371')
    expect(container.textContent).toContain('Found the bottom: 0.75 Å')
  })
})
