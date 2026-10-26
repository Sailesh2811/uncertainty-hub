import { describe, it, expect } from 'vitest'
import {
  GAMMA_HZ_PER_T, detuningHz, fieldFromDetuning, ramseyP1, circuitP1, fringeSlope, blochAfterStep,
  phaseError, fieldError, sensitivity, ramseyContrast, spreadForT2Star, detuningEnsemble, ensembleContrast,
  echoPhase, echoPhaseMax, ramseyFieldPhase, relativeFieldError, optimalWait, budgetedError, phaseSpread,
  simulateScan, fitField,
} from './ramsey.js'

describe('ramsey.js', () => {
  it('uses the NV gyromagnetic ratio, 28.02 GHz/T', () => {
    expect(GAMMA_HZ_PER_T).toBeCloseTo(28.02e9, 0)
    expect(detuningHz(10e-6)).toBeCloseTo(280200, 6)
    expect(fieldFromDetuning(56040)).toBeCloseTo(2e-6, 15)
  })

  it('the circuit H, Rz(φ), H and the formula agree at every phase', () => {
    for (let k = 0; k <= 24; k += 1) {
      const phi = (k / 24) * 2 * Math.PI
      expect(circuitP1(phi)).toBeCloseTo(ramseyP1(phi), 12)
      const [, , z] = blochAfterStep(3, phi)
      expect((1 - z) / 2).toBeCloseTo(ramseyP1(phi), 12)
    }
  })

  it('the slope is C/2 at the steepest point and matches a finite difference', () => {
    expect(fringeSlope(Math.PI / 2, 0.8)).toBeCloseTo(0.4, 12)
    const h = 1e-6
    for (const phi of [0.3, 1.2, 2.5]) {
      expect(fringeSlope(phi, 0.7)).toBeCloseTo((ramseyP1(phi + h, 0.7) - ramseyP1(phi - h, 0.7)) / (2 * h), 6)
    }
  })

  it('the seeded spread of phase estimates follows 1/(C√N)', () => {
    for (const n of [100, 400, 1000]) {
      const s = phaseSpread({ shots: n, contrast: 1 })
      expect(Math.abs(s.sd / s.predicted - 1)).toBeLessThan(0.1)
    }
  })

  it('a Gaussian ensemble with σ = 1/(√2 π T2*) reproduces exp(−(τ/T2*)²)', () => {
    const t2 = 2e-6
    const ens = detuningEnsemble(t2, 4000, 7)
    for (const tau of [0.5e-6, 1e-6, 2e-6, 3e-6]) {
      expect(Math.abs(ensembleContrast(ens, tau) - ramseyContrast(tau, t2))).toBeLessThan(0.015)
    }
    expect(spreadForT2Star(t2)).toBeCloseTo(112539.5, 0)
  })

  it('the echo cancels a static field and collects 4γbτ at f = 1/τ', () => {
    expect(echoPhase(10e-6, 0, 4e-6)).toBe(0)
    expect(echoPhase(1e-6, 250e3, 4e-6)).toBeCloseTo(4 * GAMMA_HZ_PER_T * 1e-6 * 4e-6, 9)
    expect(echoPhaseMax(1e-6, 250e3, 4e-6)).toBeCloseTo(echoPhase(1e-6, 250e3, 4e-6), 9)
    expect(ramseyFieldPhase(1e-6, 250e3, 4e-6)).toBeCloseTo(0, 9)
    // the closed form agrees with a direct numerical integral, at any field phase
    for (const [f, theta] of [[180e3, 0.4], [400e3, 1.3], [90e3, 2.2]]) {
      const tau = 4e-6
      const M = 20000
      let s = 0
      for (let i = 0; i < M; i += 1) {
        const t = ((i + 0.5) / M) * tau
        s += (t < tau / 2 ? 1 : -1) * Math.sin(2 * Math.PI * f * t + theta) * (tau / M)
      }
      expect(echoPhase(1e-6, f, tau, theta)).toBeCloseTo(2 * Math.PI * GAMMA_HZ_PER_T * 1e-6 * s, 6)
    }
  })

  it('for a field at f the echo phase is largest at τ = 1/f', () => {
    const f = 125e3
    let best = 0
    let bestTau = 0
    for (let tau = 0.1e-6; tau <= 10e-6; tau += 0.01e-6) {
      const v = echoPhaseMax(1e-6, f, tau)
      if (v > best) { best = v; bestTau = tau }
    }
    expect(bestTau).toBeCloseTo(8e-6, 7)
  })

  it('the best wait is T2*/2 with no dead time, and T2*/√2 in the long dead-time limit', () => {
    expect(optimalWait(2e-6)).toBeCloseTo(1e-6, 12)
    expect(optimalWait(2e-6, 1)).toBeCloseTo(2e-6 / Math.SQRT2, 9)
    // the root is the minimum of the function it came from
    const t2 = 2e-6
    const dead = 2e-6
    const best = optimalWait(t2, dead)
    for (const d of [-0.05e-6, 0.05e-6]) {
      expect(relativeFieldError(best + d, t2, dead)).toBeGreaterThan(relativeFieldError(best, t2, dead))
    }
  })

  it('the field error and sensitivity are consistent', () => {
    expect(phaseError(0.5, 1e4)).toBeCloseTo(0.02, 12)
    expect(fieldError(0.5, 1e4, 1e-6) / phaseError(0.5, 1e4)).toBeCloseTo(1 / (2 * Math.PI * GAMMA_HZ_PER_T * 1e-6), 15)
    expect(sensitivity(0.5, 1e4, 1e-6)).toBeCloseTo(fieldError(0.5, 1e4, 1e-6) * Math.sqrt(0.01), 15)
    const r = budgetedError({ tauS: 1e-6, t2StarS: 2e-6, c0: 0.5, totalS: 1 })
    expect(r.shots).toBeCloseTo(1e6, 3)
    expect(r.sensitivity).toBeCloseTo(r.fieldError, 15)
  })

  it('a seeded scan fits the field back within its error bar', () => {
    const settings = { t2StarS: 10e-6, c0: 1 }
    const data = simulateScan(10e-6, settings, { tauMaxS: 4e-6, points: 41, shots: 200, seed: 1 })
    const fit = fitField(data, settings)
    expect(Math.abs(fit.field - 10e-6)).toBeLessThan(3 * fit.error)
    expect(fit.error).toBeGreaterThan(0)
    // a static field under the echo carries no information
    const echo = { echo: true, fHz: 0, t2S: 60e-6, c0: 1 }
    const flat = simulateScan(10e-6, echo, { tauMaxS: 4e-6, points: 41, shots: 200, seed: 1 })
    expect(fitField(flat, echo).error).toBe(Infinity)
  })
})
