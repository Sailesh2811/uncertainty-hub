/**
 * @vitest-environment jsdom
 *
 * Barren-plateau lab: the render path. The physics is pinned in
 * lib/quantum/plateau.test.js; this file covers what only shows up once the
 * component is mounted: the coach walking the whole story, results that go
 * stale when the circuit changes, and each module opening from its tab.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import BarrenPlateauLab from './BarrenPlateauLab.jsx'
import { mulberry32 } from '../../lib/quantum/plateau.js'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const slide = async (label, value) => { await act(async () => { fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } }) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => document.querySelector('.qrng-readout-value').textContent
const mount = () => render(<BarrenPlateauLab rng={mulberry32(5)} />)

describe('BarrenPlateauLab', () => {
  it('opens unsampled, with eight landscape curves and the 2-design value', () => {
    const { container } = mount()
    expect(readout()).toBe('·')
    expect(container.querySelectorAll('.bp-curve')).toHaveLength(8)
    expect(container.querySelector('.qrng-readout-meta').textContent).toMatch(/2-design: 5\.21e-3/)
    expect(coachButton('Sample 200 circuits')).toBeTruthy()
  })

  it('walks the coach from one sample through both sweeps, small angles and hardware', async () => {
    const { container } = mount()
    await click(coachButton('Sample 200 circuits'))
    const v = parseFloat(readout())
    expect(v).toBeGreaterThan(0.003)
    expect(v).toBeLessThan(0.008)
    expect(coach()).toMatch(/against 5\.21e-3 for a 2-design at n = 6/)

    await click(coachButton('Sweep n from 2 to 8'))
    expect(screen.getByRole('tab', { name: /Sweeps/ }).getAttribute('aria-selected')).toBe('true')
    const halv = coach().match(/global variance halves ([\d.]+) times per qubit and the local ([\d.]+) times/)
    expect(Number(halv[1])).toBeGreaterThan(0.8)
    expect(Number(halv[2])).toBeLessThan(0.3)

    await click(coachButton('Sweep depth at n = 6'))
    expect(container.querySelectorAll('.bp-sweep tbody tr')).toHaveLength(6)
    expect(coach()).toMatch(/A local cost only helps while the circuit is shallow/)

    await click(coachButton('Sweep n with small angles'))
    expect(screen.getByRole('tab', { name: /Circuit/ }).textContent).toMatch(/small start/)
    expect(coach()).toMatch(/So a small start helps only a cost that is also local/)

    await click(coachButton('Measure with 1,000 shots'))
    expect(screen.getByRole('tab', { name: /Hardware/ }).getAttribute('aria-selected')).toBe('true')
    expect(coach()).toMatch(/With 1,000 shots per run the global gradient's sign comes out right in \d+%/)

    await click(coachButton('Add 1% CZ error'))
    expect(coach()).toMatch(/At 1\.0% CZ error the 60 CZ gates keep F = 0\.55 of the signal, so every gradient needs 1\/F² = 3\.3 times the shots/)
    expect(screen.getByRole('tab', { name: /Hardware/ }).className).toMatch(/is-done/)
  })

  it('changing the circuit throws away results it produced', async () => {
    mount()
    await click(coachButton('Sample 200 circuits'))
    expect(readout()).not.toBe('·')
    await slide('qubits', 4)
    expect(readout()).toBe('·')
    expect(screen.getByText(/2-design: 0\.0209/)).toBeTruthy()

    await openModule('Sweeps')
    await click(screen.getByRole('button', { name: /Sweep n = 2 to 8 at L = 12/ }))
    expect(screen.queryByText(/No sweep across qubits yet/)).toBeNull()
    await slide('layers', 3)
    expect(screen.getByText(/No sweep across qubits yet/)).toBeTruthy()
  })

  it('the circuit module shows the closed forms and the light cone', async () => {
    const { container } = mount()
    expect(screen.getByText('72 = n × L')).toBeTruthy()
    expect(screen.getByText(/60 CZ = L\(n − 1\)/)).toBeTruthy()
    expect(container.querySelectorAll('.bp-circuit-gate.is-target')).toHaveLength(1)
    await slide('layers', 2)
    expect(screen.getByText(/^2 of 6 qubits/)).toBeTruthy()
    await click(screen.getByRole('button', { name: /Local Z on q0/ }))
    expect(document.querySelector('.qrng-screen-label').textContent).toMatch(/local gradient/)
  })

  it('the hardware module extrapolates the shot bill and noise clears a stale measurement', async () => {
    mount()
    await openModule('Hardware')
    expect(screen.getAllByText('6.8e15')).toHaveLength(2)
    await click(screen.getByRole('button', { name: /^Measure 200 global gradients with 1,000 shots/ }))
    expect(screen.getByText(/Sign right, no noise/)).toBeTruthy()
    await slide('CZ error', 0.005)
    expect(screen.queryByText(/Sign right, no noise/)).toBeNull()
    expect(screen.getByText(/F = \(1 − ε\)\^60 = 0\.740/)).toBeTruthy()
  })
})
