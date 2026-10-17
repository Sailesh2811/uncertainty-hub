/**
 * @vitest-environment jsdom
 *
 * Mitigation bench and Trotter dynamics: the render path. The noise, the
 * Qiskit and Aer cross-checks and the reproduction are pinned in
 * lib/research/errorMitigation.test.js. `scale` shrinks the shots.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ErrorMitigationStudio from './ErrorMitigationStudio.jsx'
import TrotterIsingLab from './TrotterIsingLab.jsx'

vi.setConfig({ testTimeout: 60000 })
afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachText = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
// The first status region is the console's announcement of the lamp.
const lamp = () => screen.getAllByRole('status')[0].textContent
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent
const finished = (re = /Sweep complete/) => waitFor(() => expect(lamp()).toMatch(re), { timeout: 50000 })

describe('ErrorMitigationStudio', () => {
  const mount = () => render(<ErrorMitigationStudio scale={0.02} budgetMs={200} />)

  it('opens asking for the Kim et al. calibration', () => {
    mount()
    expect(readout()).toBe('·')
    expect(coachText()).toMatch(/1, 1\.2 and 1\.6/)
  })

  it('Reproduce runs the 12-qubit drive-angle sweep and logs it', async () => {
    mount()
    await click(coachButton('Reproduce Kim'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/n = 12, 1% per RZZ/)
    expect(meta()).toMatch(/PEC γ² = 11\.0/)
    await openModule('Results')
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(9)
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('the coach moves on to a wrongly learned model, and its button does that', async () => {
    mount()
    await click(coachButton('Reproduce Kim'))
    await finished()
    await click(coachButton('Rerun with the model 20% low'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/model 20% too low/)
    expect(coachText()).toMatch(/Trotter steps at 2%/)
  })

  it('a device change clears the result and keeps the log', async () => {
    render(<ErrorMitigationStudio scale={0.01} budgetMs={200} />)
    await click(screen.getByRole('button', { name: /Run sweep/ }))
    await finished()
    await click(screen.getByRole('button', { name: '2% per RZZ' }))
    expect(lamp()).toMatch(/No data/)
    await openModule('Results')
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('Stop keeps a partial run', async () => {
    render(<ErrorMitigationStudio budgetMs={5} />)
    await openModule('Sweep')
    await click(screen.getByRole('button', { name: /^Deep/ }))
    fireEvent.click(screen.getByRole('button', { name: /Run sweep/ }))
    expect(lamp()).toMatch(/Running/)
    fireEvent.click(screen.getByRole('button', { name: /Stop/ }))
    expect(lamp()).toMatch(/Stopped, partial/)
    await openModule('Results')
    expect(document.querySelector('.ftq-log li').textContent).toMatch(/partial/)
  })
})

describe('TrotterIsingLab', () => {
  it('shows the exact value, runs the noisy device and reports the light cone', async () => {
    render(<TrotterIsingLab budgetMs={200} />)
    expect(meta()).toMatch(/one ⟨Z⟩ depends on/)
    await click(coachButton('Run the noisy device'))
    await waitFor(() => expect(lamp()).toMatch(/Device run complete/), { timeout: 50000 })
    expect(meta()).toMatch(/noisy device/)
    await click(coachButton('Add a 0.1 rad coherent error'))
    expect(meta()).toMatch(/with ε = 0\.1 rad/)
  })
})
