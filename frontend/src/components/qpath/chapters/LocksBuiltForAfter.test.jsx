/**
 * @vitest-environment jsdom
 *
 * The cryptography track, chapter 5 of Q-Path, played through its figures
 * the way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './LocksBuiltForAfter'
import { ClosestPick, LatticeWalk, MatchStandards, RoundOff, SieveWork } from './LocksBuiltForAfterWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { COURSES } from '../../../lib/courses'
import { BAD, GOOD, TARGET, closest, dist, latticePoint, roundOff, sieveBits } from '../../../lib/qpathLattice'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const sliders = (c) => [...c.querySelectorAll('input[type="range"]')]
const set = (input, v) => fireEvent.change(input, { target: { value: String(v) } })
const point = (c, label) => c.querySelector(`[role="button"][aria-label="Lattice point ${label}"]`)

const FIRST = 'Steps along the first arrow'
const SECOND = 'Steps along the second arrow'

describe('Q-Path cryptography, chapter 5', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('locks-built-for-after')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the recap links to the course and prints its short name', () => {
    const crypto = COURSES.find((c) => c.key === 'crypto')
    const recap = STEPS.at(-1)
    const { container } = render(<MemoryRouter>{recap.render({ done: true, complete: () => {} })}</MemoryRouter>)
    const link = container.querySelector('a[href="/learn?course=crypto"]')
    expect(link).toBeTruthy()
    expect(link.textContent).toBe(crypto.short)
    expect(FINALE.text).toContain(crypto.short)
  })

  it('the pinned numbers', () => {
    expect(latticePoint(GOOD, 2, 2)).toEqual([4, 8])
    expect(latticePoint(BAD, -2, 2)).toEqual([4, 8])
    const best = closest(GOOD, TARGET)
    expect(best.point).toEqual([4, 8])
    expect(best.dist).toBeCloseTo(1, 9)
    expect(roundOff(GOOD, TARGET).point).toEqual([4, 8])
    expect(roundOff(BAD, TARGET).point).toEqual([9, 13])
    expect(dist(roundOff(BAD, TARGET).point, TARGET)).toBeCloseTo(7.81, 2)
    expect(sieveBits(500).classical).toBeCloseTo(146, 9)
    expect(sieveBits(500).quantum).toBeCloseTo(132.5, 9)
  })

  it('step 1: two steps along each short arrow reach (4, 8)', () => {
    const complete = vi.fn()
    const { container } = render(<LatticeWalk complete={complete} basis={GOOD} />)
    press(container, `${FIRST}: one more`)
    press(container, `${FIRST}: one more`)
    press(container, `${SECOND}: one more`)
    expect(complete).not.toHaveBeenCalled()
    press(container, `${SECOND}: one more`)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').textContent).toContain('(4, 8)')
  })

  it('step 2: a wrong point does not complete; the closest one does', () => {
    const complete = vi.fn()
    const { container } = render(<ClosestPick complete={complete} />)
    fireEvent.click(point(container, '(3, 1)'))
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeTruthy()
    fireEvent.keyDown(point(container, '(4, 8)'), { key: 'Enter' })
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-lat-pt.is-closest')).toBeTruthy()
  })

  it('step 3: the long arrows reach (4, 8) at minus two and plus two', () => {
    const complete = vi.fn()
    const { container } = render(<LatticeWalk complete={complete} basis={BAD} />)
    press(container, `${FIRST}: one fewer`)
    press(container, `${FIRST}: one fewer`)
    press(container, `${SECOND}: one more`)
    expect(complete).not.toHaveBeenCalled()
    press(container, `${SECOND}: one more`)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 4: both round-offs must run; short lands on (4, 8), long on (9, 13)', () => {
    const complete = vi.fn()
    const { container } = render(<RoundOff complete={complete} />)
    press(container, 'Round off with the short arrows')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Round off with the long arrows')
    expect(complete).toHaveBeenCalledTimes(1)
    const text = container.textContent
    expect(text).toContain('(4, 8)')
    expect(text).toContain('(9, 13)')
    expect(text).toContain('7.81')
  })

  it('step 6: 500 dimensions complete it', () => {
    const complete = vi.fn()
    const { container } = render(<SieveWork complete={complete} />)
    set(sliders(container)[0], 450)
    expect(complete).not.toHaveBeenCalled()
    set(sliders(container)[0], 500)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.qpc-readout').textContent).toContain('132.5')
  })

  it('step 8: all three standards matched completes it, a wrong match does not', () => {
    const complete = vi.fn()
    const { container } = render(<MatchStandards complete={complete} />)
    press(container, 'ML-KEM: Sign a message or a software update')
    expect(container.querySelector('.qpc-feedback.is-wrong')).toBeTruthy()
    press(container, 'ML-KEM: Agree a key over the internet')
    press(container, 'ML-DSA: Sign a message or a software update')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'SLH-DSA: A signature that rests on hashes alone, in case lattices fall')
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
