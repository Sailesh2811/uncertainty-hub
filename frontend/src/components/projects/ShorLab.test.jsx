/**
 * @vitest-environment jsdom
 *
 * Shor factoring lab: the render path. The order finding itself is pinned
 * against Qiskit in lib/quantum/shor.test.js; this file covers what only
 * appears once the component is mounted: the modules, the coach's one-click
 * actions, a shot that fails honestly, and results being thrown away when the
 * device changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ShorLab from './ShorLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const transport = (name) => within(document.querySelector('.qrng-transport')).getByRole('button', { name: new RegExp(name) })
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = (c) => c.querySelector('.qrng-readout-value').textContent
const meta = (c) => c.querySelector('.qrng-readout-meta').textContent

describe('ShorLab', () => {
  it('opens on 15 with a usable base, no factors and perfect gates', () => {
    const { container } = render(<ShorLab />)
    expect(readout(container)).toBe('--')
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/N = 15, base 7/)
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/perfect gates/)
    // Half the outcomes carry the order, and the lab says so rather than
    // claiming the measurement always works.
    expect(meta(container)).toMatch(/this base works 50% of the time/)
    expect(meta(container)).toMatch(/order r = 4/)
  })

  it('runs the loop until the factors appear, and counts the shots it took', async () => {
    const { container } = render(<ShorLab />)
    await click(transport('Run the loop'))
    expect(readout(container)).toMatch(/^(3 × 5|5 × 3)$/)
    const shots = Number(meta(container).match(/(\d+) shots? taken/)[1])
    expect(shots).toBeGreaterThanOrEqual(1)
  })

  it('shows the continued fraction chain for the last shot, including a shot that carries nothing', async () => {
    const { container } = render(<ShorLab />)
    await openModule('Order finding')
    expect(container.querySelector('.shor-circuit svg')).toBeTruthy()
    expect(container.textContent).toMatch(/Run a shot and the expansion appears here/)
    // Fire enough shots that both a hit and a miss are near certain at 50%.
    for (let i = 0; i < 12; i += 1) await click(transport('Run one shot'))
    expect(container.querySelector('.shor-chain-table')).toBeTruthy()
    expect(container.textContent).toMatch(/Measured k =/)
    const results = [...container.querySelectorAll('.shor-log-row')].map((r) => r.textContent)
    expect(results.length).toBeGreaterThan(1)
    expect(results.some((t) => /no period|3 × 5/.test(t))).toBe(true)
  })

  it('refuses a base that cannot work, and the coach swaps it for one that can', async () => {
    const { container } = render(<ShorLab />)
    await openModule('Target')
    // 14 has order 2 and 14^1 is N minus 1, so both gcds come back trivial.
    await click(screen.getByRole('button', { name: /a = 14/ }))
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/base 14/)
    expect(container.querySelector('.qrng-coach').textContent).toMatch(/N minus 1/)
    await click(coachButton('Pick a base that can work'))
    expect(container.querySelector('.qrng-coach').textContent).toMatch(/even and useful/)
  })

  it('counts the circuit, and shows the identity gates for what they are', async () => {
    const { container } = render(<ShorLab />)
    await openModule('Cost and noise')
    const rows = [...container.querySelectorAll('.lab-facts tr')].map((r) => r.textContent)
    // Six of the eight multipliers for 15 with base 7 are the identity, and
    // deleting them needs the order, which is the thing being searched for.
    expect(rows.find((t) => /Multipliers to build/.test(t))).toMatch(/2 of 8/)
    expect(rows.find((t) => /Multipliers to build/.test(t))).toMatch(/6 are the identity/)
    expect(rows.find((t) => /^Total/.test(t))).toMatch(/572/)
    expect(container.textContent).toMatch(/pessimistic/)
  })

  it('throws the shots away when the device changes, and the peaks blur', async () => {
    const { container } = render(<ShorLab />)
    // The loop always ends in factors, so the coach reliably offers the device.
    await click(transport('Run the loop'))
    expect(meta(container)).toMatch(/[1-9]\d* shots? taken/)
    await click(coachButton('Set the gate error to 0.1%'))
    expect(meta(container)).toMatch(/0 shots taken/)
    expect(readout(container)).toBe('--')
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/0.10% per two-qubit gate/)
    expect(meta(container)).toMatch(/perfect gates would give \d+%/)
    const rows = [...container.querySelectorAll('.lab-facts tr')].map((r) => r.textContent)
    const peakRow = rows.find((t) => /Chance still on the peaks/.test(t))
    expect(parseFloat(peakRow.match(/([\d.]+)%/)[1])).toBeLessThan(100)
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<ShorLab />)
    await openModule('Target')
    expect(container.querySelectorAll('.shor-base').length).toBe(7)
    await openModule('Order finding')
    expect(container.textContent).toMatch(/Shots to the first factors/)
    await openModule('Cost and noise')
    expect(container.textContent).toMatch(/Error per two-qubit gate/)
  })
})
