/**
 * @vitest-environment jsdom
 *
 * MBQC lab: the render path. The numbers are pinned in
 * lib/quantum/mbqcProject.test.js; this file checks that the lab shows them:
 * a wire measured qubit by qubit, the failure without feed-forward, the 16
 * patterns, and the two-wire gate with and without its rung.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import MbqcLab from './MbqcLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach')
const coachButton = (name) => within(coach()).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent

describe('MbqcLab', () => {
  it('measures the wire one qubit at a time and lands on the target rotation', async () => {
    const { container } = render(<MbqcLab />)
    expect(readout()).toBe('--')
    expect(coach().textContent).toMatch(/Rx\(-0\.80\) Rz\(1\.10\) Rx\(0\.60\)/)
    for (let k = 0; k < 4; k++) {
      expect(screen.getByRole('button', { name: new RegExp(`Measure q${k}`) })).toBeTruthy()
      await click(coachButton('Measure next'))
      expect(meta()).toMatch(/byproduct X[01] Z[01]/)
    }
    expect(readout()).toBe('1.0000')
    expect(container.textContent).toMatch(/Bloch vector: output \(.+\), target \(.+\)/)
    expect(screen.getByRole('tab', { name: /Wire/ }).className).toMatch(/is-done/)
  })

  it('goes wrong without feed-forward once an early outcome is 1', async () => {
    render(<MbqcLab />)
    await click(screen.getByRole('checkbox', { name: /Adapt angles/ }))
    let found = false
    for (let run = 0; run < 20 && !found; run++) {
      await click(screen.getByRole('button', { name: /To the end/ }))
      if (readout() !== '1.0000') found = true
      else await click(screen.getByRole('button', { name: /New run/ }))
    }
    expect(found).toBe(true)
    expect(Number(readout())).toBeLessThan(0.999)
    expect(coach().textContent).toMatch(/turned its sign/)
    expect(meta()).toMatch(/outcomes [01]*1[01]*/)
  })

  it('lists all 16 patterns: exact with adaptation, 2 of 16 and a worst of 0.1547 without', async () => {
    const { container } = render(<MbqcLab />)
    await openModule('Every outcome')
    expect(readout()).toBe('16 / 16')
    expect(meta()).toBe('without adaptation 2 / 16, worst 0.1547')
    expect(container.querySelectorAll('.grover-table tbody tr')).toHaveLength(16)
    expect(coach().textContent).toMatch(/average is 0\.6458/)
    expect(coach().textContent).toMatch(/wrong rotation in 88% of runs/)
    expect(screen.getByRole('tab', { name: /Every outcome/ }).className).toMatch(/is-done/)
  })

  it('builds the fusion lattice: below threshold at basic fusion, above it once boosted', async () => {
    render(<MbqcLab />)
    await openModule('Fusion lattice')
    expect(readout()).toBe('0.4512')
    expect(document.querySelector('.qrng-console-head').textContent).toMatch(/Below threshold/)
    await click(coachButton('Run the sweep'))
    const rows = [...document.querySelectorAll('.grover-table tbody tr')]
    expect(rows).toHaveLength(3)
    const fracs = rows.map((r) => Number(r.children[2].textContent))
    expect(fracs[2]).toBeLessThan(fracs[0])
    expect(coach().textContent).toMatch(/falls from/)
    await click(coachButton('Use boosted fusion'))
    expect(readout()).toBe('0.6769')
    expect(document.querySelectorAll('.grover-table')).toHaveLength(0)
    await click(coachButton('Run the sweep'))
    const up = [...document.querySelectorAll('.grover-table tbody tr')].map((r) => Number(r.children[2].textContent))
    expect(up[2]).toBeGreaterThan(up[0])
    expect(up[2]).toBeGreaterThan(0.95)
    expect(screen.getByRole('tab', { name: /Fusion lattice/ }).className).toMatch(/is-done/)
    await click(coachButton('Set survival to 0.80'))
    expect(readout()).toBe('0.4800')
  })

  it('makes the two-qubit gate with the rung and only product states without it', async () => {
    render(<MbqcLab />)
    await openModule('Two wires')
    await click(screen.getByRole('button', { name: /To the end/ }))
    expect(readout()).toBe('1.0000')
    expect(meta()).toMatch(/purity of A 0\.8545/)
    await click(coachButton('Remove the rung'))
    await click(screen.getByRole('button', { name: /To the end/ }))
    expect(coach().textContent).toMatch(/purity is 1\.0000/)
    expect(Number(readout())).toBeLessThan(0.999)
  })
})
