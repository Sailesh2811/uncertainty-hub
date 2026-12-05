/**
 * @vitest-environment jsdom
 *
 * QAOA Max-Cut lab: the render path. The physics is pinned in
 * lib/quantum/qaoa.test.js; this file covers what only shows up once the
 * component is mounted: the modules, the coach's one-click actions, the
 * device and depth sweep, and stale results being thrown away.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import QAOALab from './QAOALab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readout = (container) => parseFloat(container.querySelector('.qrng-readout-value').textContent)
const hint = () => document.querySelector('.mc-display .qrng-screen-hint').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })

describe('QAOALab', () => {
  it('opens on the 5-ring with brute-force facts and near-random angles', async () => {
    const { container } = render(<QAOALab />)
    expect(screen.getByText('4 of 5 edges')).toBeTruthy()
    expect(screen.getByText('10 of 32')).toBeTruthy()
    expect(readout(container)).toBeCloseTo(2.566, 3)
    expect(coachButton('Jump to the best angles')).toBeTruthy()
  })

  it('jumps to the p = 1 peak, the proven 3.75', async () => {
    const { container } = render(<QAOALab />)
    await click(coachButton('Jump to the best angles'))
    expect(readout(container)).toBe(3.75)
  })

  it('runs shots, then a realistic device lowers the cut and clears the shots', async () => {
    const { container } = render(<QAOALab />)
    await click(coachButton('Jump to the best angles'))
    await click(coachButton('Run 2,000 shots'))
    expect(hint()).toMatch(/Sampled ⟨C⟩ =/)
    const before = readout(container)
    await click(coachButton('Use a realistic device'))
    expect(screen.getAllByText('1.0% CNOT error').length).toBeGreaterThan(0)
    expect(readout(container)).toBeLessThan(before)
    expect(hint()).not.toMatch(/Sampled ⟨C⟩ =/)
  })

  it('sweeps depth on the device and offers the best one', async () => {
    const { container } = render(<QAOALab />)
    await click(coachButton('Jump to the best angles'))
    await click(coachButton('Run 2,000 shots'))
    await click(coachButton('Use a realistic device'))
    await click(coachButton('Run 2,000 shots'))
    await click(coachButton('Compare p = 1 to 4'))
    const rows = container.querySelectorAll('.mc-sweep tbody tr')
    expect(rows.length).toBe(4)
    expect(container.querySelectorAll('.mc-sweep tr.is-best').length).toBe(1)
    // On a line p = 1 needs 19 CNOTs, like Qiskit's transpiler.
    expect(rows[0].querySelectorAll('td')[1].textContent).toBe('19')
  })

  it('throws the shots away when the graph changes', async () => {
    render(<QAOALab />)
    await click(screen.getByRole('button', { name: /^Run 2,000 shots/ }))
    expect(hint()).toMatch(/Sampled ⟨C⟩ =/)
    await click(screen.getByRole('button', { name: 'K4' }))
    expect(hint()).not.toMatch(/Sampled ⟨C⟩ =/)
    expect(screen.getByText('4 of 6 edges')).toBeTruthy()
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<QAOALab />)
    await openModule('Landscape')
    expect(container.querySelector('.mc-land')).toBeTruthy()
    await openModule('Depth and hardware')
    expect(container.querySelector('.mc-circuit svg')).toBeTruthy()
    await openModule('Graph')
    expect(container.querySelector('.mc-graph')).toBeTruthy()
  })

  it('optimises deeper circuits past the p = 1 limit', async () => {
    const { container } = render(<QAOALab />)
    await openModule('Depth and hardware')
    await click(screen.getByRole('button', { name: 'p = 2' }))
    await click(screen.getByRole('button', { name: /Optimise p = 2/ }))
    expect(readout(container)).toBeGreaterThan(3.9)
  })
})
