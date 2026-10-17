/**
 * @vitest-environment jsdom
 *
 * qLDPC decoder bench and overhead lab: the render path. The decoders, the
 * ldpc cross-checks and the reproduction bands are pinned in
 * lib/research/qldpc.test.js. `scale` shrinks the shots per point.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import QLDPCStudio from './QLDPCStudio.jsx'
import OverheadLab from './OverheadLab.jsx'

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

describe('QLDPCStudio', () => {
  const mount = () => render(<QLDPCStudio scale={0.05} budgetMs={200} />)

  it('opens on the code, and the coach asks for the toric calibration', () => {
    mount()
    expect(readout()).toBe('·')
    expect(coachText()).toMatch(/9\.2%/)
    expect(document.querySelector('.qrng-stage-note').textContent).toMatch(/k = 12/)
  })

  it('paints an error, decodes it and names the result', async () => {
    mount()
    const qubits = document.querySelectorAll('.sc-qubit-g')
    expect(qubits).toHaveLength(72)
    await click(qubits[5])
    expect(document.querySelectorAll('.qldpc-check.is-lit')).toHaveLength(3)
    await click(screen.getByRole('button', { name: /^Decode/ }))
    expect(document.querySelector('.sc-verdict').textContent).toMatch(/Corrected/)
  })

  it('Reproduce runs the toric sweep, shows the published value and logs it', async () => {
    mount()
    await click(coachButton('Reproduce the toric threshold'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/Toric codes, BP\+OSD-0/)
    expect(meta()).toMatch(/published 9\.2%/)
    await openModule('Results')
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(12)
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('the coach moves on to BP alone, each button doing what it says', async () => {
    mount()
    await click(coachButton('Reproduce the toric threshold'))
    await finished()
    expect(coachText()).toMatch(/BP alone/)
    await click(coachButton('Rerun with BP only'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/BP only/)
    expect(coachText()).toMatch(/bivariate-bicycle/)
  })

  it('a setting change clears the result and keeps the log', async () => {
    mount()
    await click(screen.getByRole('button', { name: /Reproduce paper/ }))
    await finished()
    await openModule('Sweep')
    await click(screen.getByRole('button', { name: 'BP+OSD-CS' }))
    expect(lamp()).toMatch(/No data/)
    await openModule('Results')
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('Stop keeps a partial run, and MWPM is only offered for toric codes', async () => {
    render(<QLDPCStudio budgetMs={5} />)
    await openModule('Sweep')
    expect(screen.getByRole('button', { name: 'MWPM' }).disabled).toBe(true)
    await click(screen.getByRole('button', { name: /^Deep/ }))
    fireEvent.click(screen.getByRole('button', { name: /Run sweep/ }))
    expect(lamp()).toMatch(/Running/)
    fireEvent.click(screen.getByRole('button', { name: /Stop/ }))
    expect(lamp()).toMatch(/Stopped, partial/)
    await openModule('Results')
    expect(document.querySelector('.ftq-log li').textContent).toMatch(/partial/)
  })
})

describe('OverheadLab', () => {
  it('counts both sides and lets the coach move the surface distance', async () => {
    render(<OverheadLab />)
    expect(readout()).toBe('12.0×')
    expect(meta()).toMatch(/288 qubits/)
    expect(meta()).toMatch(/23\.9×, which is not like for like/)
    await click(coachButton('Set the surface code to d = 13'))
    expect(readout()).toBe(`${(12 * 337 / 288).toFixed(1)}×`)
  })

  it('compares three decoders on shared errors', async () => {
    render(<OverheadLab budgetMs={200} />)
    await click(screen.getByRole('button', { name: /^Compare decoders/ }))
    await finished(/Comparison complete/)
    const rows = document.querySelectorAll('.qldpc-cost tbody tr')
    expect(rows).toHaveLength(3)
    expect(rows[0].textContent).toMatch(/BP only/)
  })
})
