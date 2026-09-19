/**
 * @vitest-environment jsdom
 *
 * Teleportation lab: the render path. The physics is pinned in
 * lib/quantum/teleportation.test.js; this file covers what only shows up once
 * the component is mounted: the modules, the coach's one-click actions, the
 * correction switches, and stale results being thrown away.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TeleportLab from './TeleportLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readout = (container) => container.querySelector('.qrng-readout-value')?.textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })

describe('TeleportLab', () => {
  it('opens on the code track state and points to the Teleport module', async () => {
    render(<TeleportLab />)
    expect(screen.getByText('0.878|0⟩ + 0.479|1⟩')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Open Teleport/ })).toBeTruthy()
  })

  it('passes every check with both corrections on', async () => {
    const { container } = render(<TeleportLab />)
    await click(screen.getByRole('button', { name: /^Teleport 1,024×/ }))
    expect(readout(container)).toBe('100.0%')
    expect(screen.getByText(/Nothing arrived before the bits/)).toBeTruthy()
    // The coach's next action is to switch Z off, and the button does that.
    await click(coachButton('Switch off Z'))
    expect(screen.getByRole('button', { name: /^Z correction/ }).getAttribute('aria-pressed')).toBe('false')
    expect(readout(container)).toBe('--')
  })

  it('fails on the m0 = 1 runs with Z off, and the coach switches it back on', async () => {
    const { container } = render(<TeleportLab />)
    await openModule('Teleport')
    await click(screen.getByRole('button', { name: /^Z correction/ }))
    await click(coachButton('Teleport 1,024×'))
    const rate = parseFloat(readout(container))
    // θ = 1 rad: the failing half passes with probability cos²(1) ≈ 0.29.
    expect(rate).toBeLessThan(80)
    expect(screen.getByText(/Alice read 10 or 11/)).toBeTruthy()
    const bad = [...container.querySelectorAll('.qrng-bar-col.tele-bad .qrng-bar-label')].map((el) => el.textContent)
    expect(bad).toEqual(['10', '11'])
    await click(coachButton('Switch on Z'))
    expect(screen.getByRole('button', { name: /^Z correction/ }).getAttribute('aria-pressed')).toBe('true')
    expect(readout(container)).toBe('--')
  })

  it('says so honestly when a switched-off X had nothing to fix', async () => {
    render(<TeleportLab />)
    await click(screen.getByRole('button', { name: '|+⟩' }))
    await openModule('Teleport')
    await click(screen.getByRole('button', { name: /^X correction/ }))
    await click(coachButton('Teleport 1,024×'))
    expect(screen.getByText(/Bob still passed every check/)).toBeTruthy()
  })

  it('follows one run with a fidelity of 1 and three Bloch cards', async () => {
    const { container } = render(<TeleportLab />)
    await openModule('Teleport')
    await click(coachButton('Teleport once'))
    expect(screen.getByText('Fidelity 1.000')).toBeTruthy()
    expect(container.querySelectorAll('.tele-bloch-grid .tele-bloch').length).toBe(3)
  })

  it('throws away results when the state changes', async () => {
    const { container } = render(<TeleportLab />)
    await click(screen.getByRole('button', { name: /^Teleport 1,024×/ }))
    expect(readout(container)).toBe('100.0%')
    await openModule('Pick the state')
    await click(screen.getByRole('button', { name: '|+i⟩' }))
    await openModule('Teleport')
    expect(readout(container)).toBe('--')
  })

  it('warns that a basis state tests nothing, and the coach picks a random one', async () => {
    render(<TeleportLab />)
    await click(screen.getByRole('button', { name: '|0⟩' }))
    expect(screen.getByText(/One ordinary bit could carry it/)).toBeTruthy()
    await click(coachButton('Use a random state'))
    expect(screen.queryByText(/One ordinary bit could carry it/)).toBeNull()
  })
})
