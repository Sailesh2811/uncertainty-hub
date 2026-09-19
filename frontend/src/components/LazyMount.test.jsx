/**
 * @vitest-environment jsdom
 *
 * LazyMount exists so a heavy scene is not fetched until the reader nears it.
 * The failure worth pinning is the silent one: a wrapper the observer can
 * never see (an element with no box) would keep the fallback forever, and the
 * page would look fine except that the 3D figure never arrives.
 */

import React from 'react'
import { render, screen, act, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import LazyMount from './LazyMount.jsx'

let observers = []

class FakeObserver {
  constructor(callback, options) {
    this.callback = callback
    this.options = options
    this.targets = []
    this.disconnected = false
    observers.push(this)
  }
  observe(el) { this.targets.push(el) }
  disconnect() { this.disconnected = true }
  fire(isIntersecting) {
    act(() => this.callback(this.targets.map((target) => ({ target, isIntersecting }))))
  }
}

afterEach(() => {
  cleanup()
  observers = []
  vi.unstubAllGlobals()
})

const mount = () =>
  render(
    <LazyMount fallback={<div>placeholder</div>}>
      <div>scene</div>
    </LazyMount>,
  )

describe('LazyMount', () => {
  it('shows the fallback until the slot nears the viewport, then the content', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    mount()
    expect(screen.getByText('placeholder')).toBeTruthy()
    expect(screen.queryByText('scene')).toBeNull()

    const [io] = observers
    expect(io.options.rootMargin).toBe('600px 0px')
    // Observes a real element box, never a display: contents wrapper.
    expect(io.targets[0].style.display).not.toBe('contents')

    io.fire(false)
    expect(screen.queryByText('scene')).toBeNull()

    io.fire(true)
    expect(screen.getByText('scene')).toBeTruthy()
    expect(screen.queryByText('placeholder')).toBeNull()
    expect(io.disconnected).toBe(true)
  })

  it('mounts straight away where there is no IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    mount()
    expect(screen.getByText('scene')).toBeTruthy()
  })
})
