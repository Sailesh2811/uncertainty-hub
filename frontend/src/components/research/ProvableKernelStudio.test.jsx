/**
 * @vitest-environment jsdom
 *
 * Kernel studio and generalization lab: the render path. The learning
 * problem, the kernel check against explicit states and the reproduction
 * are pinned in lib/research/provableQML.test.js.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProvableKernelStudio from './ProvableKernelStudio.jsx'
import GeneralizationLab from './GeneralizationLab.jsx'

vi.setConfig({ testTimeout: 60000 })
afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const coachText = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
// The first status region is the console's announcement of the lamp.
const lamp = () => screen.getAllByRole('status')[0].textContent
const readout = () => document.querySelector('.qrng-readout-value').textContent
const meta = () => document.querySelector('.qrng-readout-meta').textContent

describe('ProvableKernelStudio', () => {
  it('shows one trial with three learners and two Gram matrices', () => {
    render(<ProvableKernelStudio />)
    expect(meta()).toMatch(/Classical with logs/)
    expect(document.querySelectorAll('.pqk-gram')).toHaveLength(2)
    expect(document.querySelectorAll('.pqk-cell').length).toBeLessThanOrEqual(2 * 60 * 60)
  })

  it('Reproduce runs 20 trials at p = 1031 and the coach moves on', async () => {
    render(<ProvableKernelStudio />)
    await click(coachButton('Reproduce'))
    expect(lamp()).toMatch(/20 trials/)
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/p = 1031/)
    expect(Number(readout().replace('%', ''))).toBeGreaterThan(95)
    expect(meta()).toMatch(/Classical RBF on x: 4\d\.\d%|Classical RBF on x: 5\d\.\d%/)
    expect(coachText()).toMatch(/log table/)
    await click(coachButton('Try 4 shots'))
    expect(document.querySelector('.ftq-model-line').textContent).toMatch(/4 shots/)
  })

  it('a setting change drops the multi-trial result', async () => {
    render(<ProvableKernelStudio />)
    await click(screen.getByRole('button', { name: /Run 20 trials/ }))
    expect(lamp()).toMatch(/20 trials/)
    await click(screen.getByRole('button', { name: 'SWAP test' }))
    expect(lamp()).toMatch(/One trial/)
  })
})

describe('GeneralizationLab', () => {
  it('Reproduce sweeps training size and reports the samples for 95%', async () => {
    render(<GeneralizationLab budgetMs={200} />)
    await click(coachButton('Reproduce the learning curve'))
    await waitFor(() => expect(lamp()).toMatch(/Sweep complete/), { timeout: 50000 })
    expect(Number(readout())).toBeGreaterThan(0)
    expect(document.querySelectorAll('.ftq-table tbody tr')).toHaveLength(6)
    expect(screen.getByText('#1')).toBeTruthy()
    expect(coachText()).toMatch(/Robust/)
  })

  it('Stop keeps a partial run', async () => {
    render(<GeneralizationLab budgetMs={1} />)
    await click(screen.getByRole('button', { name: 'Group size p' }))
    fireEvent.click(screen.getByRole('button', { name: /Run sweep/ }))
    expect(lamp()).toMatch(/Running/)
    fireEvent.click(screen.getByRole('button', { name: /Stop/ }))
    expect(lamp()).toMatch(/Stopped, partial/)
    expect(document.querySelector('.ftq-log li').textContent).toMatch(/partial/)
  })
})
