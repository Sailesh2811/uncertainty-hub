/**
 * @vitest-environment jsdom
 *
 * Quantum kernel SVM lab: the render path. The kernels themselves are pinned
 * against Qiskit in lib/quantum/quantumKernel.test.js; this file covers what
 * only appears once the component is mounted: the modules, the coach's
 * one-click actions, the sampled run, and stale results being thrown away.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import QKernelLab from './QKernelLab.jsx'

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = (c) => c.querySelector('.qrng-readout-value').textContent
const meta = (c) => c.querySelector('.qrng-readout-meta').textContent

describe('QKernelLab', () => {
  it('opens on the ad hoc data with the exact quantum kernel separating it', () => {
    const { container } = render(<QKernelLab />)
    expect(readout(container)).toBe('100%')
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/Quantum ZZ ×2/)
    expect(document.querySelector('.qrng-lamps').textContent).toMatch(/exact kernel/)
    // The straight line is shown next to it, and it is far behind.
    expect(meta(container)).toMatch(/line 71%/)
  })

  it('estimates every entry from shots, which costs circuits and loses accuracy', async () => {
    const { container } = render(<QKernelLab />)
    await openModule('Shots and hardware')
    // 15 train points and 7 test: 105 train pairs plus 105 test pairs.
    expect(container.textContent).toMatch(/210/)
    await click(screen.getByRole('button', { name: /Estimate the kernel/ }))
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/1,000 shots per entry/)
    expect(meta(container)).toMatch(/exact kernel would give 100%/)
    // A matrix built from shots is no longer a kernel matrix.
    expect(container.querySelector('.qrng-attack-verdict').textContent).toMatch(/eigenvalue/)
  })

  it('shows the noise bias, and lets the student undo it', async () => {
    const { container } = render(<QKernelLab />)
    await click(coachButton('Estimate every entry'))
    await click(coachButton('Run it on a noisy device'))
    await openModule('Shots and hardware')
    const rows = [...container.querySelectorAll('.lab-facts tr')]
    const squashed = rows.find((r) => /is measured as/.test(r.textContent))
    // A true overlap of 0.9 comes back well below it on a noisy device.
    expect(parseFloat(squashed.querySelector('td').textContent)).toBeLessThan(0.85)
    expect(container.querySelector('.qrng-lamps').textContent).not.toMatch(/exact kernel/)
    await click(coachButton('Undo the squashing and run again'))
    const toggle = screen.getByRole('button', { name: /^Undo the squashing$/ })
    expect(toggle.className).toMatch(/qrng-btn-primary/)
  })

  it('drops the entangling block, which is the only classically hard part', async () => {
    const { container } = render(<QKernelLab />)
    await openModule('Feature map')
    await click(screen.getByRole('button', { name: /^ZZ, no entangling$/ }))
    expect(container.textContent).toMatch(/factorises/)
    const align = container.querySelector('.qrng-rail-note')
    expect(align).toBeTruthy()
    // Switching the kernel throws away any estimated run.
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/exact kernel/)
  })

  it('throws the run away when the data changes, and the baselines follow', async () => {
    const { container } = render(<QKernelLab />)
    await click(screen.getByRole('button', { name: /Estimate the kernel/ }))
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/shots per entry/)
    await openModule('Data')
    await click(screen.getByRole('button', { name: /^Blobs$/ }))
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/exact kernel/)
    // Blobs are what a straight line is for, and the quantum kernel is not.
    expect(meta(container)).toMatch(/line 100%/)
    expect(parseFloat(readout(container))).toBeLessThan(100)
  })

  it('opens each module from its tab', async () => {
    const { container } = render(<QKernelLab />)
    await openModule('Feature map')
    expect(container.querySelector('.qk-circuit svg')).toBeTruthy()
    expect(container.querySelectorAll('.qk-matrix').length).toBe(1)
    await openModule('Shots and hardware')
    expect(container.textContent).toMatch(/shots needed to tell two entries apart/)
    await openModule('Data')
    expect(screen.getByRole('button', { name: /Add class A/ })).toBeTruthy()
  })

  it('reaches the plane from the keyboard: the chosen tool at typed coordinates', async () => {
    const { container } = render(<QKernelLab />)
    await click(screen.getByRole('button', { name: /Probe/, pressed: false }))
    expect(screen.getByRole('button', { name: /Probe/, pressed: true })).toBeTruthy()
    fireEvent.change(screen.getByRole('spinbutton', { name: 'x' }), { target: { value: '3' } })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'y' }), { target: { value: '2' } })
    await click(screen.getByRole('button', { name: 'Probe this point' }))
    expect(container.textContent).toMatch(/Probed \(3\.00, 2\.00\)/)
  })
})
