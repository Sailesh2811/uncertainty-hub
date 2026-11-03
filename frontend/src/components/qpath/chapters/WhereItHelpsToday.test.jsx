/**
 * @vitest-environment jsdom
 *
 * Optimisation and finance, chapter 5, played through its figures the way
 * a reader would, holding `complete` to each step's own rule, the numbers
 * to lib/quantum/qaoa.js, portfolio.js and adiabatic.js through the
 * pattern-order bridge, and the copy to the plain-voice rule (no em or en
 * dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhereItHelpsToday'
import { Basket, GreedyVsAll, NoiseTax, Race, RestartWalk } from './WhereItHelpsTodayWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { COURSES } from '../../../lib/courses'
import { scoreOf } from '../../../lib/qpathOptimise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Optimisation and finance, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('where-it-helps-today')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the recap links to the Optimisation course by its short name', () => {
    const course = COURSES.find((c) => c.key === 'optimisation')
    expect(course.short).toBe('Optimisation')
    const recap = STEPS[STEPS.length - 1]
    const { container } = render(<MemoryRouter>{recap.render({ done: true, complete: () => {} })}</MemoryRouter>)
    const link = container.querySelector('a')
    expect(link.getAttribute('href')).toBe('/learn?course=optimisation')
    expect(link.textContent).toBe(course.short)
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
  })

  it('step 1: both methods must run; QAOA asks 97 times against 16', () => {
    const complete = vi.fn()
    const { container } = render(<Race complete={complete} shots={20} />)
    press(container, 'Tune, then 20 shots')
    expect(complete).not.toHaveBeenCalled()
    expect(counts(container)).toContain('out of 20')
    press(container, 'List every colouring')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-race').getAttribute('aria-label')).toBe('Times the score was asked for: listing 16, QAOA 97')
    const hits = Number(counts(container).match(/(\d+) of answer/)[1])
    expect(hits).toBeGreaterThan(3) // the chance is 53 per cent
    expect(hits).toBeLessThan(18)
  })

  it('step 3: the basket completes on TECH and GOLD at −0.0804', () => {
    const complete = vi.fn()
    const { container } = render(<Basket complete={complete} />)
    press(container, 'BANK')
    press(container, 'BOND')
    expect(container.textContent).toContain('score −0.0760')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'BANK')
    press(container, 'BOND')
    press(container, 'TECH')
    press(container, 'GOLD')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Held: TECH and GOLD')
    expect(container.textContent).toContain('score −0.0804')
  })

  it('step 4: greedy picks BANK and BOND, checking all finds TECH and GOLD', () => {
    const complete = vi.fn()
    const { container } = render(<GreedyVsAll complete={complete} />)
    press(container, 'Greedy')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('BANK and BOND−0.0760')
    press(container, 'Check all 16')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('TECH and GOLD−0.0804')
  })

  it('step 5: the noise tax at 2 per cent completes, with the plan\'s numbers', () => {
    const complete = vi.fn()
    const { container } = render(<NoiseTax complete={complete} />)
    set(sliders(container)[0], 1)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 2)
    expect(complete).toHaveBeenCalledTimes(1)
    const said = container.querySelector('.qpc-levels').getAttribute('aria-label')
    expect(said).toContain('One round 1.15')
    expect(said).toContain('Two rounds 0.55')
    set(sliders(container)[0], 5)
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('One round 1.34, Two rounds 1.12')
  })

  it('step 7: stuck at 101, a restart from 000 walks to 011 and completes', () => {
    const complete = vi.fn()
    const { container } = render(<RestartWalk complete={complete} random={() => 0.1} />)
    press(container, 'Best single change')
    expect(container.textContent).toContain('At 101, score 4')
    expect(container.textContent).toContain('Stuck')
    press(container, 'Start somewhere new')
    expect(container.textContent).toContain('At 000, score 196')
    press(container, 'Best single change')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Best single change')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('At 011, score 0. Starts so far: 2.')
  })
})
