/**
 * @vitest-environment jsdom
 *
 * Phase estimation lab: the render path. The physics is pinned against Qiskit
 * and Aer in lib/quantum/qpeChemistry.test.js; this file covers what only
 * appears once the component is mounted: the modules, the coach walking the
 * student through precision, state preparation and noise, and results being
 * thrown away when the device changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import QPELab from './QPELab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach')
const coachButton = (name) => within(coach()).getByRole('button', { name: new RegExp(`^${name}`) })
const transport = (name) => within(document.querySelector('.qrng-transport')).getByRole('button', { name: new RegExp(name) })
const readout = (c) => c.querySelector('.qrng-readout-value').textContent
const meta = (c) => c.querySelector('.qrng-readout-meta').textContent
const lamps = (c) => c.querySelector('.qrng-lamps').textContent

describe('QPELab', () => {
  it('opens on H2 at equilibrium from Hartree-Fock, with no run yet', () => {
    const { container } = render(<QPELab />)
    expect(readout(container)).toBe('--')
    expect(lamps(container)).toMatch(/H₂ at 0\.74 Å/)
    expect(lamps(container)).toMatch(/Hartree-Fock input/)
    expect(meta(container)).toMatch(/exact -1\.13727 Ha/)
  })

  it('walks from a coarse estimate to chemical accuracy, then breaks the input state', async () => {
    const { container } = render(<QPELab />)
    await click(coachButton('Run 1,000 shots'))
    // Six counting qubits: the nearest bin reports -1.14992, 12.7 mHa off.
    expect(readout(container)).toBe('-1.1499')
    expect(meta(container)).toMatch(/off by 12\.7 mHa/)
    await click(coachButton('Use 10 counting qubits and run'))
    expect(meta(container)).toMatch(/off by 0\.7 mHa/)
    expect(container.querySelector('.qpc-good')).toBeTruthy()
    await click(coachButton('Stretch to 2.5 Å and run'))
    expect(lamps(container)).toMatch(/H₂ at 2\.50 Å/)
    // Only about 59% of the Hartree-Fock state is ground state out here.
    expect(coach().textContent).toMatch(/only 59% ground state/)
    await click(coachButton('Start from the exact ground state and run'))
    expect(lamps(container)).toMatch(/exact ground input/)
    await click(coachButton('Add 1% gate error and run'))
    expect(lamps(container)).toMatch(/1\.0% per CNOT/)
    expect(coach().textContent).toMatch(/on perfect gates/)
  })

  it('throws the run away when the molecule or the device changes', async () => {
    const { container } = render(<QPELab />)
    await click(transport('Run 1,000 shots'))
    expect(readout(container)).not.toBe('--')
    await openModule('Molecule')
    await click(screen.getByRole('button', { name: /^Exact ground state input$/ }))
    expect(readout(container)).toBe('--')
    await click(transport('Run 1,000 shots'))
    await openModule('Cost and noise')
    await click(screen.getByRole('button', { name: /U repeated, as a real molecule needs/ }))
    expect(readout(container)).toBe('--')
  })

  it('narrows the window until the excited state aliases, and offers the way back', async () => {
    const { container } = render(<QPELab />)
    await openModule('Molecule')
    fireEvent.change(screen.getByRole('slider', { name: 'Bond length' }), { target: { value: '0.5' } })
    await openModule('Precision')
    await click(screen.getByRole('button', { name: /^Half the window$/ }))
    expect(coach().textContent).toMatch(/wraps round/)
    expect(container.querySelector('.lab-facts .qpc-bad')).toBeTruthy()
    await click(coachButton('Go back to the safe window'))
    expect(coach().textContent).not.toMatch(/wraps round/)
  })

  it('counts the cost with and without the classical shortcut', async () => {
    const { container } = render(<QPELab />)
    await openModule('Cost and noise')
    const total = () => [...container.querySelectorAll('.lab-facts tr')].find((r) => /^Total/.test(r.textContent)).textContent
    // Six counting qubits: 6 controlled evolutions, 51 CNOTs, as Qiskit counts.
    expect(total()).toMatch(/51/)
    await click(screen.getByRole('button', { name: /U repeated, as a real molecule needs/ }))
    expect(total()).toMatch(/165/)
    expect(container.textContent).toMatch(/optimistic/)
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<QPELab />)
    await openModule('Precision')
    expect(container.querySelector('.qpc-circuit svg')).toBeTruthy()
    expect(container.textContent).toMatch(/Bits for chemical accuracy/)
    await openModule('Cost and noise')
    expect(container.textContent).toMatch(/Error per CNOT/)
    await openModule('Molecule')
    expect(screen.getByRole('slider', { name: 'Bond length' })).toBeTruthy()
  })
})
