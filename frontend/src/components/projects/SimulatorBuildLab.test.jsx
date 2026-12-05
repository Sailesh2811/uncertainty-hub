/**
 * @vitest-environment jsdom
 *
 * Simulator build lab: the render path. The maths is pinned in
 * lib/toolkit/tinySimulator.test.js; this file covers the modules, the coach's
 * one-click actions, and the numbers the project brief tells a reader to find.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import SimulatorBuildLab from './SimulatorBuildLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coach = () => document.querySelector('.qrng-coach')
const coachButton = (name) => within(coach()).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => document.querySelector('.qrng-readout-value').textContent

describe('SimulatorBuildLab', () => {
  it('steps the Bell pair from |00> to (|00> + |11>)/sqrt(2)', async () => {
    render(<SimulatorBuildLab />)
    await click(coachButton('Load the Bell pair'))
    expect(readout()).toBe('1|00⟩')
    await click(coachButton('Apply the next gate'))
    expect(readout()).toBe('0.7071|00⟩ + 0.7071|10⟩')
    await click(coachButton('Apply the next gate'))
    expect(readout()).toBe('0.7071|00⟩ + 0.7071|11⟩')
    expect(coach().textContent).toMatch(/Final state: 0\.7071\|00⟩ \+ 0\.7071\|11⟩/)
    expect(screen.getByRole('tab', { name: /Circuit/ }).className).toMatch(/is-done/)
  })

  it('shows the lifted matrix H ⊗ I ⊗ I for the first GHZ gate, and the memory', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^GHZ/ }))
    await openModule('Matrix')
    expect(readout()).toBe('H ⊗ I ⊗ I')
    expect(coach().textContent).toMatch(/H on 0 is H ⊗ I ⊗ I, an 8 by 8 matrix\. Only 16 of its entries are not zero/)
    expect(screen.getByText(/Memory: 128 bytes/)).toBeTruthy()
    expect(coach().textContent).toMatch(/not applied yet/)
    await click(coachButton('Apply this gate'))
    expect(readout()).toBe('H ⊗ I ⊗ I')
    expect(screen.getByText(/step 1 \/ 3/)).toBeTruthy()
    await click(coachButton('Apply the next gate'))
    expect(readout()).toBe('CNOT 0 to 1')
    await click(coachButton('Apply the next gate'))
    expect(readout()).toBe('CNOT 1 to 2')
    expect(coach().textContent).toMatch(/Each column has a single 1/)
    expect(screen.getByRole('tab', { name: /Matrix/ }).className).toMatch(/is-done/)
  })

  it('adds an H on qubit 2 from the palette and moves the pattern next to the diagonal', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^GHZ/ }))
    await click(screen.getByRole('button', { name: 'q2' }))
    await click(screen.getByRole('button', { name: /^Add H on 2/ }))
    await openModule('Matrix')
    expect(readout()).toBe('I ⊗ I ⊗ H')
  })

  it('samples GHZ: only 000 and 111', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^GHZ/ }))
    await openModule('Shots')
    await click(coachButton('Sample shots'))
    expect(coach().textContent).toMatch(/1,000 shots with seed 2 gave 000, 111\. The furthest any result/)
    expect(screen.getByRole('tab', { name: /Shots/ }).className).toMatch(/is-done/)
  })

  it('Repeat draws the same seed again and gets the same counts; a new circuit clears them', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^Reference/ }))
    await openModule('Shots')
    const bars = () => [...document.querySelectorAll('.qrng-bar-col')].map((c) => c.title).join(' ')
    await click(screen.getByRole('button', { name: /^Sample$/ }))
    const first = bars()
    expect(screen.getByText(/seed 2 · furthest from the true chance/)).toBeTruthy()
    await click(screen.getByRole('button', { name: /^Sample$/ }))
    expect(screen.getByText(/seed 3 · furthest from the true chance/)).toBeTruthy()
    expect(bars()).not.toBe(first)
    const second = bars()
    await click(screen.getByRole('button', { name: /^Repeat$/ }))
    expect(bars()).toBe(second)
    await openModule('Circuit')
    await click(screen.getByRole('button', { name: /^Bell pair/ }))
    await openModule('Shots')
    expect(screen.getByText('No shots yet')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Repeat$/ }).disabled).toBe(true)
  })

  it('runs the reference circuit of code step 7 to (|00> + |01> + i|10> − i|11>)/2', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^Reference/ }))
    await act(async () => { fireEvent.change(screen.getByRole('slider'), { target: { value: '4' } }) })
    expect(readout()).toBe('0.5|00⟩ + 0.5|01⟩ + 0.5i|10⟩ − 0.5i|11⟩')
  })

  it('labels with qubit 0 on the left, unlike Qiskit', async () => {
    render(<SimulatorBuildLab />)
    await click(screen.getByRole('button', { name: /^X$/ }))
    await click(screen.getByRole('button', { name: /^Add X on 0/ }))
    expect(readout()).toBe('1|10⟩')
    expect(screen.getByText(/would print the same state as \|01⟩/)).toBeTruthy()
  })
})
