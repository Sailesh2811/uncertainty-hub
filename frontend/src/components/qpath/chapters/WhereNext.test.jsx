/**
 * @vitest-environment jsdom
 *
 * Chapter 24 of Q-Path, played through its steps the way a reader would,
 * holding the three questions to their answers, the map to the course
 * roster and the track doors to each track's first chapter, and the copy to
 * the plain-voice rule (no em or en dash).
 */

import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { STEPS, FINALE } from './WhereNext'
import { CourseMap, TrackDoors, UnitsDone } from './WhereNextWidgets'
import StepPlayer from '../player/StepPlayer'
import { QPATH_CHAPTERS, QPATH_TRACKS, QPATH_UNITS, chapterById } from '../../../lib/qpathChapters'
import { COURSES, courseTag } from '../../../lib/courses'
import { bestRounds, groverChance } from '../../../lib/qpathMany'

afterEach(cleanup)

const option = (c, text) => [...c.querySelectorAll('button.qpc-option')].find((b) => b.querySelector('span:not([aria-hidden])').textContent === text)
const inRouter = (node) => render(<MemoryRouter>{node}</MemoryRouter>)

describe('Q-Path chapter 24', () => {
  it('has well-formed steps with no em or en dash anywhere in the copy', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length)
    expect(STEPS.map((s) => s.id)).toEqual(['units', 'certain', 'order', 'rounds', 'map', 'tracks', 'recap'])
    for (const s of STEPS) {
      expect(s.title).toBeTruthy()
      expect(typeof s.render).toBe('function')
      if (!s.free) expect(s.task).toBeTruthy()
    }
    const chapter = chapterById('where-next')
    expect(chapter).not.toBeNull()
    const { container } = inRouter(<StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />)
    expect(container.textContent).not.toMatch(/[–—]/)
    expect(FINALE.text).not.toMatch(/[–—]/)
    for (const s of STEPS) {
      const { container: page } = inRouter(<>{s.body}{s.render({ complete: () => {}, done: false })}{s.after}</>)
      expect(page.textContent).not.toMatch(/[–—]/)
      cleanup()
    }
  })

  it('the finale counts the spine it closes', () => {
    expect(QPATH_CHAPTERS.length).toBe(24)
    expect(FINALE.text).toContain('Twenty-four chapters')
  })

  it('step 1: every unit is listed, struck as read', () => {
    const { container } = render(<UnitsDone />)
    const items = container.querySelectorAll('li.is-done')
    expect(items.length).toBe(QPATH_UNITS.length)
    for (const unit of QPATH_UNITS) expect(container.textContent).toContain(unit.title)
  })

  for (const [id, right, wrong] of [
    ['certain', 'Front or back', 'Up or down'],
    ['order', 'H on the first qubit, then CNOT', 'CNOT, then H on the first qubit'],
    ['rounds', String(bestRounds(3)), '8'],
  ]) {
    it(`step ${id}: a wrong pick does not complete it, the right one completes it once`, () => {
      const complete = vi.fn()
      const step = STEPS.find((s) => s.id === id)
      const { container } = render(step.render({ complete, done: false }))
      fireEvent.click(option(container, wrong))
      expect(complete).not.toHaveBeenCalled()
      fireEvent.click(option(container, right))
      expect(complete).toHaveBeenCalledTimes(1)
      fireEvent.click(option(container, right))
      expect(complete).toHaveBeenCalledTimes(1)
    })
  }

  it('the search question uses the module: two rounds for eight boxes, near 95 percent', () => {
    expect(bestRounds(3)).toBe(2)
    expect(groverChance(3, 0, 2)).toBeCloseTo(0.945, 2)
    const step = STEPS.find((s) => s.id === 'rounds')
    const { container } = render(step.render({ complete: () => {}, done: true }))
    expect(container.textContent).toContain('2 rounds bring the marked box to about 95 percent')
  })

  it('step 5: every unit links to real courses by their short name', () => {
    const { container } = inRouter(<CourseMap />)
    const sections = container.querySelectorAll('section')
    expect(sections.length).toBe(QPATH_UNITS.length)
    for (const section of sections) {
      const links = section.querySelectorAll('a')
      expect(links.length).toBeGreaterThan(0)
      for (const link of links) {
        const key = link.getAttribute('href').match(/^\/learn\?course=(.+)$/)[1]
        const course = COURSES.find((c) => c.key === key)
        expect(course, key).toBeTruthy()
        expect(link.textContent).toBe(courseTag(course))
      }
    }
  })

  it('step 6: one door per track, to its first chapter, naming its course', () => {
    const { container } = inRouter(<TrackDoors />)
    const doors = container.querySelectorAll('a.qpc-door')
    expect(doors.length).toBe(QPATH_TRACKS.length)
    QPATH_TRACKS.forEach((track, i) => {
      expect(doors[i].getAttribute('href')).toBe(`/explore/${track.chapters[0].id}`)
      expect(doors[i].textContent).toContain(track.title)
      expect(doors[i].textContent).toContain(courseTag(COURSES.find((c) => c.key === track.leadsTo)))
    })
  })
})
