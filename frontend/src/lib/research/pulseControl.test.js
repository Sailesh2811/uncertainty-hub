import { describe, it, expect, vi } from 'vitest'
import {
  anharmRad, propagator, simulateGate, optimizeBeta, calibrate, decoherenceError, cliffords,
  createRB, stepRB, summariseRB, idealX90, rbPulse, createTradeoff, stepTradeoff, optimumOf, fitDecay,
} from './pulseControl.js'

const D = anharmRad(-270)
vi.setConfig({ testTimeout: 60000 })

describe('the qutrit propagator', () => {
  it('is unitary to integration accuracy', () => {
    const { U } = propagator({ tg: 20, beta: -0.5, delta: D })
    for (let c = 0; c < 3; c++) {
      let s = 0
      for (let r = 0; r < 3; r++) s += U[(r * 3 + c) * 2] ** 2 + U[(r * 3 + c) * 2 + 1] ** 2
      expect(Math.abs(s - 1)).toBeLessThan(1e-6)
    }
  })

  it('matches a scipy time-sliced expm propagator', () => {
    // scratch rs24/ref.py: H(t) as in the module, 20,000 slices of expm at the
    // midpoint; 20 ns pi pulse, -270 MHz.
    //   beta = 0:    error 3.718116e-3, leakage 1.953039e-5
    //   beta = -0.5: error 1.396880e-5, leakage 5.132999e-6
    const g0 = simulateGate({ delta: D, tg: 20, beta: 0 })
    const g1 = simulateGate({ delta: D, tg: 20, beta: -0.5 })
    expect(g0.error).toBeCloseTo(3.718e-3, 5)
    expect(g0.leakage).toBeCloseTo(1.953e-5, 7)
    expect(g1.error).toBeCloseTo(1.397e-5, 7)
    expect(g1.leakage).toBeCloseTo(5.13e-6, 7)
  })

  it('a two-level system (no anharmonic level reachable) has no leakage', () => {
    expect(simulateGate({ delta: anharmRad(-50000), tg: 20, beta: 0 }).leakage).toBeLessThan(1e-9)
  })
})

describe('DRAG', () => {
  it('the best beta is the first-order value -1/2 for slow pulses and drifts for fast ones', () => {
    expect(optimizeBeta({ delta: D, tg: 20 }).beta).toBeCloseTo(-0.5, 1)
    expect(Math.abs(optimizeBeta({ delta: D, tg: 6 }).beta + 0.5)).toBeGreaterThan(0.01)
  })

  it('cuts the error by two orders of magnitude at 20 ns, and calibration helps further', () => {
    const g = simulateGate({ delta: D, tg: 20, beta: 0 }).error
    const d = simulateGate({ delta: D, tg: 20, beta: -0.5 }).error
    expect(g / d).toBeGreaterThan(100)
    expect(calibrate({ delta: D, tg: 20 }).error).toBeLessThan(d)
  })
})

it('decoherence: t/(6 T1) + t/(3 T2), the T1-limited case t/(3 T1)', () => {
  expect(decoherenceError(30, 60000, 78000)).toBeCloseTo(30 / 360000 + 30 / 234000, 15)
  expect(decoherenceError(30, 60000, 120000)).toBeCloseTo(30 / 180000, 15) // T2 = 2 T1
})

describe('randomized benchmarking', () => {
  it('the 24 Cliffords come out of Z X90 Z X90 Z', () => {
    expect(cliffords()).toHaveLength(24)
  })

  it('an ideal pulse survives every sequence; Pauli noise gives the analytic error per Clifford', () => {
    const clean = createRB({ pulse: idealX90(), sequences: 3 })
    while (!clean.done) stepRB(clean, 1e9)
    expect(summariseRB(clean).points.every((x) => Math.abs(x.survival - 1) < 1e-10)).toBe(true)
    const q = 0.003
    const noisy = createRB({ pulse: idealX90(), q, sequences: 4 })
    while (!noisy.done) stepRB(noisy, 1e9)
    expect(summariseRB(noisy).fit.epc).toBeCloseTo((1 - (1 - (4 * q) / 3) ** 2) / 2, 8)
  })

  it('leakage pulls the survival asymptote below 1/2 for a fast Gaussian pulse', () => {
    const pu = rbPulse({ delta: D, tg: 8, kind: 'gaussian' })
    const rb = createRB({ pulse: pu.U, sequences: 10, seed: 2 })
    while (!rb.done) stepRB(rb, 1e9)
    const s = summariseRB(rb)
    expect(s.fit.B).toBeLessThan(0.45)
    expect(s.leakPerClifford).toBeGreaterThan(1e-4)
  })

  it('the fit recovers a planted decay', () => {
    const ms = [1, 4, 16, 64, 256, 1024]
    const f = fitDecay(ms, ms.map((m) => 0.45 * 0.998 ** m + 0.5))
    expect(f.p).toBeCloseTo(0.998, 6)
    expect(f.B).toBeCloseTo(0.5, 5)
  })
})

describe('the gate-time trade-off', () => {
  it('has an optimum: leakage-limited when short, decoherence-limited when long', () => {
    const tr = createTradeoff({ delta: D, t1ns: 60000, t2ns: 78000, taus: [4, 8, 20, 75] })
    while (!tr.done) stepTradeoff(tr, 1e9)
    const g = optimumOf(tr.rows, 'gaussian')
    const c = optimumOf(tr.rows, 'calibrated')
    expect(c.tg).toBeLessThanOrEqual(g.tg)
    expect(tr.rows[0].gaussian).toBeGreaterThan(tr.rows[0].decoherence)
    expect(tr.rows[3].calibrated).toBeLessThan(tr.rows[3].decoherence)
  })
})
