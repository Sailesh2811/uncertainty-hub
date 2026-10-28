/**
 * @vitest-environment jsdom
 *
 * Tomography lab: the render path. The physics is pinned in
 * lib/quantum/tomography.test.js; this file covers what only shows up once
 * the component is mounted: the modules, the coach's one-click actions, and
 * stale counts being thrown away when the state or device changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TomographyLab from './TomographyLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachButton = (name) => within(document.querySelector('.qrng-coach'))
  .getByRole('button', { name: new RegExp(`^${name}`) })
const runButton = () => screen.getByRole('button', { name: /^Run \d settings/ })

describe('TomographyLab', () => {
  it('measures three settings for one qubit and nine for a Bell pair', async () => {
    render(<TomographyLab />)
    expect(runButton().textContent).toMatch(/Run 3 settings/)
    await click(runButton())
    expect(screen.getByText('3/3')).toBeTruthy()
    await click(screen.getByText('Φ+'))
    expect(runButton().textContent).toMatch(/Run 9 settings/)
    expect(screen.getByText('0/9')).toBeTruthy()
  })

  it('throws the counts away when the device changes', async () => {
    render(<TomographyLab />)
    await click(runButton())
    expect(screen.queryByText(/No settings run yet/)).toBeNull()
    const slider = screen.getByRole('slider', { name: /Readout error/ })
    await act(async () => { fireEvent.change(slider, { target: { value: '0.05' } }) })
    expect(screen.getByText(/No settings run yet/)).toBeTruthy()
  })

  it('finds a negative eigenvalue at 64 shots and repairs it from the coach', async () => {
    const { container } = render(<TomographyLab />)
    await click(screen.getByText('Φ+'))
    await openModule('Reconstruct')
    // Few shots almost always leave an eigenvalue below zero on Φ+; try a few runs.
    for (let i = 0; i < 6 && !/Not a state/.test(container.textContent); i++) {
      await act(async () => { fireEvent.change(screen.getByRole('slider', { name: /Shots per setting/ }), { target: { value: '2' } }) })
      await click(runButton())
    }
    expect(container.textContent).toMatch(/Not a state/)
    await click(coachButton('Repair to the closest state'))
    const smallest = container.querySelector('.qrng-readout-value').textContent
    expect(Number(smallest.replace('−', '-'))).toBeGreaterThan(-1e-6)
    expect(screen.getByRole('tab', { name: /Reconstruct/ }).className).toMatch(/is-done/)
  })

  it('offers maximum likelihood after the repair, and it scores at least as well on Φ+', async () => {
    const { container } = render(<TomographyLab />)
    await click(screen.getByText('Φ+'))
    await act(async () => { fireEvent.change(screen.getByRole('slider', { name: /Shots per setting/ }), { target: { value: '4' } }) })
    await click(runButton())
    await openModule('Reconstruct')
    await click(within(container.querySelector('.tomo-estimators')).getByRole('button', { name: 'Closest state' }))
    expect(container.querySelector('.qrng-coach-text').textContent).toMatch(/Maximum likelihood uses the counts/)
    await click(coachButton('Use maximum likelihood'))
    expect(screen.getByRole('button', { name: 'Max likelihood' }).getAttribute('aria-pressed')).toBe('true')
    const text = container.querySelector('.qrng-coach-text').textContent
    const [ml, closest] = [...text.matchAll(/fidelity ([\d.]+)|against ([\d.]+)/g)].map((m) => Number(m[1] ?? m[2]))
    expect(ml).toBeGreaterThanOrEqual(closest - 1e-3)
    // Every expectation bar carries a ±σ readout.
    expect(container.querySelectorAll('.tomo-bars.has-err li').length).toBeGreaterThan(0)
  })

  it('builds a custom qubit from θ and φ, and a new angle clears the counts', async () => {
    render(<TomographyLab />)
    await click(screen.getByText('Custom'))
    expect(runButton().textContent).toMatch(/Run 3 settings/)
    await click(runButton())
    expect(screen.queryByText(/No settings run yet/)).toBeNull()
    await act(async () => { fireEvent.change(screen.getByRole('slider', { name: /Polar angle/ }), { target: { value: String(Math.PI / 2) } }) })
    expect(screen.getByText(/No settings run yet/)).toBeTruthy()
    expect(screen.getByText('π/2')).toBeTruthy()
  })

  it('runs both sweeps, then moves to a noisy device, where mitigation helps', async () => {
    const { container } = render(<TomographyLab />)
    await click(runButton())
    await openModule('Score')
    await click(coachButton('Run the sweep'))
    expect(container.querySelector('svg.tomo-sweep')).toBeTruthy()
    expect(container.textContent).toMatch(/Error against shots, closest state/)
    await click(coachButton('Sweep with maximum likelihood'))
    expect(container.textContent).toMatch(/Error against shots, maximum likelihood/)
    expect(container.querySelector('.tomo-legend').textContent).toMatch(/slope −?0\.\d\d/)
    await click(coachButton('Use λ = 2%, r = 3%'))
    expect(screen.getAllByText(/Noisy device/).length).toBeGreaterThan(0)
    expect(screen.getByText(/model 0\.8994/)).toBeTruthy()
    await click(runButton())
    await click(coachButton('Mitigate the readout'))
    expect(screen.getByText(/model 0\.9850/)).toBeTruthy()
  })
})
