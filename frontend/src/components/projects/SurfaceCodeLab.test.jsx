/**
 * @vitest-environment jsdom
 *
 * Surface-code lab: the render path. The code, the decoder and the threshold
 * are pinned in lib/quantum/surfaceCode.test.js; this file covers what only
 * exists once the component is mounted: the lattice drawing, the modules, the
 * coach's one-click actions, and results being thrown away when the device
 * under them changes.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import SurfaceCodeLab from './SurfaceCodeLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const settle = async (ms = 80) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(name) })
const transportButton = (name) => within(document.querySelector('.qrng-transport')).getByRole('button', { name: new RegExp(name) })
const verdict = () => document.querySelector('.sc-verdict')?.textContent ?? ''

describe('SurfaceCodeLab', () => {
  it('opens on a quiet distance-3 lattice with nine data qubits', () => {
    const { container } = render(<SurfaceCodeLab />)
    expect(container.querySelectorAll('.scl-qubit').length).toBe(9)
    expect(container.querySelectorAll('.scl-stab').length).toBe(4)
    expect(container.querySelectorAll('.scl-qubit.is-error').length).toBe(0)
    expect(screen.getByText(/9 data, 8 ancilla, 17 in all/)).toBeTruthy()
    expect(screen.getByText(/distance 3, corrects any 1/)).toBeTruthy()
  })

  it('grows the lattice with the distance and clears what was painted', async () => {
    const { container } = render(<SurfaceCodeLab />)
    await click(container.querySelector('.scl-qubit-hit'))
    expect(container.querySelectorAll('.scl-qubit.is-error').length).toBe(1)
    await click(transportButton('d = 5'))
    expect(container.querySelectorAll('.scl-qubit').length).toBe(25)
    expect(container.querySelectorAll('.scl-qubit.is-error').length).toBe(0)
    expect(screen.getByText(/25 data, 24 ancilla, 49 in all/)).toBeTruthy()
  })

  it('lights a stabilizer for one error and corrects it', async () => {
    const { container } = render(<SurfaceCodeLab />)
    // The top left qubit has a single Z owner, so it lights exactly one check.
    await click(container.querySelector('.scl-qubit-hit'))
    expect(container.querySelectorAll('.scl-stab.is-lit').length).toBe(1)
    await click(coachButton('Decode and correct'))
    expect(verdict()).toMatch(/Corrected/)
    expect(container.querySelectorAll('.sc-correction-ring').length).toBe(1)
    expect(container.querySelectorAll('.scl-residual-ring').length).toBe(0)
  })

  it('paints the smallest failure and the decoder walks into it', async () => {
    const { container } = render(<SurfaceCodeLab />)
    await click(screen.getByRole('button', { name: /Paint the smallest failure \(2 errors\)/ }))
    expect(container.querySelectorAll('.scl-qubit.is-error').length).toBe(2)
    await click(transportButton('Decode and correct'))
    expect(verdict()).toMatch(/Logical error/)
    // Two errors plus a one-qubit correction leave a weight-3 residual: the
    // logical operator itself.
    expect(container.querySelectorAll('.scl-residual-ring').length).toBe(3)
  })

  it('overlays the shortest logical operator on request', async () => {
    const { container } = render(<SurfaceCodeLab />)
    expect(container.querySelector('.scl-logical-path')).toBe(null)
    await click(screen.getByRole('button', { name: /Show the shortest logical operator/ }))
    expect(container.querySelector('.scl-logical-path')).toBeTruthy()
    await click(screen.getByRole('button', { name: /Hide the shortest logical operator/ }))
    expect(container.querySelector('.scl-logical-path')).toBe(null)
  })

  it('throws a decode away as soon as the lattice changes under it', async () => {
    const { container } = render(<SurfaceCodeLab />)
    await click(container.querySelector('.scl-qubit-hit'))
    await click(transportButton('Decode and correct'))
    expect(verdict()).toMatch(/Corrected/)
    await click(container.querySelectorAll('.scl-qubit-hit')[4])
    expect(verdict()).toBe('')
    expect(container.querySelectorAll('.sc-correction-ring').length).toBe(0)
  })

  it('runs a device and reports whether it is below threshold', async () => {
    render(<SurfaceCodeLab />)
    await openModule('Hardware')
    await click(screen.getByRole('button', { name: /2024-class/ }))
    await settle(400)
    expect(screen.getByText(/per data qubit per round/)).toBeTruthy()
    expect(verdict()).toMatch(/Below threshold/)
    // The noisy chip lands the other side of the crossing.
    await click(screen.getByRole('button', { name: /Noisy chip/ }))
    await settle(400)
    expect(verdict()).toMatch(/Above threshold/)
  }, 20000)

  it('opens each module from its tab', async () => {
    const { container } = render(<SurfaceCodeLab />)
    await openModule('Threshold')
    expect(screen.getByRole('button', { name: /Run the threshold sweep/ })).toBeTruthy()
    await openModule('Hardware')
    expect(container.querySelector('.qrng-source-grid')).toBeTruthy()
    await openModule('Lattice')
    expect(container.querySelector('.scl-legend')).toBeTruthy()
  })
})
