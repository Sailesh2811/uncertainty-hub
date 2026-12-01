/**
 * @vitest-environment jsdom
 *
 * Q-Path machine-learning track, chapter 5, played through its figures the
 * way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhatIsHonestlyFaster'
import { ClaimSorter, ConcentrationLadder, NoisyKernel, RaceBoard } from './WhatIsHonestlyFasterWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { mulberry32 } from '../../../lib/qpathLearn'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])

describe('Q-Path machine learning, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('what-is-honestly-faster')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    expect(FINALE.text).toContain('Machine Learning')
  })

  it('the recap links to the Machine Learning course', () => {
    const recap = STEPS[STEPS.length - 1]
    const { container } = render(<MemoryRouter>{recap.render({ done: true, complete: () => {} })}</MemoryRouter>)
    const link = container.querySelector('a')
    expect(link.getAttribute('href')).toBe('/learn?course=qml')
    expect(link.textContent).toBe('Machine Learning')
  })

  it('step 1: all three races; classical wins blobs and rings, quantum wins ad hoc', () => {
    const complete = vi.fn()
    const { container } = render(<RaceBoard complete={complete} />)
    press(container, 'Race on Blobs')
    press(container, 'Race on Rings')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Race on Ad hoc')
    expect(complete).toHaveBeenCalledTimes(1)
    const said = container.querySelector('.qpc-race').getAttribute('aria-label')
    expect(said).toContain('Blobs: classical 100%')
    expect(said).toContain('Rings: classical 100%')
    expect(said).toContain('quantum 100%')
    expect(said).not.toContain('Blobs: classical 100%, quantum 100%')
  })

  it('step 3: all three shot counts; at 10000 every estimate is within 0.1', () => {
    const complete = vi.fn()
    const { container } = render(<NoisyKernel complete={complete} random={mulberry32(4)} />)
    press(container, '100 shots')
    press(container, '1000 shots')
    expect(complete).not.toHaveBeenCalled()
    press(container, '10000 shots')
    expect(complete).toHaveBeenCalledTimes(1)
    const furthest = Number(container.textContent.match(/the furthest is ([0-9.]+)/)[1])
    expect(furthest).toBeLessThan(0.1)
  })

  it('step 4: all five rows; the average falls as the features grow', () => {
    const complete = vi.fn()
    const { container } = render(<ConcentrationLadder complete={complete} random={mulberry32(3)} />)
    for (const n of [2, 3, 4, 5]) press(container, `${n} features`)
    expect(complete).not.toHaveBeenCalled()
    press(container, '6 features')
    expect(complete).toHaveBeenCalledTimes(1)
    const means = [...container.querySelectorAll('.qpc-twin-name')].map((p) => Number(p.textContent.match(/average ([0-9.]+)/)[1]))
    expect(means).toHaveLength(5)
    for (let i = 1; i < 5; i++) expect(means[i]).toBeLessThan(means[i - 1])
    expect(means[4]).toBeGreaterThan(0.7 * 2 ** -6)
  })

  it('step 6: a wrong sort is refused; all four right completes', () => {
    const complete = vi.fn()
    const { container } = render(<ClaimSorter complete={complete} />)
    press(container, 'Images: shown')
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeTruthy()
    press(container, 'Discrete logarithm: shown')
    press(container, 'Images: not shown')
    press(container, 'Cheaper: not shown')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Hard encodings: shown')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeNull()
  })
})
