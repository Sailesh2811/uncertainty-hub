/**
 * @vitest-environment jsdom
 *
 * Bell / CHSH lab: the render path. The physics is pinned in
 * lib/quantum/bell.test.js; this file covers what only shows up once the
 * component is mounted: the modules, the coach's one-click fixes, and stale
 * results being thrown away when the circuit changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import BellLab from './BellLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))

describe('BellLab', () => {
  it('opens on a Φ+ pair and never measures 01 or 10', async () => {
    const { container } = render(<BellLab />)
    expect(screen.getAllByText(/Bell state Φ\+/).length).toBeGreaterThan(0)
    await click(screen.getByRole('button', { name: /^Measure 1,024/ }))
    const bars = [...container.querySelectorAll('.qrng-bar-col')].map((el) => el.getAttribute('title'))
    expect(bars).toContain('01: 0 shots')
    expect(bars).toContain('10: 0 shots')
  })

  it('reports a separable state without the CNOT, and the coach switches it back on', async () => {
    render(<BellLab />)
    await click(screen.getByRole('button', { name: /CNOT: control q0, target q1 \(control\)/ }))
    expect(screen.getAllByText(/Separable/).length).toBeGreaterThan(0)
    await click(screen.getByRole('button', { name: /Switch on CNOT/ }))
    expect(screen.getAllByText(/Bell state Φ\+/).length).toBeGreaterThan(0)
  })

  it('throws away measured counts when a gate changes', async () => {
    render(<BellLab />)
    await click(screen.getByRole('button', { name: /^Measure 1,024/ }))
    expect(screen.queryByText(/No shots yet/)).toBeNull()
    await click(screen.getByRole('button', { name: /Bit flip on q1/ }))
    expect(screen.getByText(/No shots yet/)).toBeTruthy()
    expect(screen.getAllByText(/Bell state Ψ\+/).length).toBeGreaterThan(0)
  })

  it('beats the classical limit once the best angles are set', async () => {
    const { container } = render(<BellLab />)
    await openModule('CHSH game')
    await click(screen.getByRole('button', { name: /^Use the best angles$/ }))
    await click(screen.getByRole('button', { name: /^Play/ }))
    const S = Number(container.querySelector('.qrng-readout-value').textContent)
    expect(S).toBeGreaterThan(2.4)
    expect(screen.getByText(/No message was sent/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Try pre-agreed answers/ })).toBeTruthy()
  })

  it('gives the pre-agreed plan exactly 2', async () => {
    const { container } = render(<BellLab />)
    await openModule('CHSH game')
    await click(screen.getByText('Pre-agreed answers'))
    await click(screen.getByRole('button', { name: /^Play/ }))
    expect(container.querySelector('.qrng-readout-value').textContent).toBe('2.00')
  })
})
