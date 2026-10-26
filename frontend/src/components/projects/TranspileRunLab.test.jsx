/**
 * @vitest-environment jsdom
 *
 * Transpile-and-run lab: the render path. The numbers are pinned in
 * lib/quantum/transpileRun.test.js; this file checks that the lab shows them:
 * routing a layout, the prediction per layout, a run of the example device
 * judged against it, and readout mitigation.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import TranspileRunLab from './TranspileRunLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachButton = (name) => within(document.querySelector('.qrng-coach'))
  .getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => document.querySelector('.qrng-readout-value').textContent
const layoutButton = (name) => within(document.querySelector('.qrng-module')).getAllByRole('button', { name: new RegExp(`^${name}`) })[0]

describe('TranspileRunLab', () => {
  it('routes the line layout with 4 SWAPs and 17 CNOTs', async () => {
    const { container } = render(<TranspileRunLab />)
    expect(readout()).toBe('0')
    await click(coachButton('Run to the end'))
    expect(readout()).toBe('4')
    expect(container.textContent).toMatch(/17 CNOTs/)
    await click(coachButton('Use hub at 1'))
    expect(readout()).toBe('0')
    await click(screen.getByRole('button', { name: /To the end/ }))
    expect(readout()).toBe('1')
    expect(container.textContent).toMatch(/8 CNOTs when routed/)
  })

  it('steps the router one gate at a time', async () => {
    render(<TranspileRunLab />)
    const next = screen.getByRole('button', { name: /Next gate/ })
    for (let i = 0; i < 5; i++) await click(next)
    // rz, sx, rz, cx 0,1, then the first SWAP.
    expect(readout()).toBe('1')
    expect(document.querySelector('.qrng-readout-meta').textContent).toMatch(/now: swap 0,1/)
  })

  it('predicts each preset as code step 4 does', async () => {
    const { container } = render(<TranspileRunLab />)
    await openModule('Predict')
    expect(readout()).toBe('0.8643')
    expect(container.textContent).toMatch(/ESP 0\.8345/)
    expect(container.textContent).toMatch(/0\.8947/)
    await click(coachButton('Use hub at 7'))
    expect(readout()).toBe('0.8985')
  })

  it('searches every layout from the coach and uses the best one', async () => {
    const { container } = render(<TranspileRunLab />)
    await openModule('Predict')
    await click(coachButton('Use hub at 7'))
    await click(coachButton('Search every layout'))
    await waitFor(() => expect(container.textContent).toMatch(/12, 15, 7, 10: 1 SWAP, ESP 0\.9086/), { timeout: 10000 })
    expect(container.textContent).toMatch(/0\.9197/)
    await click(screen.getByRole('button', { name: 'Use the layout 12, 15, 7, 10' }))
    expect(readout()).toBe('0.9197')
  })

  it('runs the example device, judges it, and mitigates the readout', async () => {
    const { container } = render(<TranspileRunLab />)
    await openModule('Route')
    await click(layoutButton('Hub at 7'))
    await openModule('Compare')
    expect(readout()).toBe('--')
    await click(coachButton('Run the example device'))
    expect(readout()).toBe('0.8798')
    expect(container.textContent).toMatch(/z = −3\.92/)
    expect(container.textContent).toMatch(/1 of 16/)
    await click(coachButton('Mitigate the readout'))
    expect(readout()).toBe('0.9420')
    expect(container.textContent).toMatch(/0\.1203 → 0\.0580/)
  })

  it('places qubits by hand and throws a stale run away', async () => {
    const { container } = render(<TranspileRunLab />)
    await openModule('Compare')
    await click(coachButton('Run the example device'))
    expect(readout()).not.toBe('--')
    await openModule('Route')
    await click(layoutButton('Your own'))
    await click(screen.getByRole('button', { name: /^q1 on/ }))
    await click(screen.getByRole('button', { name: /Place q1 on physical qubit 9/ }))
    expect(container.textContent).toMatch(/q1 on 9/)
    await openModule('Compare')
    expect(readout()).toBe('--')
  })
})
