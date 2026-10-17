/**
 * @vitest-environment jsdom
 *
 * Threshold bench: the render path. The physics and the reproduction are
 * pinned in lib/research/surfaceCode.test.js; this covers the instrument:
 * Reproduce sets the paper's setup and runs it, a settings change throws the
 * result away but keeps the log, Stop leaves a partial run, a log entry can
 * be restored, the export carries settings and seed, and every module opens.
 * shotScale shrinks every sweep so a run takes milliseconds.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 20000 })
import SurfaceCodeStudio from './SurfaceCodeStudio.jsx'
import { sweepCSV, gridFor, lambdasOf } from '../../lib/research/thresholdBench.js'
import { mulberry32 } from '../../lib/research/surfaceCode.js'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachText = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
// The first status region is the console's announcement of the lamp.
const lamp = () => screen.getAllByRole('status')[0].textContent
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent
const mount = (props = {}) => render(<SurfaceCodeStudio rng={mulberry32(5)} shotScale={0.02} budgetMs={200} {...props} />)
const finished = () => waitFor(() => expect(lamp()).toMatch(/Sweep complete/), { timeout: 8000 })

describe('SurfaceCodeStudio', () => {
  it('opens with no data and asks for a calibration first', () => {
    mount()
    expect(readout()).toBe('·')
    expect(lamp()).toMatch(/No data/)
    expect(coachText()).toMatch(/10\.3%/)
    expect(coachButton('Reproduce the paper')).toBeTruthy()
  })

  it('Reproduce sets the published setup, runs it and logs it', async () => {
    mount()
    await click(coachButton('Reproduce the paper'))
    await finished()
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/Bit flip, MWPM/)
    expect(meta()).toMatch(/expected 10\.3% \(Wang, Harrington, Preskill 2003\)/)
    expect(document.querySelector('.ftq-model-line').textContent).toMatch(/Code capacity .* seed 1/)
    await openModule('Results')
    expect(screen.getByText('#1')).toBeTruthy()
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(9) // 10% ± 2% in 0.5% steps
  })

  it('changing a setting throws the result away and keeps the log', async () => {
    mount()
    await click(screen.getByRole('button', { name: /Reproduce paper/ }))
    await finished()
    await openModule('Sweep')
    await click(screen.getByRole('button', { name: /^Union-find/ }))
    expect(lamp()).toMatch(/No data/)
    expect(readout()).toBe('·')
    await openModule('Results')
    expect(screen.getByText('#1')).toBeTruthy()
    expect(screen.getByText(/No sweep yet/)).toBeTruthy()
  })

  it('Stop leaves a partial run in the log, and Restore brings it back', async () => {
    mount({ shotScale: 1, budgetMs: 20 })
    await openModule('Sweep')
    await click(screen.getByRole('button', { name: /^Deep/ })) // far too long to finish here
    fireEvent.click(screen.getByRole('button', { name: /Run sweep/ }))
    expect(lamp()).toMatch(/Running/)
    await waitFor(() => expect(document.querySelectorAll('.ftq-series').length).toBeGreaterThan(0), { timeout: 8000 })
    fireEvent.click(screen.getByRole('button', { name: /Stop/ }))
    expect(lamp()).toMatch(/Stopped, partial/)
    await openModule('Results')
    const entry = document.querySelector('.ftq-log li').textContent
    expect(entry).toMatch(/partial/)
    await click(screen.getByRole('button', { name: /^Clear results/ }))
    expect(screen.getByText(/No sweep yet/)).toBeTruthy()
    await click(screen.getByRole('button', { name: 'Restore' }))
    expect(lamp()).toMatch(/Restored from log/)
    expect(document.querySelectorAll('.ftq-table tbody tr').length).toBe(9)
  })

  it('the coach button does what it says', async () => {
    mount()
    await click(coachButton('Reproduce the paper'))
    await finished()
    const btn = document.querySelector('.qrng-coach .qrng-btn-primary')
    const label = btn.textContent
    await click(btn)
    await finished()
    const lamps = document.querySelector('.qrng-lamps').textContent
    if (/union-find/.test(label)) expect(lamps).toMatch(/Union-find/)
    if (/1% to 5%/.test(label)) expect(document.querySelector('.ftq-model-line').textContent).toMatch(/seed/)
    if (/Zoom/.test(label)) expect(lamps).toMatch(/MWPM/)
    await openModule('Results')
    expect(document.querySelectorAll('.ftq-log li')).toHaveLength(2)
  })

  it('the lattice flips an error where you click and decodes it', async () => {
    mount()
    const facts = () => document.querySelector('.ftq-facts').textContent
    expect(facts()).toMatch(/0 of 50 qubits/)
    // The keyboard path: pick the edge, then flip it.
    await act(async () => { fireEvent.change(screen.getByLabelText('Row'), { target: { value: '2' } }) })
    await act(async () => { fireEvent.change(screen.getByLabelText('Column'), { target: { value: '2' } }) })
    await click(screen.getByRole('button', { name: 'Put an X error here' }))
    expect(facts()).toMatch(/1 of 50 qubits/)
    expect(screen.getByRole('button', { name: 'Remove the X error' })).toBeTruthy()
    expect(facts()).toMatch(/Defects2/)
    expect(facts()).toMatch(/protected/)
    await click(screen.getByRole('button', { name: '3' }))
    expect(facts()).toMatch(/0 of 18 qubits/)
  })

  it('every module opens from its tab', async () => {
    mount()
    await openModule('Sweep')
    expect(screen.getByText('Noise model')).toBeTruthy()
    await openModule('Results')
    expect(screen.getByText('Run log')).toBeTruthy()
    await openModule('Lattice')
    expect(screen.getByText(/One cycle on a distance-5 torus/)).toBeTruthy()
  })
})

describe('export', () => {
  it('the CSV carries the model, decoder and seed on every row', () => {
    const csv = sweepCSV({ model: 'depolarizing', decoder: 'uf', seed: 9 }, [{ d: 3, p: 0.1, shots: 100, fails: 20, ms: 5 }])
    const [head, row] = csv.split('\n')
    expect(head).toBe('noise_model,decoder,seed,distance,p,shots,failures,logical_rate,wilson_lo,wilson_hi,us_per_shot')
    expect(row.startsWith('depolarizing,uf,9,3,0.1,100,20,0.200000,')).toBe(true)
    expect(row.endsWith(',50.0')).toBe(true)
  })

  it('a suppression factor needs at least 10 failures on both sides', () => {
    const pts = [
      { d: 3, p: 0.03, fails: 200, shots: 8000 },
      { d: 5, p: 0.03, fails: 50, shots: 8000 },
      { d: 7, p: 0.03, fails: 4, shots: 8000 },
    ]
    const rows = lambdasOf(pts, [3, 5, 7])
    expect(rows).toHaveLength(1)
    expect(rows[0].small).toBe(3)
    expect(rows[0].value).toBeCloseTo(4, 10)
  })

  it('the zoom grid is centred and steps by half a percent', () => {
    expect(gridFor('zoom', 0.1)).toEqual([0.08, 0.085, 0.09, 0.095, 0.1, 0.105, 0.11, 0.115, 0.12])
    expect(gridFor('below')).toEqual([0.01, 0.02, 0.03, 0.04, 0.05])
  })
})
