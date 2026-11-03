/**
 * @vitest-environment jsdom
 *
 * Chapter 20 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './ThreeCopiesVote'
import { FixByLights, FlipOne, HundredRounds, SendDownWire, SpreadArrow, VoteByHand } from './ThreeCopiesVoteWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { majorityErrorRate } from '../../../lib/qpathNoise'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

/** A small seeded generator, so the sampled figures are repeatable. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('Q-Path chapter 20', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('three-copies-vote')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    for (const s of STEPS) {
      const c = render(<MemoryRouter>{s.render({ done: false, complete: () => {} })}</MemoryRouter>).container
      expect(c.textContent).not.toMatch(/[–—]/)
      cleanup()
    }
    expect(STEPS.map((s) => s.id)).toEqual(['noisy-wire', 'three-copies', 'vote', 'spread', 'flip-one', 'lights', 'read-lights', 'hundred', 'two-flips', 'recap'])
  })

  it('step 2: the majority of three fails 2.8 per cent of the time at 10 per cent a copy', () => {
    expect(majorityErrorRate(0.1)).toBeCloseTo(0.028, 10)
    const step = STEPS.find((s) => s.id === 'three-copies')
    const c = render(step.render({ done: false, complete: () => {} })).container
    expect(c.textContent).toContain('About 2.8 per cent')
  })

  it('step 1: completes once twenty bits have been sent', () => {
    const complete = vi.fn()
    const { container } = render(<SendDownWire complete={complete} p={0.1} need={20} random={seeded(1)} />)
    press(container, 'Send ten')
    for (let i = 0; i < 9; i++) press(container, 'Send one')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Send one')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(counts(container)).toMatch(/out of 20$/)
    press(container, 'Send ten')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 3: five rounds named right by the majority complete the step, a wrong pick does not count', () => {
    const complete = vi.fn()
    const { container } = render(<VoteByHand complete={complete} need={5} random={seeded(2)} />)
    const copies = () => container.querySelector('.qpc-patterns').getAttribute('aria-label').split(': ')[1].split(', ').map(Number)
    const majority = () => (copies().reduce((s, b) => s + b, 0) >= 2 ? 1 : 0)
    press(container, `The message was ${1 - majority()}`)
    expect(container.textContent).toContain('Not this time.')
    for (let i = 0; i < 4; i++) press(container, `The message was ${majority()}`)
    expect(complete).not.toHaveBeenCalled()
    press(container, `The message was ${majority()}`)
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Rounds right: 5 of 5')
  })

  it('step 4: two CNOTs from the first qubit spread the arrow onto 000 and 111', () => {
    const complete = vi.fn()
    const { container } = render(<SpreadArrow complete={complete} angle={30} />)
    press(container, 'CNOT from the first qubit to the second')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'CNOT from the first qubit to the third')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Done.')
  })

  it('step 5: completes once each of the three qubits has been flipped', () => {
    const complete = vi.fn()
    const { container } = render(<FlipOne complete={complete} angle={30} />)
    press(container, 'Flip the first')
    press(container, 'Flip the first')
    press(container, 'Flip the second')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Flip the third')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('the third qubit disagrees with the others')
  })

  it('step 6: the lights name the flipped qubit, and only the right X completes the step', () => {
    const complete = vi.fn()
    const { container } = render(<FixByLights complete={complete} angle={30} random={() => 0.5} />)
    const lights = () => container.querySelector('.qpc-lights').getAttribute('aria-label')
    expect(lights()).toContain('A: first and second differ on, B: second and third differ on')
    expect(container.querySelector('.qpc-bars')).toBeNull()
    press(container, 'X on the first')
    expect(complete).not.toHaveBeenCalled()
    expect(container.textContent).toContain('point at the third qubit')
    press(container, 'X on the first')
    press(container, 'X on the second')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(lights()).toContain('A: first and second differ off, B: second and third differ off')
    expect(container.querySelector('.qpc-bars')).not.toBeNull()
    press(container, 'Flip another')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 8: the vote beats one copy over a hundred rounds, and both runs are needed', () => {
    const complete = vi.fn()
    const { container } = render(<HundredRounds complete={complete} p={0.1} rounds={100} random={seeded(5)} />)
    press(container, 'Run 100 without the vote')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Run 100 with the vote')
    expect(complete).toHaveBeenCalledTimes(1)
    const right = (i) => Number(/: (\d+) of right/.exec(counts(container, i))[1])
    expect(right(0)).toBeGreaterThan(80)
    expect(right(0)).toBeLessThan(98)
    expect(right(1)).toBeGreaterThan(91)
    expect(right(1)).toBeGreaterThan(right(0))
    expect(container.textContent).toContain('90.0 in 100 alone, 97.2 in 100 with the vote')
  })
})
