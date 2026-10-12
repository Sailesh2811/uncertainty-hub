/**
 * @vitest-environment jsdom
 *
 * Pulse studio and benchmark lab: the render path. The propagator (against
 * scipy), the RB machinery and the trade-off are pinned in
 * lib/research/pulseControl.test.js.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PulseStudio from './PulseStudio.jsx'
import LeakageBenchmarkLab from './LeakageBenchmarkLab.jsx'

vi.setConfig({ testTimeout: 60000 })
afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const coachText = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const lamp = () => screen.getAllByRole('status')[0].textContent
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent

describe('PulseStudio', () => {
  it('reproduces Motzoi et al.: beta = -1/2 cuts the error and the sweep finds a best beta near it', async () => {
    render(<PulseStudio budgetMs={200} />)
    await click(coachButton('Set up Motzoi'))
    expect(readout()).toBe('1.4e-5')
    expect(meta()).toMatch(/plain Gaussian \(β = 0\): 0\.0037/)
    await waitFor(() => expect(lamp()).toMatch(/β sweep ready/), { timeout: 50000 })
    const best = Number(meta().match(/best β on this gate (-?[\d.]+)/)[1])
    expect(Math.abs(best + 0.5)).toBeLessThan(0.06)
    expect(coachText()).toMatch(/6 ns/)
    await click(coachButton('Shorten to 6 ns'))
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/6 ns/)
  })
})

describe('LeakageBenchmarkLab', () => {
  it('runs the gate-time sweep and names the best gate time', async () => {
    render(<LeakageBenchmarkLab budgetMs={200} />)
    await click(coachButton('Run the gate-time sweep'))
    await waitFor(() => expect(lamp()).toMatch(/Sweep complete/), { timeout: 50000 })
    expect(readout()).toMatch(/ns$/)
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(12)
    expect(coachText()).toMatch(/randomized-benchmarking/)
  })

  it('benchmarks a leaky Gaussian and shows the asymptote below 1/2', async () => {
    render(<LeakageBenchmarkLab budgetMs={200} sequencesOverride={4} />)
    await click(screen.getByRole('tab', { name: /Benchmarking/ }))
    await click(screen.getByRole('button', { name: 'Gaussian' }))
    fireEvent.change(screen.getByRole('slider'), { target: { value: '8' } })
    await click(screen.getByRole('button', { name: /Run benchmark/ }))
    await waitFor(() => expect(lamp()).toMatch(/Benchmark complete/), { timeout: 50000 })
    expect(meta()).toMatch(/asymptote B = 0\.[0-4]/)
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(9)
  })

  it('a device change clears the result', async () => {
    render(<LeakageBenchmarkLab budgetMs={200} />)
    await click(screen.getByRole('button', { name: /Run sweep/ }))
    await waitFor(() => expect(lamp()).toMatch(/Sweep complete/), { timeout: 50000 })
    await click(screen.getByRole('button', { name: '200' }))
    expect(lamp()).toMatch(/No data/)
  })
})
