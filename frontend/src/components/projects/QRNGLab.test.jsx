/**
 * @vitest-environment jsdom
 *
 * QRNG lab — the render path.
 *
 * The maths is pinned in lib/quantum/qrng.test.js, which is where anything
 * about extractors or certification belongs. This file exists for the failures
 * that only appear once the component is mounted: a run that crashes on an
 * empty register, a control that leaves a stale grade on screen next to a
 * device that no longer exists, and the reveal animation writing state after
 * the component has gone.
 *
 * The rAF-driven reveal is the reason this is a DOM test at all — it is the one
 * part of the lab with no pure-logic equivalent.
 */

import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QRNGLab from './QRNGLab.jsx'

// The reveal runs on requestAnimationFrame against performance.now(). Driving
// both by hand keeps the test off the wall clock: a real 900ms animation in a
// test suite is 900ms of nothing.
let clock = 0
let callbacks = []

beforeEach(() => {
  clock = 0
  callbacks = []
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', cb => { callbacks.push(cb); return callbacks.length })
  vi.stubGlobal('cancelAnimationFrame', () => {})
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** Advance past the end of the reveal and drain every frame it scheduled. */
async function finishReveal() {
  await act(async () => {
    for (let i = 0; i < 12 && callbacks.length; i++) {
      clock += 200
      const pending = callbacks
      callbacks = []
      for (const cb of pending) cb(clock)
    }
  })
}

const runButton = () => screen.getByRole('button', { name: /^Run / })

async function runOnce() {
  await act(async () => { fireEvent.click(runButton()) })
  await finishReveal()
}

/** Open one of the lab's modules by its tab. Only one module is mounted at a time. */
async function openModule(name) {
  await act(async () => { fireEvent.click(screen.getByRole('tab', { name: new RegExp(name) })) })
}

describe('QRNGLab', () => {
  it('shows the console and the module tabs before anything is measured', () => {
    render(<QRNGLab />)
    expect(screen.getByText(/Source of the bits/)).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Extractor/ })).toBeTruthy()
    expect(screen.getByText(/Press Run to measure/)).toBeTruthy()
    expect(screen.getByText(/No shots yet/)).toBeTruthy()
  })

  it('certifies a clean 3-qubit build after a run', async () => {
    const { container } = render(<QRNGLab />)
    await runOnce()
    await openModule('Certify')
    await waitFor(() => expect(container.querySelector('.qrng-grade-title')).toBeTruthy())
    // Default build is fully wired and perfectly calibrated, so it must not be
    // reporting a failure.
    expect(container.querySelector('.qrng-grade-title').textContent).not.toBe('NOT CERTIFIED')
  })

  it('throws the results away when the build changes underneath them', async () => {
    render(<QRNGLab />)
    await runOnce()
    expect(screen.queryByText(/Latest numbers/)).toBeTruthy()

    // Turning a wire off makes the device a different device.
    await openModule('Hardware')
    await act(async () => { fireEvent.click(screen.getAllByTitle(/fair coin/)[0]) })
    expect(screen.queryByText(/Latest numbers/)).toBeNull()
  })

  it('survives a register with every gate switched off', async () => {
    const { container } = render(<QRNGLab />)
    await openModule('Hardware')
    for (const gate of screen.getAllByTitle(/Hadamard|fair coin/)) {
      await act(async () => { fireEvent.click(gate) })
    }
    await runOnce()
    await openModule('Certify')
    // No entropy anywhere: there is nothing to certify, so the lab must show
    // no grade at all rather than crash on a zero-width battery.
    expect(container.querySelector('.qrng-grade-title')).toBeNull()
  })

  it('predicts the seeded PRNG exactly, and the quantum source not at all', async () => {
    render(<QRNGLab />)

    await openModule('Attacker')
    await act(async () => { fireEvent.click(screen.getByText(/Reveal the prediction/)) })
    expect(screen.getByText(/No prediction possible/)).toBeTruthy()

    await openModule('Source')
    await act(async () => { fireEvent.click(screen.getByText('Seeded PRNG')) })
    await openModule('Attacker')
    await act(async () => { fireEvent.click(screen.getByText(/Reveal the prediction/)) })
    await runOnce()
    await waitFor(() => expect(screen.getByText(/8 of 8 predicted correctly/)).toBeTruthy())
  })

  // The calibration slider used to be dialled in radians on a 0.02 step from
  // 0.4, and no whole number of those steps lands on π/2 — so one drag stranded
  // the device permanently off a perfect Hadamard. It is in whole degrees now,
  // and 90° is a value the control can actually hold.
  it('can be dragged off calibration and put back on it', async () => {
    render(<QRNGLab />)
    await openModule('Hardware')
    const slider = screen.getByRole('slider', { name: /Gate angle/i })
    expect(screen.getAllByTitle(/fair coin/).length).toBeGreaterThan(0)

    fireEvent.change(slider, { target: { value: '70' } })
    expect(screen.queryAllByTitle(/fair coin/)).toHaveLength(0)
    expect(screen.getAllByTitle(/the angle is off/).length).toBeGreaterThan(0)

    fireEvent.change(slider, { target: { value: '90' } })
    expect(screen.getAllByTitle(/fair coin/).length).toBeGreaterThan(0)
  })

  it('offers a one-click way back to a perfect Hadamard', async () => {
    render(<QRNGLab />)
    await openModule('Hardware')
    expect(screen.queryByText(/Set back to 90/)).toBeNull()
    fireEvent.change(screen.getByRole('slider', { name: /Gate angle/i }), {
      target: { value: '55' },
    })
    fireEvent.click(screen.getByText(/Set back to 90/))
    expect(screen.getAllByTitle(/fair coin/).length).toBeGreaterThan(0)
  })

  // The tabs are the lab's only navigation, and they double as the progress
  // readout, so a module that quietly stops being listed is one the student
  // cannot reach.
  it('lists every module in the tabs and ticks them off as they are done', async () => {
    const { container } = render(<QRNGLab />)
    const rail = container.querySelector('.qrng-rail')
    expect(rail.querySelectorAll('.qrng-rail-step')).toHaveLength(6)
    // Source and hardware are already satisfied on a fresh mount; nothing else is.
    expect(rail.querySelectorAll('.qrng-rail-step.is-done')).toHaveLength(2)
    // "Use the bits" cannot open until there are bits to use.
    expect(screen.getByRole('tab', { name: /Use the bits/ }).disabled).toBe(true)

    await runOnce()
    await waitFor(() => {
      // Extractor, certify and "use the bits" all land after a clean run.
      expect(rail.querySelectorAll('.qrng-rail-step.is-done').length).toBeGreaterThanOrEqual(5)
    })
    expect(screen.getByRole('tab', { name: /Use the bits/ }).disabled).toBe(false)
  })

  it('walks the modules in order with Back and Next', async () => {
    render(<QRNGLab />)
    expect(screen.getByText(/Source of the bits/)).toBeTruthy()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^Hardware/ })) })
    expect(screen.getByText(/Qubits and hardware/)).toBeTruthy()
    expect(screen.queryByText(/Source of the bits/)).toBeNull()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /^Source/ })) })
    expect(screen.getByText(/Source of the bits/)).toBeTruthy()
  })

  it('names one next action, and the action does what it says', async () => {
    render(<QRNGLab />)
    // Before a run the coach points at the Run control.
    expect(screen.getByText(/Press Run to measure/)).toBeTruthy()

    // A partly wired register is the failure the coach has a one-click fix for.
    await openModule('Hardware')
    await act(async () => { fireEvent.click(screen.getAllByTitle(/fair coin/)[0]) })
    await runOnce()
    await waitFor(() => expect(screen.getByText(/Switch every gate on/)).toBeTruthy())
    await act(async () => { fireEvent.click(screen.getByText(/Switch every gate on/)) })
    expect(screen.getAllByTitle(/fair coin/)).toHaveLength(3)
  })

  it('walks the vendor tape when measuring one shot at a time', async () => {
    const { container } = render(<QRNGLab />)
    await act(async () => { fireEvent.click(screen.getByText('Vendor tape')) })
    const chips = () => [...container.querySelectorAll('.qrng-stream-values .qrng-chip')]
      .map(el => el.textContent)

    for (let i = 0; i < 4; i++) {
      await act(async () => { fireEvent.click(screen.getByText(/Measure once/)) })
    }
    // A tape that replayed its seed on every draw would show the same number
    // four times over.
    expect(new Set(chips()).size).toBeGreaterThan(1)
  })

  it('switching extractor re-certifies the same run without re-measuring', async () => {
    const { container } = render(<QRNGLab />)
    await runOnce()
    await openModule('Extractor')
    const valueOf = sel => Number(container.querySelector(sel).textContent.replace(/,/g, ''))
    const raw = valueOf('.qrng-pipe-stage:not(.is-out) .qrng-pipe-value')

    await act(async () => { fireEvent.click(screen.getByText('Von Neumann')) })
    await waitFor(() => {
      // Same input, ~quarter the output — and the run was not re-drawn.
      expect(valueOf('.qrng-pipe-stage:not(.is-out) .qrng-pipe-value')).toBe(raw)
      expect(valueOf('.qrng-pipe-stage.is-out .qrng-pipe-value')).toBeLessThan(raw / 3)
    })
  })
})
