/**
 * @vitest-environment jsdom
 *
 * /explore as one roadmap: the hero with the Continue card, the route bar
 * (every unit and the fork), the spine (a station per unit with its chapters
 * branching off), then the fork: six signposts, and the path the reader
 * picks carries the same road on below them.
 */

import React from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QPathHome from './QPathHome.jsx'
import { QPATH_CHAPTERS, QPATH_UNITS, QPATH_TRACKS, chaptersInUnit } from '../lib/qpathChapters.js'
import { COURSES } from '../lib/courses.js'

function draw() {
  return render(
    <MemoryRouter>
      <QPathHome />
    </MemoryRouter>,
  )
}

const KEY = 'qcb-qpath-chapters'
function seed(done, extra = {}) {
  const all = { ...extra }
  for (const id of done) all[id] = { step: 0, done: true }
  window.localStorage.setItem(KEY, JSON.stringify(all))
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/explore', () => {
  it('has no mascot, and opens on the qubit arrow and the what-next band', () => {
    const { container, queryByRole } = draw()
    expect(queryByRole('img', { name: /eagle/i })).toBeNull()
    expect(container.querySelector('.qe, .qph-bubble')).toBeNull()
    expect(container.querySelector('.qph-hero .qph-figure')).not.toBeNull()
    expect(container.querySelector('.qph-hero .qph-next')).not.toBeNull()
  })

  it('draws every unit as a station, in order, with its chapters linked in order', () => {
    const { container } = draw()
    const stations = [...container.querySelectorAll('.qph-station')]
    const titleOf = (s) => [...s.querySelector('.qph-station-title').childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')
    expect(stations.map(titleOf)).toEqual(QPATH_UNITS.map((u) => u.title))
    expect(stations.map((s) => s.querySelector('.qph-station-unit').textContent)).toEqual(QPATH_UNITS.map((u) => `Unit ${u.number}`))
    for (const [i, unit] of QPATH_UNITS.entries()) {
      expect([...stations[i].querySelectorAll('.qph-name')].map((n) => n.textContent)).toEqual(chaptersInUnit(unit.id).map((c) => c.title))
    }
    const hrefs = [...container.querySelectorAll('.qph-map .qph-card')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(QPATH_CHAPTERS.map((c) => `/explore/${c.id}`))
  })

  it('branches the chapters off the road left and right in turn', () => {
    const { container } = draw()
    const sides = [...container.querySelectorAll('.qph-stop')].map((s) => (s.classList.contains('is-left') ? 'L' : 'R'))
    expect(sides.slice(0, 4)).toEqual(['L', 'R', 'L', 'R'])
  })

  it('lists every unit and the fork in the route bar, each a jump to its station', () => {
    const { container } = draw()
    const links = [...container.querySelectorAll('.qph-route a')]
    expect(links.length).toBe(QPATH_UNITS.length + 1)
    for (const a of links) {
      const id = a.getAttribute('href').slice(1)
      expect(container.querySelector(`#${id}`)).not.toBeNull()
    }
  })

  it('gives a new reader one filled button, in the what-next band, on chapter 1', () => {
    const { container } = draw()
    expect(container.querySelectorAll('.btn-primary').length).toBe(0)
    const filled = container.querySelectorAll('.qph-next-go')
    expect(filled.length).toBe(1)
    expect(filled[0].closest('.qph-next')).not.toBeNull()
    expect(filled[0].getAttribute('href')).toBe(`/explore/${QPATH_CHAPTERS[0].id}`)
    expect(filled[0].textContent).toBe('Start chapter 1')
    expect(container.querySelector('.qph-progress')).toBeNull()
    expect(container.querySelector('.qph-stop.is-next .qph-name').textContent).toBe(QPATH_CHAPTERS[0].title)
    expect(container.querySelector('.qph-station.is-first').classList.contains('is-reached')).toBe(true)
  })

  it('resumes the chapter in progress and lights the road up to it', () => {
    const unit1 = chaptersInUnit(QPATH_UNITS[0].id)
    const next = QPATH_CHAPTERS[unit1.length]
    seed(unit1.map((c) => c.id), { [next.id]: { step: 3 } })
    const { container } = draw()
    const band = container.querySelector('.qph-next')
    expect(band.querySelector('.qph-next-title').textContent).toBe(next.title)
    expect(band.querySelector('.qph-next-go').textContent).toBe('Resume')
    expect(band.textContent).toContain('stopped on step 4')
    // The road is lit through every done stop and up to the current one.
    expect(container.querySelectorAll('.qph-seg-stop[data-lit="full"]').length).toBe(unit1.length)
    expect(container.querySelector('.qph-stop.is-next .qph-seg-stop').getAttribute('data-lit')).toBe('half')
    expect(container.querySelector('.qph-meter').getAttribute('aria-valuenow')).toBe(String(unit1.length))
    expect(container.querySelectorAll('.qph-stop.is-done').length).toBe(unit1.length)
    expect(container.querySelector('.qph-stop.is-next .qph-name').textContent).toBe(next.title)
    const stations = container.querySelectorAll('.qph-station')
    expect(stations[0].classList.contains('is-done')).toBe(true)
    expect(stations[1].classList.contains('is-reached')).toBe(true)
    expect(stations[2].classList.contains('is-reached')).toBe(false)
    expect(container.querySelector('.qph-route-stop.is-done')).not.toBeNull()
  })

  it('forks into six signposts and no road until one is picked', () => {
    const { container } = draw()
    const signs = [...container.querySelectorAll('.qph-fork .qph-sign')]
    expect(signs.map((b) => b.querySelector('.qph-sign-title').textContent)).toEqual(QPATH_TRACKS.map((t) => t.title))
    expect(signs.every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true)
    expect(container.querySelector('.qph-path')).toBeNull()
    expect(container.querySelector('.qph-fork-hint')).not.toBeNull()
    expect(container.querySelector('.qph-fork').classList.contains('has-path')).toBe(false)
  })

  it('opens the picked path as a station on the same road, and remembers it', () => {
    const { container } = draw()
    const track = QPATH_TRACKS[2]
    fireEvent.click(container.querySelectorAll('.qph-fork .qph-sign')[2])
    const sign = container.querySelectorAll('.qph-fork .qph-sign')[2]
    expect(sign.getAttribute('aria-pressed')).toBe('true')
    expect(sign.classList.contains('is-chosen')).toBe(true)
    expect(container.querySelectorAll('.qph-sign[aria-pressed="true"]').length).toBe(1)
    expect(container.querySelector('.qph-fork').classList.contains('has-path')).toBe(true)
    const path = container.querySelector('.qph-path')
    expect(path).not.toBeNull()
    expect(path.querySelector('.qph-station-unit').textContent).toBe('Your path')
    // The same stop and card as a unit chapter, branching left and right.
    const stops = [...path.querySelectorAll('.qph-stop')]
    expect(stops.map((s) => s.querySelector('.qph-name').textContent)).toEqual(track.chapters.map((c) => c.title))
    expect(stops.map((s) => s.querySelector('.qph-card').getAttribute('href'))).toEqual(track.chapters.map((c) => `/explore/${c.id}`))
    expect(stops.map((s) => (s.classList.contains('is-left') ? 'L' : 'R'))).toEqual(['L', 'R', 'L', 'R', 'L'])
    const course = COURSES.find((c) => c.key === track.leadsTo)
    expect(path.querySelector(`.qph-path-end a[href="/learn?course=${course.key}"] .qph-path-end-name`)?.textContent).toBe(course.short)
    expect(container.querySelector('.qph-route-stop.is-fork .qph-route-count').textContent).toBe(track.title)
    expect(container.querySelector('.qph-fork-hint')).toBeNull()
    // Only one path is open at a time: picking another swaps it.
    fireEvent.click(container.querySelectorAll('.qph-fork .qph-sign')[0])
    expect(container.querySelectorAll('.qph-path').length).toBe(1)
    expect(container.querySelector('.qph-path .qph-station-title').textContent).toContain(QPATH_TRACKS[0].title)
    expect(window.localStorage.getItem('qcb-qpath-path')).toBe(QPATH_TRACKS[0].id)
    // Units are still the only stations on the spine.
    expect(container.querySelectorAll('.qph-station').length).toBe(QPATH_UNITS.length)
  })

  it('draws a remembered path on load, and lets a begun path stand in for a pick', () => {
    window.localStorage.setItem('qcb-qpath-path', QPATH_TRACKS[4].id)
    const a = draw()
    expect(a.container.querySelector('.qph-path .qph-station-title').textContent).toContain(QPATH_TRACKS[4].title)
    cleanup()
    window.localStorage.clear()

    const track = QPATH_TRACKS[1]
    seed(QPATH_CHAPTERS.map((c) => c.id), { [track.chapters[0].id]: { step: 2 } })
    const b = draw()
    expect(b.container.querySelector('.qph-path .qph-station-title').textContent).toContain(track.title)
    expect(b.container.querySelector('.qph-sign.is-started').getAttribute('aria-pressed')).toBe('true')
    // The band resumes that path's chapter, and the path's road is lit up to it.
    expect(b.container.querySelector('.qph-next .qph-next-title').textContent).toBe(track.chapters[0].title)
    expect(b.container.querySelector('.qph-next .qph-next-go').textContent).toBe('Resume')
    expect(b.container.querySelector('.qph-path .qph-stop.is-next .qph-name').textContent).toBe(track.chapters[0].title)
    expect(b.container.querySelector('.qph-path.is-reached')).not.toBeNull()
  })

  it('says the path is done once its five chapters are, and offers another', () => {
    const track = QPATH_TRACKS[3]
    seed([...QPATH_CHAPTERS, ...track.chapters].map((c) => c.id))
    const { container } = draw()
    expect(container.querySelector('.qph-path.is-done')).not.toBeNull()
    expect(container.querySelector('.qph-sign.is-done').getAttribute('aria-pressed')).toBe('true')
    expect(container.querySelector('.qph-next .qph-next-title').textContent).toBe('Path done')
    expect(container.querySelector('.qph-next .qph-next-go').textContent).toBe('Pick another path')
  })

  it('lights the fork and points at the paths once the core road is done', () => {
    seed(QPATH_CHAPTERS.map((c) => c.id))
    const { container } = draw()
    expect(container.querySelector('.qph-fork.is-reached')).not.toBeNull()
    expect(container.querySelector('.qph-next .qph-next-go').textContent).toBe('See the paths')
    expect(container.querySelector('.qph-fork-head .qph-seg-in').getAttribute('data-lit')).toBe('full')
    expect(container.querySelectorAll('.qph-route-stop.is-done').length).toBe(QPATH_UNITS.length + 1)
  })
})
