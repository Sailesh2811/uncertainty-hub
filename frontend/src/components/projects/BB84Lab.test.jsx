/**
 * @vitest-environment jsdom
 *
 * BB84 lab: the render path. The physics is pinned in lib/quantum/bb84.test.js;
 * this file covers what only shows up once the component is mounted: the
 * modules, the coach's one-click actions, the qubit table and circuit, and
 * stale qubits being thrown away when the channel changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import BB84Lab from './BB84Lab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readout = (container) => container.querySelector('.qrng-readout-value').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const sendMany = () => click(screen.getByRole('button', { name: /^Send 1,024 qubits/ }))

describe('BB84Lab', () => {
  it('follows single qubits in the table and draws the circuit', async () => {
    const { container } = render(<BB84Lab />)
    await click(coachButton('Send one qubit'))
    await click(coachButton('Send one qubit'))
    expect(container.querySelectorAll('.bb84-table tbody tr').length).toBe(2)
    expect(container.querySelector('.bb84-circuit svg')).toBeTruthy()
    expect(document.querySelector('.qrng-coach-text').textContent).toMatch(/Qubit 2:/)
  })

  it('keeps a key on a clean channel with no errors', async () => {
    const { container } = render(<BB84Lab />)
    await sendMany()
    expect(readout(container)).toBe('0.0%')
    expect(screen.getAllByText('Key kept').length).toBeGreaterThan(0)
    expect(coachButton('Let Eve intercept every qubit')).toBeTruthy()
  })

  it('catches a full intercept-resend Eve, and the coach button sets her up', async () => {
    const { container } = render(<BB84Lab />)
    await sendMany()
    await click(coachButton('Let Eve intercept every qubit'))
    // The change threw the old qubits away.
    expect(readout(container)).toBe('--')
    expect(screen.getAllByText('Eve 100%').length).toBeGreaterThan(0)
    await sendMany()
    const q = parseFloat(readout(container))
    expect(q).toBeGreaterThan(15)
    expect(q).toBeLessThan(35)
    expect(screen.getAllByText('Key thrown away').length).toBeGreaterThan(0)
    await click(coachButton('Intercept only 30%'))
    expect(screen.getAllByText('Eve 30%').length).toBeGreaterThan(0)
  })

  it('opens each module from its tab', async () => {
    render(<BB84Lab />)
    await openModule('Eve and noise')
    expect(screen.getByText(/Why Eve leaves errors/)).toBeTruthy()
    await openModule('Check the key')
    expect(screen.getByText(/Where 11% comes from/)).toBeTruthy()
    await openModule('Qubit by qubit')
    expect(screen.getByText(/Click a row to see its circuit/)).toBeTruthy()
  })

  it('throws the qubits away when the channel changes', async () => {
    const { container } = render(<BB84Lab />)
    await sendMany()
    expect(readout(container)).toBe('0.0%')
    await openModule('Eve and noise')
    const noise = screen.getByRole('slider', { name: /Channel noise/ })
    await act(async () => { fireEvent.change(noise, { target: { value: '0.05' } }) })
    expect(readout(container)).toBe('--')
  })

  it('sacrifices the checked sample and keeps only the rest', async () => {
    const { container } = render(<BB84Lab />)
    await sendMany()
    await openModule('Check the key')
    const cells = [...container.querySelectorAll('.bb84-ledger td')].map((td) => td.textContent)
    const sifted = parseInt(cells[1].replace(/,/g, ''), 10)
    const checked = parseInt(cells[2].replace(/,/g, ''), 10)
    const kept = parseInt(cells[4].replace(/,/g, ''), 10)
    expect(checked + kept).toBe(sifted)
    expect(screen.getByText(/Keep\./)).toBeTruthy()
  })
})
