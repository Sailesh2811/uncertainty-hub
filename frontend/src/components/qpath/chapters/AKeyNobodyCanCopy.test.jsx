/**
 * @vitest-environment jsdom
 *
 * The cryptography track, chapter 1 of Q-Path, played through its figures
 * the way a reader would, holding `complete` to each step's own rule and the
 * copy to the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE, survivors } from './AKeyNobodyCanCopy'
import { FourStates, OneTimePad, SendOne, Sift, SpotCheck } from './AKeyNobodyCanCopyWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { probZero, prepare } from '../../../lib/quantum/bb84'
import { seededRng } from '../../../lib/quantum/tomography'

afterEach(cleanup)

const buttons = (c, name) => [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === name)
const press = (c, name, i = 0) => fireEvent.click(buttons(c, name)[i])
const counts = (c, i = 0) => c.querySelectorAll('.qpc-counts')[i].getAttribute('aria-label')

describe('Q-Path cryptography, chapter 1', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('a-key-nobody-can-copy')
    const { container } = render(
      <MemoryRouter>
        <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
      </MemoryRouter>,
    )
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
  })

  it('the pinned numbers: a matched question is certain, a crossed one is a coin, 100 sent leaves about 33', () => {
    expect(probZero(prepare(0, 'X'), 'Z')).toBeCloseTo(0.5, 9)
    expect(probZero(prepare(0, 'X'), 'X')).toBeCloseTo(1, 9)
    expect(survivors(100)).toBe(33)
  })

  it('step 1: completes once a matched and a mismatched pair have both been asked', () => {
    const complete = vi.fn()
    const { container } = render(<FourStates complete={complete} />)
    press(container, 'Ask 20 copies') // |0> asked up or down: matched
    expect(counts(container)).toContain('20 zeros and 0 ones')
    press(container, 'Ask 20 copies')
    expect(complete).not.toHaveBeenCalled()
    press(container, '|+⟩')
    press(container, 'Ask 20 copies') // |+> asked up or down: crossed
    expect(complete).toHaveBeenCalledTimes(1)
    press(container, 'Front or back')
    press(container, 'Ask 20 copies')
    expect(counts(container)).toContain('20 zeros and 0 ones')
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: two matched and two crossed rows complete it', () => {
    const complete = vi.fn()
    const { container } = render(<SendOne complete={complete} />)
    press(container, 'Send the qubit')
    press(container, 'Send the qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Front or back', 1) // Bob switches question
    press(container, 'Send the qubit')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Send the qubit')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelectorAll('tbody tr').length).toBe(4)
    // the matched rows read Alice's bit exactly
    const rows = [...container.querySelectorAll('tbody tr')].slice(0, 2)
    for (const r of rows) expect(r.children[4].textContent).toBe(r.children[1].textContent)
  })

  it('step 4: sifting is three presses in order and the kept bits all agree', () => {
    const complete = vi.fn()
    const { container } = render(<Sift complete={complete} random={seededRng(4)} />)
    expect(buttons(container, 'Keep matches')[0].disabled).toBe(true)
    press(container, 'Send 20')
    press(container, 'Announce bases')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Keep matches')
    expect(complete).toHaveBeenCalledTimes(1)
    const text = container.querySelector('.qpc-readout').textContent
    const kept = Number(text.match(/Kept\s*(\d+)/)[1])
    expect(kept).toBeGreaterThan(3)
    expect(text).toContain(`${kept} of ${kept}`)
  })

  it('step 6: the check finds no disagreement with nobody on the line', () => {
    const complete = vi.fn()
    const { container } = render(<SpotCheck complete={complete} random={seededRng(6)} />)
    press(container, 'Send 60')
    expect(complete).not.toHaveBeenCalled()
    press(container, 'Compare a third out loud')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.textContent).toMatch(/Disagreements\s*0(?!\d)/)
  })

  it('step 7: unlock gives the message back, and only after locking', () => {
    const complete = vi.fn()
    const { container } = render(<OneTimePad complete={complete} />)
    expect(buttons(container, 'Unlock')[0].disabled).toBe(true)
    press(container, 'Lock')
    expect(complete).not.toHaveBeenCalled()
    expect(container.querySelector('[aria-label^="What travels in public"]').getAttribute('aria-label')).toContain('11111110')
    press(container, 'Unlock')
    expect(complete).toHaveBeenCalledTimes(1)
    expect(container.querySelector('[aria-label^="What Bob gets back"]').getAttribute('aria-label')).toContain('01001000')
  })
})
