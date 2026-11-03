/**
 * @vitest-environment jsdom
 *
 * Chapter 21 of Q-Path, played through its figures the way a reader would,
 * holding `complete` to each step's own rule and the copy to the plain-voice
 * rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhereQubitsLive'
import { CompareTable, LabDoors, Platforms } from './WhereQubitsLiveWidgets'
import StepPlayer from '../player/StepPlayer'
import { chapterById } from '../../../lib/qpathChapters'
import { COMPARE_ROWS } from '../../../lib/platformCompare'

afterEach(cleanup)

const named = (c, start) => [...c.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(start))

describe('Q-Path chapter 21', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('where-qubits-live')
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
    expect(STEPS.map((s) => s.id)).toEqual(['three-pictures', 'cold-chip', 'ion-held', 'rydberg', 'compare', 'doors', 'recap'])
    expect(STEPS.find((s) => s.id === 'doors').free).toBe(true)
  })

  it('step 1: completes once all three pictures have been opened, each with three labelled parts', () => {
    const complete = vi.fn()
    const { container } = render(<Platforms complete={complete} />)
    const picture = () => container.querySelector('.qpc-picture').getAttribute('aria-label')
    expect(picture()).toMatch(/^Superconducting/)
    expect(picture().split('; ').length).toBe(3)
    fireEvent.click(named(container, 'Trapped ion'))
    fireEvent.click(named(container, 'Superconducting'))
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(named(container, 'Neutral atom'))
    expect(complete).toHaveBeenCalledTimes(1)
    expect(picture()).toMatch(/^Neutral atom/)
    expect(container.querySelector('.qpc-picture svg')).not.toBeNull()
    fireEvent.click(named(container, 'Trapped ion'))
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 2: the temperature in the question is the platform table, not a typed number', () => {
    const step = STEPS.find((s) => s.id === 'cold-chip')
    const c = render(step.render({ done: false, complete: () => {} })).container
    expect(c.textContent).toContain(COMPARE_ROWS.find((r) => r.id === 'temperature').sc.value)
  })

  it('step 5: the table is drawn from COMPARE_ROWS and the question completes only on the right answer', () => {
    const table = render(<CompareTable />).container
    for (const id of ['gate-time', 'coherence', 'counts', 'temperature']) {
      const row = COMPARE_ROWS.find((r) => r.id === id)
      expect(table.textContent).toContain(row.label)
      for (const p of ['sc', 'ion', 'atom']) expect(table.textContent).toContain(row[p].value)
    }
    cleanup()
    const complete = vi.fn()
    const step = STEPS.find((s) => s.id === 'compare')
    const c = render(step.render({ done: false, complete })).container
    fireEvent.click(named(c, 'ANeutral atoms are fastest'))
    expect(complete).not.toHaveBeenCalled()
    fireEvent.click(named(c, 'BSuperconducting chips are fastest'))
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('step 6: the doors are plain links to the three 3D labs, with the trailing slash', () => {
    const { container } = render(<LabDoors />)
    const links = [...container.querySelectorAll('a.qpc-door')].map((a) => a.getAttribute('href'))
    expect(links).toEqual(['/labs/superconducting/', '/labs/trapped-ion/', '/labs/neutral-atom/'])
  })
})
