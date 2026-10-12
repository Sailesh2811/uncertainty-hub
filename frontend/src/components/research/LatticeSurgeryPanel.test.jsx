/**
 * @vitest-environment jsdom
 *
 * Lattice surgery bench: the render path. The protocol and the cost model are
 * pinned in lib/research/latticeSurgery.test.js and surfaceCode.test.js.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import LatticeSurgeryPanel from './LatticeSurgeryPanel.jsx'
import { mulberry32 } from '../../lib/research/surfaceCode.js'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent
const mount = () => render(<LatticeSurgeryPanel rng={mulberry32(3)} />)

describe('LatticeSurgeryPanel', () => {
  it('a shot on |+>|0> gives the Bell pair with fidelity 1', async () => {
    mount()
    expect(readout()).toBe('·')
    await click(coachButton('Run a shot'))
    expect(readout()).toBe('1.000')
    const rows = [...document.querySelectorAll('.ftq-amp-row')].map((r) => r.textContent)
    expect(rows[0]).toMatch(/\|00⟩.*\+0\.71.*ideal \+0\.71/)
    expect(rows[3]).toMatch(/\|11⟩.*\+0\.71/)
  })

  it('switching the corrections off is what the coach button does', async () => {
    mount()
    await click(coachButton('Run a shot'))
    await click(coachButton('Switch corrections off and run'))
    expect(screen.getByRole('status').textContent).toMatch(/Corrections off/)
    expect(meta()).toMatch(/corrections were off/)
    expect(document.querySelector('.ftq-circuit .is-off')).toBeTruthy()
    // whatever the branch, the fidelity is 0 or 1 on this input
    expect(['0.000', '1.000']).toContain(readout())
  })

  it('the branch table shows all eight branches, each fixed by the corrections', async () => {
    mount()
    await openModule('Branches')
    const rows = [...document.querySelectorAll('.mc-sweep tbody tr')]
    expect(rows).toHaveLength(8)
    for (const r of rows) {
      const cells = [...r.querySelectorAll('td')].map((c) => c.textContent)
      expect(cells[1]).toBe('0.125')
      expect(cells[2]).toBe('1.000')
    }
    const raw = rows.map((r) => r.querySelectorAll('td')[3].textContent)
    expect(raw.filter((x) => x === '1.000')).toHaveLength(2)
  })

  it('the cost module finds the distance a million CNOTs need', async () => {
    mount()
    await openModule('Cost')
    expect(readout()).toMatch(/%|e/)
    expect(meta()).toMatch(/1% needs d = 55 \(18,147 qubits\)/) // Google 2024 numbers
    await click(screen.getByRole('button', { name: 'Λ = 10' }))
    expect(meta()).toMatch(/1% needs d = 19 \(2,163 qubits\)/)
    await click(screen.getByRole('button', { name: 'Google 2023' }))
    expect(meta()).toMatch(/1% not reachable by d = 99/)
  })
})
