/**
 * @vitest-environment jsdom
 *
 * qGAN lab: the render path. The physics is pinned in lib/quantum/qgan.test.js;
 * this file covers what only shows up once the component is mounted: training
 * driven through requestAnimationFrame, the coach walking the whole story,
 * settings that restart training, and pricing results that go stale.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QGANLab from './QGANLab.jsx'
import { mulberry32 } from '../../lib/quantum/qgan.js'

// Run every animation frame at once, so a Train press runs to the end.
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (cb) => { cb(0); return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => {})
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readout = (container) => parseFloat(container.querySelector('.qrng-readout-value').textContent)
const coach = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const meta = (container) => container.querySelector('.qrng-readout-meta').textContent
const mount = () => render(<QGANLab rng={mulberry32(1)} />)

describe('QGANLab', () => {
  it('opens untrained, far from the target, with the generator piled into bin 0', () => {
    const { container } = mount()
    expect(readout(container)).toBeGreaterThan(0.5)
    expect(meta(container)).toMatch(/epoch 0 of 300/)
    expect(coach()).toMatch(/almost all its probability sits in bin 0/)
    expect(coachButton('Train 300 epochs')).toBeTruthy()
  })

  it('walks the coach from training through shots to pricing with noise', async () => {
    const { container } = mount()
    await click(coachButton('Train 300 epochs'))
    expect(meta(container)).toMatch(/epoch 300 of 300/)
    expect(readout(container)).toBeLessThan(0.03)
    expect(coach()).toMatch(/D sits between/)

    await click(coachButton('Retrain with 256 shots'))
    expect(screen.getByRole('tab', { name: /Training/ }).getAttribute('aria-selected')).toBe('true')
    expect(meta(container)).toMatch(/epoch 300 of 300/)
    expect(screen.getByText(/5,700 circuits, 1,459,200 shots/)).toBeTruthy()
    expect(coach()).toMatch(/With 256 shots per evaluation TV stops at/)

    await click(coachButton('Price the call'))
    expect(screen.getByRole('tab', { name: /Pricing/ }).getAttribute('aria-selected')).toBe('true')
    expect(container.querySelector('.gan-sweep')).not.toBeNull()
    expect(coach()).toMatch(/On an ideal device amplitude estimation reaches ±/)

    await click(coachButton('Re-price at 0.5% CNOT error'))
    expect(coach()).toMatch(/At 0\.5% CNOT error the best schedule/)
    expect(coach()).toMatch(/ignored the noise would also be off by \+/)
  })

  it('one layer stalls on the normal target and the coach adds a layer', async () => {
    const { container } = mount()
    await click(screen.getByRole('button', { name: /^Normal/ }))
    await click(screen.getByRole('button', { name: 'L = 1' }))
    await click(coachButton('Train 300 epochs'))
    expect(readout(container)).toBeCloseTo(0.159, 2)
    expect(coach()).toMatch(/One layer of rotations and CZs cannot make this symmetric shape/)
    await click(coachButton('Use 2 layers'))
    expect(meta(container)).toMatch(/epoch 0 of 300/)
    expect(screen.getByText('9 = 3 × (L + 1)')).toBeTruthy()
  })

  it('ten epochs at a time, then changing the target restarts', async () => {
    const { container } = mount()
    await click(screen.getByRole('button', { name: /10 epochs/ }))
    expect(meta(container)).toMatch(/epoch 10 of 300/)
    expect(coachButton('Resume training')).toBeTruthy()
    await click(screen.getByRole('button', { name: /^Bimodal/ }))
    expect(meta(container)).toMatch(/epoch 0 of 300/)
  })

  it('a new strike throws the price away; the gate counts follow the depth', async () => {
    const { container } = mount()
    await click(coachButton('Train 300 epochs'))
    await openModule('Pricing')
    await click(screen.getByRole('button', { name: /^Estimate the price with 6,800 oracle calls/ }))
    expect(container.querySelector('.gan-sweep')).not.toBeNull()
    expect(screen.getByText('A 14, each Grover iterate Q 42')).toBeTruthy()
    await click(screen.getByRole('button', { name: '180' }))
    expect(container.querySelector('.gan-sweep')).toBeNull()
  })

  it('the generator module shows the loading cost honestly', async () => {
    mount()
    expect(screen.getByText(/6 CNOTs by uniformly controlled RY; Qiskit's StatePreparation needs 4/)).toBeTruthy()
    expect(screen.getByText(/exact 1,022 CNOTs, this ansatz 20 CZ/)).toBeTruthy()
  })
})
