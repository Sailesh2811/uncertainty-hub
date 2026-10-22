/**
 * @vitest-environment jsdom
 *
 * The surface code lattices are one keyboard widget each: one tab stop, the
 * arrow keys move between data qubits, Enter or Space does what a click does.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import SurfaceLattice from './SurfaceLattice.jsx'
import SurfaceSyndrome from './SurfaceSyndrome.jsx'

const qubitButtons = () => screen.getAllByRole('button').filter((b) => /Data qubit/.test(b.getAttribute('aria-label')))
const tabStops = () => qubitButtons().filter((b) => b.getAttribute('tabindex') === '0')

describe('roving tabindex on the surface code lattices', () => {
  it('gives the lattice one tab stop and moves it with the arrow keys', () => {
    const { unmount } = render(<SurfaceLattice />)
    expect(qubitButtons()).toHaveLength(9)
    expect(tabStops()).toHaveLength(1)
    expect(tabStops()[0].getAttribute('aria-label')).toBe('Data qubit q4')

    fireEvent.keyDown(tabStops()[0], { key: 'ArrowRight' })
    expect(tabStops()).toHaveLength(1)
    expect(tabStops()[0].getAttribute('aria-label')).toBe('Data qubit q5')
    expect(document.activeElement).toBe(tabStops()[0])

    // The right edge stops rather than wrapping onto the next row.
    fireEvent.keyDown(tabStops()[0], { key: 'ArrowRight' })
    expect(tabStops()[0].getAttribute('aria-label')).toBe('Data qubit q5')

    fireEvent.keyDown(tabStops()[0], { key: 'ArrowDown' })
    expect(tabStops()[0].getAttribute('aria-label')).toBe('Data qubit q8')

    fireEvent.keyDown(tabStops()[0], { key: 'Enter' })
    expect(tabStops()[0].getAttribute('aria-pressed')).toBe('true')
    expect(qubitButtons().filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    unmount()
  })

  it('plants and removes an error from the keyboard on the syndrome lattice', () => {
    const { unmount } = render(<SurfaceSyndrome />)
    expect(tabStops()).toHaveLength(1)
    fireEvent.keyDown(tabStops()[0], { key: 'Home' })
    const corner = tabStops()[0]
    expect(corner.getAttribute('aria-label')).toBe('Data qubit 0')
    fireEvent.keyDown(corner, { key: ' ' })
    expect(tabStops()[0].getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(tabStops()[0], { key: ' ' })
    expect(tabStops()[0].getAttribute('aria-pressed')).toBe('false')
    unmount()
  })
})
