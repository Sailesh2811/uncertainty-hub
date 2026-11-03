/**
 * @vitest-environment jsdom
 *
 * The sensing track, chapter 5, played through its figures the way a reader
 * would, holding `complete` to each step's own rule and the copy to the
 * plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './SensorsInTheWild'
import { ClockLock, FallingAtom, OdmrDips, OrderMoves, SensorScale } from './SensorsInTheWildWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { COURSES } from '../../../lib/courses'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Q-Path sensing, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('sensors-in-the-wild')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the recap links to the Sensing course by its short name', () => {
    const recap = STEPS.at(-1)
    const { container } = render(<MemoryRouter>{recap.render({ done: true, complete: () => {} })}</MemoryRouter>)
    const link = container.querySelector('a')
    const course = COURSES.find((c) => c.key === 'sensing')
    expect(link.getAttribute('href')).toBe('/learn?course=sensing')
    expect(link.textContent).toBe(course.short)
    expect(course.short).toBe('Sensing')
  })

  it('step 1: a wrong tap is refused and the right order completes it', () => {
    const complete = vi.fn()
    const { container } = render(<OrderMoves complete={complete} />)
    press(container, 'Wait: let the field turn the dial')
    expect(container.querySelector('.qpc-card.is-wrong')).toBeTruthy()
    press(container, 'Prepare: put the qubit on the equator')
    press(container, 'Wait: let the field turn the dial')
    press(container, 'Turn back: a gate makes the angle a height')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Measure: ask many copies and count')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('.qpc-card.is-placed')).toHaveLength(4)
  })

  it('step 2: only 1.8 mT puts the dips 0.10 GHz apart', () => {
    const complete = vi.fn()
    const { container } = render(<OdmrDips complete={complete} />)
    const [field] = sliders(container)
    set(field, 1.7)
    set(field, 1.9)
    expect(complete).not.toHaveBeenCalled()
    set(field, 1.8)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('0.101 GHz apart')
  })

  it('step 4: the lock holds only near zero offset', () => {
    const complete = vi.fn()
    const { container } = render(<ClockLock complete={complete} />)
    const [offset] = sliders(container)
    set(offset, 0.1)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Error signal: −0.309')
    set(offset, 0)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Locked.')
  })

  it('step 6: a fall of 0.07 s or more resolves under a centimetre', () => {
    const complete = vi.fn()
    const { container } = render(<FallingAtom complete={complete} />)
    const [T] = sliders(container)
    set(T, 0.06)
    expect(complete).not.toHaveBeenCalled()
    set(T, 0.07)
    expect(complete).toHaveBeenCalledTimes(1)
    set(T, 0.1)
    expect(container.textContent).toContain('251,453 full turns')
    expect(container.textContent).toContain('0.40 cm')
  })

  it('step 7: every signal needs a sensor that reaches it', () => {
    const complete = vi.fn()
    const { container } = render(<SensorScale complete={complete} />)
    press(container, 'Single NV', 0) // Earth's field
    press(container, 'Single NV', 1) // too coarse for a heartbeat
    press(container, 'NV ensemble', 2) // too coarse for the brain
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelectorAll('.qpc-feedback.is-wrong')).toHaveLength(2)
    press(container, 'NV ensemble', 1)
    press(container, 'SQUID', 2)
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
