/**
 * @vitest-environment jsdom
 *
 * XEB bench and scrambling lab: the render path. The physics, the Qiskit and
 * Aer cross-checks and the reproduction bands are pinned in
 * lib/research/rcsXeb.test.js. `scale` shrinks the trajectory counts so a
 * sweep takes a fraction of a second here.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RCSXEBStudio from './RCSXEBStudio.jsx'
import PorterThomasLab from './PorterThomasLab.jsx'
import { xebCSV, fitExcess, zHaar } from '../../lib/research/xebBench.js'

vi.setConfig({ testTimeout: 30000 })
afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachText = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
// The first status region is the console's announcement of the lamp.
const lamp = () => screen.getAllByRole('status')[0].textContent
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent
const finished = () => waitFor(() => expect(lamp()).toMatch(/Sweep complete/), { timeout: 25000 })

describe('RCSXEBStudio', () => {
  const mount = () => render(<RCSXEBStudio scale={0.06} budgetMs={200} />)

  it('opens asking for the 2019 calibration, with the Sycamore extrapolation shown', () => {
    mount()
    expect(readout()).toBe('·')
    expect(coachText()).toMatch(/within 10 to 20%/)
    expect(meta()).toMatch(/model 0\.15%, measured 0\.224%/)
  })

  it('Reproduce runs the Sycamore depth sweep and logs it', async () => {
    mount()
    await click(coachButton('Reproduce the 2019 check'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/Sycamore 2019, Pauli errors/)
    expect(Number(readout())).toBeGreaterThan(0.5)
    expect(meta()).toMatch(/true fidelity/)
    await openModule('Results')
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(10)
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('the coach walks to the qubit sweep and then to white noise, each button doing what it says', async () => {
    mount()
    await click(coachButton('Reproduce the 2019 check'))
    await finished()
    await click(coachButton('Sweep 4 to 12 qubits'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/Noisier chip, Pauli errors/)
    expect(document.querySelector('.ftq-model-line').textContent).toMatch(/depth 16/)
    await click(coachButton('Rerun it with global white noise'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/white noise/)
    expect(coachText()).toMatch(/spoofer/)
  })

  it('a device change throws the result away and keeps the log', async () => {
    mount()
    await click(screen.getByRole('button', { name: /Reproduce paper/ }))
    await finished()
    await openModule('Device')
    await click(screen.getByRole('button', { name: 'Noisier chip' }))
    expect(lamp()).toMatch(/No data/)
    expect(readout()).toBe('·')
    await openModule('Results')
    expect(screen.getByText('#1')).toBeTruthy()
  })

  it('Stop keeps a partial run', async () => {
    render(<RCSXEBStudio scale={1} budgetMs={20} />)
    await openModule('Sweep')
    await click(screen.getByRole('button', { name: /^Deep/ }))
    fireEvent.click(screen.getByRole('button', { name: /Run sweep/ }))
    expect(lamp()).toMatch(/Running/)
    fireEvent.click(screen.getByRole('button', { name: /Stop/ }))
    expect(lamp()).toMatch(/Stopped, partial/)
    await openModule('Results')
    expect(document.querySelector('.ftq-log li').textContent).toMatch(/partial/)
  })

  it('every module opens from its tab', async () => {
    mount()
    await openModule('Sweep')
    expect(screen.getByText('What to sweep')).toBeTruthy()
    await openModule('Results')
    expect(screen.getByText('Run log')).toBeTruthy()
    await openModule('Device')
    expect(screen.getByText('The circuit')).toBeTruthy()
  })
})

describe('PorterThomasLab', () => {
  it('shows one shallow circuit far from Porter-Thomas, and the coach shows a deep one', async () => {
    render(<PorterThomasLab />)
    const shallow = Number(readout())
    expect(shallow).toBeGreaterThan(5) // n = 10, depth 2
    await click(coachButton('Show depth 24'))
    expect(Number(readout())).toBeLessThan(2.6)
    expect(meta()).toMatch(/bond dimension/)
  })

  it('Reproduce sweeps n = 4 to 12 and fits a rate per cycle', async () => {
    render(<PorterThomasLab budgetMs={200} />)
    await click(screen.getByRole('button', { name: /Reproduce paper/ }))
    await finished()
    expect(readout()).toMatch(/^×0\.[78]/)
    expect(meta()).toMatch(/n = 12: 5% of Haar at depth/)
    await openModule('Results')
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(5)
  })
})

describe('bench helpers', () => {
  it('the CSV carries settings and seed on every row', () => {
    const csv = xebCSV({ axis: 'depth', e1: 0.001, e2: 0.01, er: 0.02, model: 'pauli', seed: 4 },
      [{ x: 2, n: 8, depth: 2, trajectories: 10, shots: 80, xeb: 0.5, xebErr: 0.1, xebRaw: 0.6, fidelity: 0.4, fidelityErr: 0.05, predicted: 0.45, spoof: 0.2, spoofErr: 0.1, dropped: 1 }])
    const [head, row] = csv.split('\n')
    expect(head.split(',')).toHaveLength(20)
    expect(row.startsWith('depth,2,8,2,0.001,0.01,0.02,pauli,4,10,80,0.500000')).toBe(true)
  })

  it('the excess fit recovers a planted rate', () => {
    const rows = [2, 4, 6, 8, 10].map((d) => ({ n: 8, depth: d, excess: 3 * 0.8 ** d, zErr: 1e-4, Z: zHaar(8) + 3 * 0.8 ** d }))
    const f = fitExcess(rows, 8)
    expect(f.perCycle).toBeCloseTo(0.8, 10)
    expect(f.amp).toBeCloseTo(3, 10)
  })
})
