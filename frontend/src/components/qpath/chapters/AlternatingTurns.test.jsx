/**
 * @vitest-environment jsdom
 *
 * Optimisation and finance, chapter 4, played through its figures the way
 * a reader would, holding `complete` to each step's own rule, the numbers
 * to lib/quantum/qaoa.js through the pattern-order bridge, and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './AlternatingTurns'
import { ColourSquare, LandscapeMap, MixTurn, ScoreTurn, TuneRun, TwoRounds } from './AlternatingTurnsWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { SQUARE_ANSWERS, answerChance, qaoaChances, scoreOf, squareScore } from '../../../lib/qpathOptimise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })

describe('Optimisation and finance, chapter 4', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('alternating-turns')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the bridge: the answers are 0101 and 1010, and the piles pins still hold', () => {
    expect(SQUARE_ANSWERS).toEqual(['0101', '1010'])
    expect(squareScore('0101')).toBe(0)
    expect(squareScore('0011')).toBe(2)
    expect(scoreOf('011')).toBe(0)
    expect(scoreOf('101')).toBe(4)
    expect(answerChance(qaoaChances([0], [0]))).toBeCloseTo(0.125, 9)
    expect(answerChance(qaoaChances([67.5], [22.5]))).toBeCloseTo(0.5313, 4)
  })

  it('step 1: alternating the colours scores 0 and completes', () => {
    const complete = vi.fn()
    const { container } = render(<ColourSquare complete={complete} />)
    press(container, 'Corner 2: 0. Press to flip.')
    expect(container.textContent).toContain('Colouring 0100, score 2')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Corner 4: 0. Press to flip.')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-lattice').getAttribute('aria-label')).toContain('0101: 0 of 4 sides')
  })

  it('step 3: the score turn moves the dials and not the chances, and completes at 67.5', () => {
    const complete = vi.fn()
    const { container } = render(<ScoreTurn complete={complete} />)
    set(sliders(container)[0], 22.5)
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('0101 6%')
    set(sliders(container)[0], 67.5)
    expect(complete).toHaveBeenCalledTimes(1)
    const dials = [...container.querySelectorAll('.qpc-phase-svg')].map((d) => d.getAttribute('aria-label'))
    expect(dials).toEqual(['The dial of 0000, at 0 degrees', 'The dial of 0001, at 270 degrees', 'The dial of 0101, at 180 degrees'])
    expect(container.querySelector('.qpc-levels').getAttribute('aria-label')).toContain('0000 6%')
  })

  it('step 4: the mixing turn lifts the answers past half near 22.5', () => {
    const complete = vi.fn()
    const { container } = render(<MixTurn complete={complete} gamma={67.5} />)
    set(sliders(container)[0], 15)
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('44.3 per cent')
    set(sliders(container)[0], 22.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('53.1 per cent')
  })

  it('step 5: the landscape completes at an average of 1.05 or less', () => {
    const complete = vi.fn()
    const { container } = render(<LandscapeMap complete={complete} />)
    const [g, b] = sliders(container)
    set(g, 67.5)
    expect(complete).not.toHaveBeenCalled()
    set(b, 22.5)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Average score: 1.00')
    expect(container.querySelector('.qpc-heatmap').getAttribute('aria-label')).toContain('at the chosen point')
  })

  it('step 7: the tuner takes 77 tries and draws its path', () => {
    const complete = vi.fn()
    const { container } = render(<TuneRun complete={complete} />)
    expect(container.querySelector('.qpc-heatmap-path')).toBeNull()
    press(container, 'Tune')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('After 77 tries: score turn 22.5°, mixing turn 67.5°, average score 1.00')
    expect(container.querySelector('.qpc-heatmap-path')).toBeTruthy()
  })

  it('step 8: one round is not enough, two rounds reach an answer every time', () => {
    const complete = vi.fn()
    const { container } = render(<TwoRounds complete={complete} />)
    press(container, 'One round')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('Chance of an answer: 53.1 per cent')
    press(container, 'Two rounds')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Chance of an answer: 100 per cent')
  })
})
