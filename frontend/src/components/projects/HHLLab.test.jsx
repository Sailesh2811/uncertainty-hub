/**
 * @vitest-environment jsdom
 *
 * HHL lab: the render path. The physics is pinned in lib/quantum/hhl.test.js;
 * this file covers what only shows up once the component is mounted: shots
 * sampled into a readout, the coach walking the whole story, settings that
 * throw a run away, and each module opening from its tab.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import HHLLab from './HHLLab.jsx'

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

afterEach(cleanup)

const click = async (el) => { await act(async () => { fireEvent.click(el) }) }
const openModule = (name) => click(screen.getByRole('tab', { name: new RegExp(name) }))
const readoutText = (container) => container.querySelector('.qrng-readout-value').textContent
const coach = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const queryCoachButton = (name) => within(document.querySelector('.qrng-coach')).queryByRole('button', { name: new RegExp(`^${name}`) })
const transportRun = () => within(document.querySelector('.qrng-transport')).getByRole('button', { name: /^Run$/ })
const mount = () => render(<HHLLab rng={mulberry32(3)} />)

describe('HHLLab', () => {
  it('opens on the textbook system with no run and an exact <Z> of 0.8', () => {
    const { container } = mount()
    expect(readoutText(container)).toBe('·')
    expect(container.querySelector('.qrng-readout-meta').textContent).toMatch(/exact ⟨Z⟩ = 0\.800/)
    expect(coachButton('Run 10,000 shots')).toBeTruthy()
  })

  it('reads <Z> off the kept shots, within its error bar', async () => {
    const { container } = mount()
    await click(transportRun())
    const z = parseFloat(readoutText(container))
    const se = parseFloat(container.querySelector('.qrng-readout-meta').textContent.match(/± ([\d.]+)/)[1])
    expect(Math.abs(z - 0.8)).toBeLessThan(4 * se)
    expect(container.querySelector('.qrng-readout-meta').textContent).toMatch(/of 10,000/)
  })

  it('throws the run away when the device changes, but not when the shot count does', async () => {
    const { container } = mount()
    await click(transportRun())
    await click(screen.getByRole('button', { name: '1,000' }))
    expect(readoutText(container)).not.toBe('·')
    await openModule('Clock')
    await click(screen.getByRole('button', { name: 'n = 3' }))
    expect(readoutText(container)).toBe('·')
  })

  it('walks the coach from a perfect device, through noise, to the ill-conditioned system', async () => {
    const { container } = mount()
    await click(coachButton('Run 10,000 shots'))
    expect(coach()).toMatch(/On a perfect device/)

    await click(coachButton('Give each CNOT 1% error and run'))
    expect(screen.getByRole('tab', { name: /Hardware/ }).getAttribute('aria-selected')).toBe('true')
    expect(container.querySelector('.hhl-sweep')).not.toBeNull()
    expect(readoutText(container)).not.toBe('·')
    if (queryCoachButton('Use')) await click(coachButton('Use'))

    await click(coachButton('Load the ill-conditioned system and run'))
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/κ = 19\.00/)
    expect(coach()).toMatch(/C = 0\.67 is above λ₁ = 0\.10/)

    await click(coachButton('Set C = 0.10 and run'))
    expect(readoutText(container)).not.toBe('·')
    if (queryCoachButton('Use')) await click(coachButton('Use'))
    // At n = 2 over 0 to 2.67 the clock alone reads 0.024: separate its share first.
    expect(coach()).toMatch(/Before blaming the noise: even a perfect device would read/)
    await click(coachButton('Cover 0 to 2.10, use 6 clock qubits and run'))
    expect(screen.getByRole('tab', { name: /Clock/ }).textContent).toMatch(/n = 6/)
    expect(coach()).toMatch(/ancilla flipped/)
    expect(queryCoachButton('')).toBeNull()
  })

  it('warns when the largest eigenvalue wraps, and widening the clock fixes it', async () => {
    const { container } = mount()
    await openModule('Clock')
    const slider = screen.getByText(/clock covers 0 to Λ/).closest('label').querySelector('input')
    await act(async () => { fireEvent.change(slider, { target: { value: '1.2' } }) })
    expect(container.querySelector('.qrng-lamps').textContent).toMatch(/λ₂ wraps/)
    expect(coach()).toMatch(/wraps round/)
    await click(coachButton('Cover 0 to 1.70 and run'))
    expect(container.querySelector('.qrng-lamps').textContent).not.toMatch(/wraps/)
    expect(readoutText(container)).not.toBe('·')
  })

  it('suggests a finer clock when eigenvalues fall between levels', async () => {
    mount()
    await click(screen.getByRole('button', { name: /Off the grid/ }))
    await click(coachButton('Run'))
    await click(coachButton('Set C = 0.46 and run'))
    // Off-grid at C = 0.46: <Z> without shot noise is 0.887 at n = 2 and first
    // comes within 0.03 of the exact 0.438 at n = 6 (code step 2 prints the table).
    expect(coach()).toMatch(/would read 0\.887 against the exact 0\.438, at fidelity 0\.902/)
    await click(coachButton('Use 6 clock qubits and run'))
    expect(screen.getByRole('tab', { name: /Clock/ }).textContent).toMatch(/n = 6/)
    expect(coach()).not.toMatch(/would read/)
  })

  it('opens every module from its tab, and draws a wire per clock qubit', async () => {
    const { container } = mount()
    expect(screen.getByText(/What HHL returns/)).toBeTruthy()
    await openModule('Clock')
    expect(screen.getByText(/Keep a run when/)).toBeTruthy()
    await click(screen.getByRole('button', { name: 'n = 4' }))
    await openModule('Hardware')
    const labels = [...container.querySelectorAll('.hhl-circuit-label')].map((el) => el.textContent)
    expect(labels).toEqual(expect.arrayContaining(['b', 'c0', 'c1', 'c2', 'c3', 'a']))
    expect(screen.getByText('CNOTs, all-to-all').nextSibling.textContent).toMatch(/^68/)
  })
})
