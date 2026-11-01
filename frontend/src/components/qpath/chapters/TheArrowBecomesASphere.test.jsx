/**
 * @vitest-environment jsdom
 *
 * Chapter 7 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './TheArrowBecomesASphere'
import { EquatorTour, HalfToGlobe, LatitudeOdds, MatchTarget, PoleJump } from './TheArrowBecomesASphereWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const press = (c, name) => fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent.trim() === name))
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path chapter 7', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('the-arrow-becomes-a-sphere')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: the point follows the arrow with every angle doubled, and the three marks complete it', () => {
    const complete = vi.fn()
    const { container } = render(<HalfToGlobe complete={complete} wanted={[0, 45, -45]} start={20} />)
    const arrow = container.querySelector('.qpc-dial [role="slider"]')
    const globe = () => container.querySelector('.qpc-globe-svg').getAttribute('aria-label')
    fireEvent.keyDown(arrow, { key: 'Home' }) // 0
    expect(globe()).toContain('lean 0 degrees')
    for (let i = 0; i < 3; i++) fireEvent.keyDown(arrow, { key: 'ArrowUp', shiftKey: true }) // 45
    expect(globe()).toContain('lean 90 degrees, dial 0')
    expect(complete).not.toHaveBeenCalled()
    for (let i = 0; i < 6; i++) fireEvent.keyDown(arrow, { key: 'ArrowDown', shiftKey: true }) // -45
    expect(globe()).toContain('lean 90 degrees, dial 180')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: only the 120 degree ring gives 75 per cent, and the dial does not change it', () => {
    const complete = vi.fn()
    const { container } = render(<LatitudeOdds complete={complete} wantOne={0.75} start={[30, 40]} />)
    const [lean, dial] = sliders(container)
    set(lean, 90)
    expect(complete).not.toHaveBeenCalled()
    set(lean, 120)
    expect(complete).toHaveBeenCalledTimes(1)
    const odds = container.querySelector('.qpc-odds').getAttribute('aria-label')
    expect(odds).toContain('Chance of 1: 75 per cent')
    set(dial, 300)
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toBe(odds)
  })

  it('step 4: the tour completes once the four named equator points are visited', () => {
    const complete = vi.fn()
    const { container } = render(<EquatorTour complete={complete} />)
    const [dial] = sliders(container)
    set(dial, 90)
    expect(container.textContent).toContain('|+i⟩')
    set(dial, 180)
    expect(complete).not.toHaveBeenCalled()
    set(dial, 270)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-checklist li.is-done').length).toBe(4)
  })

  it('step 6: every measurement lands on a pole and the eighth completes it', () => {
    const complete = vi.fn()
    const { container } = render(<PoleJump complete={complete} need={8} start={[60, 300]} />)
    for (let i = 0; i < 8; i++) {
      press(container, 'Measure a fresh copy')
      const label = container.querySelector('.qpc-globe-svg').getAttribute('aria-label')
      expect(label).toMatch(/lean (0|180) degrees/)
      if (i < 7) expect(complete).not.toHaveBeenCalled()
    }
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-counts').getAttribute('aria-label')).toContain('out of 8')
  })

  it('step 8: the target completes only inside the ring', () => {
    const complete = vi.fn()
    const { container } = render(<MatchTarget complete={complete} target={[60, 240]} tolerance={5} />)
    const [lean, dial] = sliders(container)
    set(lean, 60)
    expect(complete).not.toHaveBeenCalled()
    set(dial, 120)
    expect(complete).not.toHaveBeenCalled()
    set(dial, 240)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('On target')
  })
})
