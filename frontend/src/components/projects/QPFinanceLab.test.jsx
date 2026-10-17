/**
 * @vitest-environment jsdom
 *
 * Portfolio QAOA lab: the render path. The optimisation itself is pinned
 * against Qiskit and Aer in lib/quantum/portfolio.test.js; this file covers
 * what only appears once the component is mounted: the modules, the coach
 * walking from penalty QAOA to the XY mixer to noise, the penalty threshold,
 * and results being thrown away when the market changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import QPFinanceLab from './QPFinanceLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach')
const coachButton = (name) => within(coach()).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = (c) => c.querySelector('.qrng-readout-value').textContent
const meta = (c) => c.querySelector('.qrng-readout-meta').textContent
const lamps = (c) => c.querySelector('.qrng-lamps').textContent

describe('QPFinanceLab', () => {
  it('opens on five assets with the classical answers and no run', () => {
    const { container } = render(<QPFinanceLab />)
    expect(readout(container)).toBe('--')
    expect(lamps(container)).toMatch(/5 assets, hold 2/)
    expect(meta(container)).toMatch(/random feasible guess 10\.0%/)
    expect(meta(container)).toMatch(/optimum BANK \+ BOND/)
  })

  it('walks from a penalty that loses to random guessing to a mixer that beats it', async () => {
    const { container } = render(<QPFinanceLab />)
    await click(coachButton('Tune QAOA'))
    expect(meta(container)).toMatch(/below random guessing/)
    expect(coach().textContent).toMatch(/It loses/)
    await click(coachButton('Switch to the XY mixer and tune'))
    // The XY mixer keeps every shot on budget, and beats random at depth 1.
    expect(readout(container)).toBe('14.7%')
    expect(meta(container)).toMatch(/on budget 100%/)
    await click(coachButton('Go to depth 3 and tune'))
    expect(readout(container)).toBe('31.1%')
    expect(meta(container)).toMatch(/3\.1× random/)
    await click(coachButton('Add 1% gate error and tune'))
    expect(lamps(container)).toMatch(/1\.0% per CNOT/)
    expect(coach().textContent).toMatch(/runs have no gate error/)
  })

  it('catches a penalty too weak to enforce the budget, and fixes it', async () => {
    const { container } = render(<QPFinanceLab />)
    await openModule('Market')
    fireEvent.change(screen.getByRole('slider', { name: 'Penalty λ' }), { target: { value: '0' } })
    expect(lamps(container)).toMatch(/penalty λ = 0\.01/)
    expect(coach().textContent).toMatch(/too weak/)
    expect(within(document.querySelector('.qrng-transport')).getByRole('button', { name: /Tune QAOA/ }).disabled).toBe(true)
    await click(coachButton('Raise the penalty to just above that'))
    expect(lamps(container)).toMatch(/penalty λ = 0\.03/)
    expect(coach().textContent).not.toMatch(/too weak/)
  })

  it('throws the run away when the market changes', async () => {
    const { container } = render(<QPFinanceLab />)
    await click(coachButton('Tune QAOA'))
    expect(readout(container)).not.toBe('--')
    await openModule('Market')
    fireEvent.change(screen.getByRole('slider', { name: 'Risk aversion q' }), { target: { value: '4' } })
    expect(readout(container)).toBe('--')
    await click(coachButton('Tune QAOA'))
    await click(screen.getByRole('button', { name: /^BOND/ }))
    expect(lamps(container)).toMatch(/4 assets/)
    expect(readout(container)).toBe('--')
  })

  it('counts the circuit, all-to-all and on a line', async () => {
    const { container } = render(<QPFinanceLab />)
    await openModule('Hardware')
    const row = (re) => [...container.querySelectorAll('.lab-facts tr')].find((r) => re.test(r.textContent)).textContent
    // Five assets: ten pairs, two CNOTs each, one layer.
    expect(row(/^Coupled pairs/)).toMatch(/10/)
    expect(row(/^Total at depth 1/)).toMatch(/20/)
    expect(row(/One cost layer on a line/)).toMatch(/30/)
    expect(container.textContent).toMatch(/pessimistic/)
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<QPFinanceLab />)
    await openModule('Solver')
    expect(screen.getByRole('button', { name: /XY mixer from the Dicke state/ })).toBeTruthy()
    await openModule('Hardware')
    expect(container.textContent).toMatch(/Error per CNOT/)
    await openModule('Market')
    expect(container.querySelectorAll('.pfo-asset')).toHaveLength(6)
  })
})
