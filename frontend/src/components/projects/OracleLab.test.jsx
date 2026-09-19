/**
 * @vitest-environment jsdom
 *
 * Oracle lab (Deutsch–Jozsa / Bernstein–Vazirani): the render path. The
 * physics is pinned in lib/quantum/oracles.test.js; this file covers what only
 * shows up once the component is mounted: the kickback plot following the
 * truth table, one query giving the right verdict, stale results being thrown
 * away, the hidden oracle not leaking, and the classical module's counts.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import OracleLab from './OracleLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const inPanel = (sel, name) => screen.getAllByRole('button', { name }).find((b) => b.closest(sel))
const transport = (name) => inPanel('.qrng-transport', name)
const coachButton = (name) => inPanel('.qrng-coach', name)
const readout = (container) => container.querySelector('.qrng-readout-value').textContent

describe('OracleLab', () => {
  it('opens on a balanced first-bit oracle with four negative amplitudes', () => {
    const { container } = render(<OracleLab />)
    expect(readout(container)).toBe('Balanced')
    expect(container.querySelectorAll('.grover-bar.is-neg[style*="height: 35"]').length).toBe(4)
  })

  it('follows the truth table: flipping one output breaks the promise', async () => {
    const { container } = render(<OracleLab />)
    await click(screen.getByRole('button', { name: 'f(000) = 0' }))
    expect(readout(container)).toBe('Neither')
    await click(coachButton(/Make it balanced/))
    expect(readout(container)).toBe('Balanced')
  })

  it('reads 100 for the first-bit function and 000 for a constant one', async () => {
    const { container } = render(<OracleLab />)
    await openModule('Quantum query')
    await click(transport(/Run 1 query/))
    expect(readout(container)).toBe('100')
    expect(screen.getByText(/Not all zeros: balanced/)).toBeTruthy()
    await click(coachButton(/Use constant 0/))
    expect(readout(container)).toBe('--') // the old shot was thrown away
    await click(transport(/Run 1 query/))
    expect(readout(container)).toBe('000')
    expect(screen.getByText(/All zeros: constant/)).toBeTruthy()
  })

  it('hides a mystery oracle until it is revealed', async () => {
    const { container } = render(<OracleLab />)
    await click(transport(/Mystery oracle/))
    expect(readout(container)).toBe('Hidden')
    expect(screen.getByRole('status').textContent).toMatch(/Hidden oracle/)
    expect(screen.getAllByRole('button', { name: /^f\(\d+\) = \?$/ }).length).toBe(8)
    await openModule('Quantum query')
    expect(screen.getByText(/P\(all zeros\) = \?/)).toBeTruthy()
    await click(transport(/Run 1 query/))
    await click(coachButton(/Reveal the oracle/))
    expect(screen.getByRole('status').textContent).not.toMatch(/Hidden/)
  })

  it('needs 5 classical queries to call a 3-bit constant function constant, and 3 to find s', async () => {
    const { container } = render(<OracleLab />)
    await click(screen.getByRole('button', { name: 'Constant 0' }))
    await openModule('Classical')
    await click(transport(/Query until certain/))
    expect(readout(container)).toBe('5')
    expect(screen.getByText(/Certain: constant/)).toBeTruthy()
    await click(coachButton(/Ask for the secret s instead/))
    expect(readout(container)).toBe('0')
    await click(transport(/Query until certain/))
    expect(readout(container)).toBe('3')
    expect(screen.getAllByText(/s = 000/).length).toBeGreaterThan(0)
    expect(screen.getByRole('tab', { name: /Classical/ }).className).toContain('is-done')
  })
})
