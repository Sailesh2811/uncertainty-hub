/**
 * @vitest-environment jsdom
 *
 * Chapter 9 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './MeasuringSideways'
import { AimAxis, AskQuestion, AxisOdds, RunPrediction, SidewaysTwins, ThirdAxis } from './MeasuringSidewaysWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path chapter 9', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('measuring-sideways')
    expect(chapter.status).toBe('open')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('step 1: up or down is a coin for the front point, front or back is certain and completes it', () => {
    const complete = vi.fn()
    const { container } = render(<AskQuestion complete={complete} wantKey="x" shots={20} />)
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    expect(counts(container)).toContain('out of 20')
    press(container, 'Front or back')
    expect(container.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of +: 100 per cent')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('20 of +, 0 of −')
  })

  it('step 2: the front point is a coin up or down and certain front or back', () => {
    const complete = vi.fn()
    const { container } = render(<AxisOdds complete={complete} />)
    const [lean, dial] = sliders(container)
    set(lean, 90)
    expect(complete).toHaveBeenCalledTimes(1) // lean 90 at dial 0 is the front point
    cleanup()
    const again = vi.fn()
    const c2 = render(<AxisOdds complete={again} />).container
    const [lean2, dial2] = sliders(c2)
    set(dial2, 90)
    set(lean2, 90) // the east point: a coin for both questions
    expect(again).not.toHaveBeenCalled()
    expect(c2.querySelector('.qpc-odds').getAttribute('aria-label')).toContain('chance of +: 50 per cent')
    set(dial2, 180)
    expect(again).toHaveBeenCalledTimes(1)
    expect(dial).toBeTruthy()
  })

  it('step 4: both programs give the same odds, and both must run', () => {
    const complete = vi.fn()
    const { container } = render(<SidewaysTwins complete={complete} start={[60, 0]} shots={100} />)
    press(container, 'Ask 100 copies', 1)
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Ask 100 copies', 0)
    expect(complete).toHaveBeenCalledTimes(1)
    const a = Number(counts(container, 0).match(/(\d+) of \+/)[1])
    const b = Number(counts(container, 1).match(/(\d+) of 0/)[1])
    expect(a).toBeGreaterThan(80) // the chance is 93 per cent for both
    expect(b).toBeGreaterThan(80)
  })

  it('step 6: the run completes and reports the count against the prediction', () => {
    const complete = vi.fn()
    const { container } = render(<RunPrediction complete={complete} start={[90, 60]} shots={100} predicted={75} />)
    press(container, 'Ask 100 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('against 75 predicted')
  })

  it('step 7: only the east-or-west question is certain for the east point', () => {
    const complete = vi.fn()
    const { container } = render(<ThirdAxis complete={complete} shots={20} />)
    press(container, 'Ask 20 copies')
    press(container, 'Front or back')
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'East or west')
    press(container, 'Ask 20 copies')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toContain('20 of +i, 0 of −i')
  })

  it('step 9: the axis is certain only when it points through the point', () => {
    const complete = vi.fn()
    const { container } = render(<AimAxis complete={complete} start={[50, 210]} />)
    const [lean, dial] = sliders(container)
    set(lean, 50)
    expect(complete).not.toHaveBeenCalled()
    set(dial, 210)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Certain.')
  })
})
