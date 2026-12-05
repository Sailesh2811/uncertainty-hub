/**
 * @vitest-environment jsdom
 *
 * Magnetometer lab: the render path. The physics is pinned in
 * lib/quantum/magnetometer.test.js; this file covers the modules, the coach's
 * one-click actions, and the numbers the project brief tells a reader to find.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import MagnetometerLab from './MagnetometerLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach')
const coachButton = (name) => within(coach()).getByRole('button', { name: new RegExp(`^${name}`) })

describe('MagnetometerLab', () => {
  it('measures a fringe and fits a field that brackets the truth', async () => {
    const { container } = render(<MagnetometerLab />)
    expect(screen.getByText('No scan yet')).toBeTruthy()
    await click(coachButton('Measure the fringe'))
    expect(container.querySelectorAll('circle.tomo-dot')).toHaveLength(30)
    await click(coachButton('Fit the field'))
    const m = coach().textContent.match(/gives ([\d.]+) ± ([\d.]+) µT\. The true field is 17\.3 µT, which is ([\d.]+) sigma/)
    expect(m).toBeTruthy()
    expect(Math.abs(Number(m[1]) - 17.3)).toBeLessThan(3 * Number(m[2]))
    expect(screen.getByRole('tab', { name: /Fringe/ }).className).toMatch(/is-done/)
  })

  it('throws the scan away when the field changes', async () => {
    render(<MagnetometerLab />)
    await click(coachButton('Measure the fringe'))
    expect(screen.queryByText('No scan yet')).toBeNull()
    await act(async () => { fireEvent.change(screen.getByRole('slider', { name: /Field B/ }), { target: { value: '25' } }) })
    expect(screen.getByText('No scan yet')).toBeTruthy()
  })

  it('finds the best wait, 1.270 µs and 12.10 nT/√Hz, then 430 nT/√Hz with photon counting', async () => {
    render(<MagnetometerLab />)
    await openModule('Wait time')
    expect(coach().textContent).toMatch(/best wait is 1\.270 µs, where it is 12\.10 nT\/√Hz/)
    expect(screen.getByText(/1\.000 µs with none, 1\.270 µs with 2\.0 µs/)).toBeTruthy()
    await click(coachButton('Go to the best wait'))
    await click(coachButton('Count photons'))
    expect(coach().textContent).toMatch(/σR = 35\.5: one NV gives 430 nT\/√Hz/)
    expect(screen.getByRole('tab', { name: /Wait time/ }).className).toMatch(/is-done/)
  })

  it('tunes the echo to its peak at 0.93/τ and recovers the AC amplitude', async () => {
    render(<MagnetometerLab />)
    await openModule('Echo')
    expect(coach().textContent).toMatch(/peaks at 0\.93\/τ = 0\.0928 MHz/)
    expect(screen.getByText(/4γbτ = 1\.3450 rad/)).toBeTruthy()
    await click(coachButton('Tune to the peak'))
    await click(coachButton('Measure the echo'))
    const m = coach().textContent.match(/Recovered b = ([\d.]+) ± ([\d.]+) µT\. The true value is 1\.20 µT/)
    expect(m).toBeTruthy()
    expect(Math.abs(Number(m[1]) - 1.2)).toBeLessThan(Math.max(4 * Number(m[2]), 0.03))
  })

  it('throws the echo result away when T2* changes, since it sets the echo T2', async () => {
    render(<MagnetometerLab />)
    await openModule('Echo')
    await click(coachButton('Tune to the peak'))
    await click(coachButton('Measure the echo'))
    expect(coach().textContent).toMatch(/Recovered b/)
    await openModule('Fringe')
    await act(async () => { fireEvent.change(screen.getByRole('slider', { name: /T2\*/ }), { target: { value: '1' } }) })
    await openModule('Echo')
    expect(coach().textContent).not.toMatch(/Recovered b/)
    expect(within(coach()).getByRole('button', { name: /^Measure the echo/ })).toBeTruthy()
  })
})
