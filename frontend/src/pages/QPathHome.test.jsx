/**
 * @vitest-environment jsdom
 *
 * /path: the spine is drawn as its six units in order, every chapter sits
 * under its unit, the one open chapter carries the only filled button, a
 * chapter still to be written never links, and the specialisations follow
 * the spine with a link to the course each one leads to.
 */

import React from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QPathHome from './QPathHome.jsx'
import { QPATH_CHAPTERS, QPATH_UNITS, QPATH_TRACKS } from '../lib/qpathChapters.js'
import { COURSES } from '../lib/courses.js'

function draw() {
  return render(
    <MemoryRouter>
      <QPathHome />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('/path', () => {
  it('draws the units in order with every chapter under its own unit', () => {
    const { container } = draw()
    const units = [...container.querySelectorAll('.qph-unit')]
    expect(units.map((u) => u.querySelector('.qph-unit-title').textContent)).toEqual(QPATH_UNITS.map((u) => u.title))
    for (const [i, unit] of QPATH_UNITS.entries()) {
      const names = [...units[i].querySelectorAll('.qph-name')].map((n) => n.textContent)
      expect(names).toEqual(QPATH_CHAPTERS.filter((c) => c.unit === unit.id).map((c) => c.title))
    }
    expect(container.querySelectorAll('.qph-chapter').length).toBe(QPATH_CHAPTERS.length)
  })

  it('gives the first open chapter the only filled button and links no chapter still to come', () => {
    const { container } = draw()
    const filled = container.querySelectorAll('.qph-chapter .btn-primary')
    expect(filled.length).toBe(1)
    expect(filled[0].getAttribute('href')).toBe('/path/what-is-a-qubit')
    for (const row of container.querySelectorAll('.qph-chapter.is-soon')) {
      expect(row.querySelector('a')).toBeNull()
      expect(row.textContent).toContain('Coming soon')
    }
  })

  it('lists every specialisation after the spine with its chapters and the course it leads to', () => {
    const { container } = draw()
    const tracks = [...container.querySelectorAll('.qph-track')]
    expect(tracks.map((t) => t.querySelector('.qph-track-title').textContent)).toEqual(QPATH_TRACKS.map((t) => t.title))
    for (const [i, track] of QPATH_TRACKS.entries()) {
      const items = [...tracks[i].querySelectorAll('.qph-track-chapters li')].map((li) => li.textContent.replace(/^\d+/, ''))
      expect(items).toEqual(track.chapters.map((c) => c.title))
      const course = COURSES.find((c) => c.key === track.leadsTo)
      const link = tracks[i].querySelector(`.qph-meta a[href="/learn?course=${course.key}"]`)
      expect(link?.textContent).toBe(course.short)
    }
    const spine = [...container.querySelectorAll('.qph-unit')].at(-1)
    const after = container.querySelector('.qph-tracks')
    expect(spine.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
