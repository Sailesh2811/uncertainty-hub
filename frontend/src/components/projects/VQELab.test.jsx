/**
 * @vitest-environment jsdom
 *
 * VQE H2 lab: the render path. The chemistry is pinned in
 * lib/quantum/h2Vqe.test.js; this file covers what only shows up once the
 * component is mounted: the modules, the coach's one-click actions, the
 * optimisers, the noise verdict, and stale runs being thrown away.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import VQELab from './VQELab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const energy = (container) => parseFloat(container.querySelector('.qrng-readout-value').textContent)
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const EXACT = -1.137270
const HF = -1.116684

describe('VQELab', () => {
  it('opens at equilibrium on the Hartree-Fock energy', async () => {
    const { container } = render(<VQELab />)
    expect(energy(container)).toBeCloseTo(HF, 5)
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/0\.741 Å/)
    // The Hamiltonian is computed, not typed: these are the code track's coefficients.
    expect(container.querySelector('.h2-hamiltonian').textContent.replace(/\s+/g, ' '))
      .toBe('H = -0.3287 I + -0.7880 Z + 0.1813 X')
  })

  it('descends from Hartree-Fock to the exact ground state', async () => {
    const { container } = render(<VQELab />)
    await click(coachButton('Run gradient descent'))
    expect(energy(container)).toBeCloseTo(EXACT, 6)
    expect(container.querySelector('.qrng-readout-meta').textContent).toMatch(/within chemical accuracy/)
  })

  it('runs SPSA on sampled energies and lands near the exact answer', async () => {
    const { container } = render(<VQELab />)
    await click(coachButton('Run gradient descent'))
    await click(coachButton('Run SPSA with 1,000 shots'))
    expect(Math.abs(energy(container) - EXACT)).toBeLessThan(5e-3)
    expect(container.querySelector('.vqe-chart-title').textContent).toMatch(/convergence/i)
  })

  it('shows the noise bias, which more shots cannot remove', async () => {
    const { container } = render(<VQELab />)
    await click(coachButton('Run gradient descent'))
    await click(coachButton('Run SPSA with 1,000 shots'))
    await click(coachButton('Use a noisy device'))
    expect(screen.getAllByText(/F = 0\.9/).length).toBeGreaterThan(0)
    expect(container.querySelector('.qrng-attack-verdict').textContent).toMatch(/Noise biases the answer up/)
    // The energy on a noisy device sits above the exact ground state.
    expect(energy(container)).toBeGreaterThan(EXACT + 1e-3)
  })

  it('throws runs away when the bond length changes, and the chemistry follows', async () => {
    const { container } = render(<VQELab />)
    await click(coachButton('Run gradient descent'))
    await openModule('Ansatz')
    expect(screen.getByText(/Last descent/)).toBeTruthy()
    await openModule('Molecule')
    const bond = screen.getByRole('slider', { name: /Bond length/ })
    await act(async () => { fireEvent.change(bond, { target: { value: '2' } }) })
    await openModule('Ansatz')
    expect(screen.queryByText(/Last descent/)).toBeNull()
    // Stretched bond: much more correlation energy than the 20.6 mHa at equilibrium.
    await openModule('Molecule')
    const correlation = parseFloat([...container.querySelectorAll('.lab-facts td')].pop().textContent)
    expect(correlation).toBeGreaterThan(100)
    expect(energy(container)).toBeGreaterThan(-0.95)
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<VQELab />)
    await openModule('Ansatz')
    expect(container.querySelector('.h2-circuits svg')).toBeTruthy()
    await openModule('Shots and noise')
    expect(container.querySelector('.lab-facts').textContent).toMatch(/Shots per energy/)
    await openModule('Molecule')
    expect(screen.getByText(/Orbital overlap S/)).toBeTruthy()
  })
})
