/**
 * @vitest-environment jsdom
 *
 * Grover search lab: the render path. The physics is pinned in
 * lib/quantum/grover.test.js and groverSearch.test.js; this file covers what
 * only shows up once the component is mounted: oracle and diffuser as
 * separate steps, stale counts being thrown away, the coach's buttons doing
 * what they say, and the race module filling its table.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import GroverLab from './GroverLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const transport = (name) => screen.getAllByRole('button', { name }).find((b) => b.closest('.qrng-transport'))
const coachButton = (name) => screen.getAllByRole('button', { name }).find((b) => b.closest('.qrng-coach'))
const readout = (container) => container.querySelector('.qrng-readout-value').textContent

describe('GroverLab', () => {
  it('opens on an even superposition with fig marked', () => {
    const { container } = render(<GroverLab />)
    expect(readout(container)).toBe('12.5%')
    expect(screen.getByRole('button', { name: /fig/, pressed: true })).toBeTruthy()
  })

  it('shows the oracle changes no probability, and the diffuser lifts the target to 78.1%', async () => {
    const { container } = render(<GroverLab />)
    await click(transport(/Apply the oracle/))
    expect(readout(container)).toBe('12.5%')
    expect(container.querySelectorAll('.grover-bar.is-neg[style*="height: 35"]').length).toBe(1)
    await click(transport(/Apply the diffuser/))
    expect(readout(container)).toBe('78.1%')
    await click(transport(/Apply the oracle/))
    await click(transport(/Apply the diffuser/))
    expect(readout(container)).toBe('94.5%')
  })

  it('throws measured counts away when the circuit changes', async () => {
    const { container } = render(<GroverLab />)
    await click(transport(/^Measure/))
    expect(container.querySelector('.grover-col-labels small')).toBeTruthy()
    await click(transport(/Apply the oracle/))
    expect(container.querySelector('.grover-col-labels small')).toBeNull()
  })

  it('walks the coach to the peak, measures there, and back from an overshoot', async () => {
    const { container } = render(<GroverLab />)
    for (const name of [/Apply the oracle/, /Apply the diffuser/, /Apply the oracle/, /Apply the diffuser/]) {
      await click(coachButton(name))
    }
    expect(readout(container)).toBe('94.5%')
    await click(coachButton(/Measure 1,024 shots/))
    expect(screen.getByText(/came up in/)).toBeTruthy()
    await click(coachButton(/Apply the oracle/))
    await click(coachButton(/Apply the diffuser/))
    expect(readout(container)).toBe('33.0%')
    expect(screen.getByText(/Past the peak/)).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Amplify/ }).className).toContain('is-done')
    await click(coachButton(/Back to 2 iterations/))
    expect(readout(container)).toBe('94.5%')
  })

  it('starts again when a different item is marked', async () => {
    const { container } = render(<GroverLab />)
    await click(transport(/Apply the oracle/))
    await click(transport(/Apply the diffuser/))
    await click(screen.getByRole('button', { name: /grape/ }))
    expect(readout(container)).toBe('12.5%')
    expect(screen.getByText(/Inside the oracle for grape \|110⟩/)).toBeTruthy()
  })

  it('races at 8 items, then the coach races at 1,024 and Grover wins by far', async () => {
    const { container } = render(<GroverLab />)
    await openModule('Race')
    expect(readout(container)).toBe('--')
    await click(transport(/^Race 500 searches/))
    expect(container.querySelectorAll('.grover-table tbody tr').length).toBe(1)
    await click(coachButton(/Race at 1,024 items/))
    expect(container.querySelectorAll('.grover-table tbody tr').length).toBe(2)
    expect(parseFloat(readout(container))).toBeGreaterThan(12)
  })
})
