/**
 * @vitest-environment jsdom
 *
 * Scheduling lab: the render path. The physics is pinned in
 * lib/quantum/scheduling.test.js; this file covers what only shows up once
 * the component is mounted: the coach walking the whole story with each
 * button doing what it says, settings that throw results away, and each
 * module opening from its tab.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import QAOALogisticsLab from './QAOALogisticsLab.jsx'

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
const coach = () => document.querySelector('.qrng-coach-text').textContent
const coachButton = (name) => within(document.querySelector('.qrng-coach')).getByRole('button', { name: new RegExp(`^${name}`) })
const readout = () => parseFloat(document.querySelector('.qrng-readout-value').textContent)
const meta = () => document.querySelector('.qrng-readout-meta').textContent
const transportRun = () => within(document.querySelector('.qrng-transport')).getByRole('button', { name: /^Run/ })
const mount = () => render(<QAOALogisticsLab rng={mulberry32(4)} />)

describe('QAOALogisticsLab', () => {
  it('opens at λ = 0, where the empty schedule is the cheapest state', () => {
    mount()
    expect(coach()).toMatch(/At λ = 0 an illegal schedule is cheapest: · · ·/)
    expect(coach()).toMatch(/λ\* = 1\/3/)
    expect(screen.getByText('Cheapest state illegal')).toBeTruthy()
    expect(meta()).toMatch(/random legal guess 25\.0%/)
    expect(meta()).toMatch(/random bits 3\.1%/)
  })

  it('walks the whole story, each coach button doing what it says', async () => {
    mount()
    await click(coachButton('Set λ to 1'))
    expect(screen.getByText('Cheapest state legal')).toBeTruthy()
    expect(coach()).toMatch(/not tuned/)

    await click(coachButton('Optimise p = 1'))
    expect(coach()).toMatch(/Tuned: 9% of shots are legal/)

    await click(coachButton('Sweep λ at p = 1'))
    expect(screen.getByRole('tab', { name: /Penalty/ }).getAttribute('aria-selected')).toBe('true')
    expect(document.querySelector('.jss-chart')).toBeTruthy()
    expect(coach()).toMatch(/peaks at λ = 30 \(33%\)/)

    await click(coachButton('Use λ = 30, tuned at p = 1'))
    expect(readout()).toBeGreaterThan(32)
    expect(readout()).toBeLessThan(34)
    expect(coach()).toMatch(/needs no penalty/)

    await click(coachButton('Switch to the XY mixer and optimise'))
    expect(screen.getByText('Stays legal')).toBeTruthy()
    expect(readout()).toBeGreaterThan(90)
    expect(meta()).toMatch(/legal 100\.0%/)

    await click(coachButton('Run 2,000 shots'))
    expect(meta()).toMatch(/from 2,000 shots/)
    expect(coach()).toMatch(/every shot legal/)

    await click(coachButton('Use a realistic device'))
    expect(screen.getByText('1.0% CNOT error')).toBeTruthy()
    expect(meta()).not.toMatch(/from 2,000 shots/) // the device changed, so the shots went
    expect(coach()).toMatch(/needs 54 CNOTs/)
    expect(coach()).toMatch(/noise breaks the XY guarantee/)

    await click(coachButton('Compare both mixers at p = 1 to 3'))
    expect(screen.getByRole('tab', { name: /Hardware/ }).getAttribute('aria-selected')).toBe('true')
    const rows = document.querySelectorAll('.jss-compare tbody tr')
    expect(rows).toHaveLength(6)
    const best = document.querySelector('.jss-compare tr.is-best')
    expect(best).toBeTruthy()

    // Whatever wins, the coach offers it; using it leaves shots, then the end.
    if (/Use the/.test(coach())) {
      const label = within(document.querySelector('.qrng-coach')).getAllByRole('button')[0].textContent.trim()
      await click(coachButton(label))
      expect(document.querySelector('.jss-compare tr.is-best').textContent).toMatch(/current/)
    }
    expect(coach()).toMatch(/The model predicts/)
    await click(coachButton('Run 2,000 shots'))
    expect(coach()).toMatch(/keep only the legal ones/)
    expect(coach()).toMatch(/no quantum advantage is known/)
    await click(coachButton('Add a job'))
    expect(screen.getByRole('tab', { name: /Encoding/ }).textContent).toMatch(/8 qubits/)
  })

  it('throws shots away when λ, the mixer or the jobs change, but not when the shot count does', async () => {
    mount()
    await click(transportRun())
    expect(meta()).toMatch(/from 2,000 shots/)
    fireEvent.change(document.querySelector('.qrng-transport input[type="range"]'), { target: { value: '500' } })
    expect(meta()).toMatch(/from 2,000 shots/)
    await openModule('Penalty')
    fireEvent.change(within(document.querySelector('.qrng-module')).getByRole('slider'), { target: { value: '5' } })
    expect(meta()).not.toMatch(/shots/)

    await click(transportRun())
    await openModule('Circuit')
    await click(screen.getByRole('button', { name: /^XY mixer/ }))
    expect(meta()).not.toMatch(/from/)

    await click(transportRun())
    await openModule('Encoding')
    await click(screen.getByRole('button', { name: 'Add a job' }))
    expect(meta()).not.toMatch(/from/)
    expect(screen.getByRole('tab', { name: /Encoding/ }).textContent).toMatch(/8 qubits/)
  })

  it('shows λ* for both objectives and switches between them', async () => {
    mount()
    expect(screen.getByRole('button', { name: /^Sum of squares/ }).textContent).toMatch(/λ\* = 28/)
    await click(screen.getByRole('button', { name: /^Sum of squares/ }))
    expect(coach()).toMatch(/λ\* = 28/)
    expect(coach()).toMatch(/B A ·/)
    await click(coachButton('Set λ to 29'))
    expect(screen.getByText('Cheapest state legal')).toBeTruthy()
  })

  it('opens every module from its tab, and draws the circuit and the landscape', async () => {
    mount()
    await openModule('Penalty')
    expect(screen.getByText(/Sweep λ from 0 to 60/)).toBeTruthy()
    await openModule('Circuit')
    expect(document.querySelector('.mc-land')).toBeTruthy()
    expect(document.querySelectorAll('.mc-circuit-zz')).toHaveLength(15)
    await click(screen.getByRole('button', { name: /^XY mixer/ }))
    expect(screen.getByText(/one full period in γ: 2π\/8/)).toBeTruthy()
    await openModule('Hardware')
    expect(screen.getByText(/Compare both mixers/)).toBeTruthy()
    await openModule('Encoding')
    expect(document.querySelector('.jss-qubo')).toBeTruthy()
  })
})
