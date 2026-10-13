/**
 * @vitest-environment jsdom
 *
 * Error mitigation lab: the render path. The physics is pinned in
 * lib/quantum/mitigation.test.js; this file covers what only shows up once the
 * component is mounted: the modules, the coach walking the whole story, stale
 * runs being thrown away, and analysis settings that keep the run.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ErrorMitigationLab from './ErrorMitigationLab.jsx'
import { mulberry32 } from '../../lib/quantum/mitigation.js'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readout = (container) => parseFloat(container.querySelector('.qrng-readout-value').textContent)
const coach = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const hint = () => document.querySelector('.mit-display .qrng-screen-hint').textContent
const mount = () => render(<ErrorMitigationLab rng={mulberry32(5)} />)

// The coach walk-through runs real noisy simulations; under the full suite's
// CPU load it can pass the 5 s default.
describe('ErrorMitigationLab', { timeout: 30_000 }, () => {
  it('opens on the noisy demo device with the raw value the code track prints', () => {
    const { container } = mount()
    expect(readout(container)).toBe(0.515)
    expect(screen.getByText('0.70711')).toBeTruthy()
    expect(coach()).toMatch(/off by −0\.192 from the ideal 0\.707/)
    expect(coachButton('Run 30,000 shots per method')).toBeTruthy()
  })

  it('walks the coach through readout, Richardson, T1 and depth', async () => {
    mount()
    await click(coachButton('Run 30,000 shots per method'))
    expect(hint()).toMatch(/^Raw 0\.5\d\d ±/)
    expect(coach()).toMatch(/\(1 − 2r\)² = 0\.884/)

    await click(coachButton('Divide out readout error'))
    expect(hint()).toMatch(/^Raw/) // analysis setting: the run survives
    expect(coach()).toMatch(/Linear ZNE is off by −0\.056/)

    await click(coachButton('Use Richardson'))
    expect(screen.getByRole('tab', { name: /Zero-noise/ }).getAttribute('aria-selected')).toBe('true')
    expect(coach()).toMatch(/ZNE \(Richardson\) would be off by −0\.008 and PEC by 0\.000/)

    await click(coachButton('Add T1 relaxation 2% per gate'))
    expect(hint()).toMatch(/^The vertical line/) // device change: the run is gone
    await click(coachButton('Run 30,000 shots per method'))
    expect(coach()).toMatch(/PEC is biased by \+0\.022/)
    expect(coach()).toMatch(/Exponential ZNE is off by −0\.034/)

    await click(coachButton('Set 10 layers'))
    expect(screen.getByText(/10 layers, 10 CNOTs/)).toBeTruthy()
    await click(coachButton('Run 30,000 shots per method'))
    expect(coach()).toMatch(/At 10 layers PEC needs γ² = 3\.48/)
  })

  it('the ideal device has nothing to mitigate, and the coach loads the demo back', async () => {
    const { container } = mount()
    await click(screen.getByRole('button', { name: /^Ideal/ }))
    expect(readout(container)).toBe(0.707)
    await click(coachButton('Load the noisy demo'))
    expect(readout(container)).toBe(0.515)
  })

  it('changing the folds clears the run; changing the fit does not', async () => {
    mount()
    await openModule('Zero-noise')
    await click(coachButton('Run 30,000 shots per method'))
    expect(screen.getByText(/10,000 shots per fold/)).toBeTruthy()
    await click(screen.getByRole('button', { name: 'Exponential' }))
    expect(hint()).toMatch(/^Raw/)
    await click(screen.getByRole('button', { name: 'λ = 7' }))
    expect(hint()).toMatch(/^The vertical line/)
    expect(screen.getByText(/λ = 7: 84 gates/)).toBeTruthy()
  })

  it('shows the Richardson weights and their amplification', async () => {
    mount()
    await openModule('Zero-noise')
    await click(screen.getByRole('button', { name: 'Richardson' }))
    expect(screen.getByText(/1\.875, -1\.250, 0\.375/)).toBeTruthy()
    expect(screen.getByText('× 2.28')).toBeTruthy()
  })

  it('the PEC module prices the circuit and draws the running estimate after a run', async () => {
    const { container } = mount()
    await openModule('Error cancellation')
    expect(screen.getByText(/= 1\.4539$/)).toBeTruthy()
    expect(screen.getByText(/2\.114 × the shots/)).toBeTruthy()
    expect(container.querySelector('.mit-trace')).toBeNull()
    await click(coachButton('Run 30,000 shots per method'))
    expect(container.querySelector('.mit-trace')).not.toBeNull()
    expect(screen.getByText(/6,000 circuits × 5 shots/)).toBeTruthy()
  })

  it('adding a layer clears the run and changes the ideal', async () => {
    const { container } = mount()
    await click(coachButton('Run 30,000 shots per method'))
    await click(screen.getByRole('button', { name: 'Add a layer' }))
    expect(hint()).toMatch(/^The vertical line/)
    expect(screen.getByText('7 layers')).toBeTruthy()
    expect(readout(container)).not.toBe(0.515)
  })
})
