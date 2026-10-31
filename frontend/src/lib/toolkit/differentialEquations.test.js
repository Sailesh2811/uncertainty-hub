import { describe, it, expect } from 'vitest'
import {
  decay, halfTime, integrate, stepDecay, decayError, oscillatorRhs, lcOmega, period, freeAmplitude, energy,
  regime, criticalGamma, characteristicRoots, dampedOmega, qFactor, homogeneous, steadyAmplitude, phaseLag,
  halfPowerPoints, absorbedPower, drivenExact, rabiP1, rabiMax, piPulseTime, deg,
} from './differentialEquations.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

// Integrate the oscillator finely with RK4 as an independent check on the
// closed forms.
const fine = (p, tEnd) => integrate(oscillatorRhs(p), [p.x0, p.v0], 0.0005, tEnd, 'rk4').at(-1).y[0]

describe('first order decay', () => {
  it('solves dx/dt = −x/τ and gives the half time τ ln 2', () => {
    close(decay(1, 100, 50), Math.exp(-0.5))
    close(halfTime(100), 69.3147, 3)
    close(decay(5, 0.5, 0.5), 5 * Math.exp(-1))
  })
})

describe('numerical steppers', () => {
  it('Euler is first order: halving h about halves the error', () => {
    close(stepDecay(0.1), 0.9 ** 10)
    close(stepDecay(0.5), 0.25)
    const r = decayError(0.1) / decayError(0.05)
    expect(r).toBeGreaterThan(1.9)
    expect(r).toBeLessThan(2.1)
  })

  it('RK4 is fourth order: halving h divides the error by about 16', () => {
    const r = decayError(0.1, 1, 'rk4') / decayError(0.05, 1, 'rk4')
    expect(r).toBeGreaterThan(15)
    expect(r).toBeLessThan(18)
    expect(decayError(0.1, 1, 'rk4')).toBeLessThan(1e-6)
  })

  it('Euler pumps energy into a free oscillator by (1 + h²ω0²) a step', () => {
    const end = integrate(oscillatorRhs({ w0: 1 }), [1, 0], 0.1, 10, 'euler').at(-1).y
    close(Math.hypot(end[0], end[1]), 1.01 ** 50)
    const rk = integrate(oscillatorRhs({ w0: 1 }), [1, 0], 0.1, 10, 'rk4').at(-1).y
    expect(Math.abs(Math.hypot(rk[0], rk[1]) - 1)).toBeLessThan(1e-5)
  })
})

describe('the free and damped oscillator', () => {
  it('turns initial conditions into amplitude and phase', () => {
    const r = freeAmplitude(3, 8, 2)
    close(r.C, 5)
    close(deg(r.phi), 53.1301, 3)
    close(period(2), Math.PI)
    close(energy(3, 8, 2), 0.5 * 64 + 0.5 * 4 * 9)
    close(energy(3, 8, 2), 0.5 * 4 * 25)
  })

  it('classifies the three regimes and finds the roots', () => {
    expect(regime(10, 1)).toBe('under')
    expect(regime(10, 20)).toBe('critical')
    expect(regime(10, 25)).toBe('over')
    close(criticalGamma(10), 20)
    const [a, b] = characteristicRoots(10, 25)
    close(a.re, -5)
    close(b.re, -20)
    const [u] = characteristicRoots(10, 1)
    close(u.re, -0.5)
    close(u.im, Math.sqrt(99.75))
    close(dampedOmega(10, 1), 9.9875, 4)
    close(qFactor(10, 1), 10)
  })

  it('matches a fine RK4 run in all three regimes', () => {
    for (const gamma of [0, 1, 20, 25]) {
      const p = { x0: 0.5, v0: 2, w0: 10, gamma }
      expect(homogeneous(2, 0.5, 2, 10, gamma)).toBeCloseTo(fine(p, 2), 7)
    }
  })
})

describe('the driven oscillator', () => {
  it('peaks at Q times the static amplitude, 90° behind the drive', () => {
    close(steadyAmplitude(10, 1, 1, 0), 0.01)
    close(steadyAmplitude(10, 1, 1, 10), 0.1)
    close(steadyAmplitude(10, 1, 1, 10) / steadyAmplitude(10, 1, 1, 0), qFactor(10, 1))
    close(deg(phaseLag(10, 1, 10)), 90)
    expect(deg(phaseLag(10, 1, 1))).toBeLessThan(1)
    expect(deg(phaseLag(10, 1, 20))).toBeGreaterThan(170)
  })

  it('has half-power points exactly γ apart', () => {
    const [lo, hi] = halfPowerPoints(10, 1)
    close(hi - lo, 1)
    close(lo, 9.5125, 4)
    const peak = absorbedPower(10, 1, 1, 10)
    close(peak, 0.5)
    close(absorbedPower(10, 1, 1, lo) / peak, 0.5)
    close(absorbedPower(10, 1, 1, hi) / peak, 0.5)
    expect(absorbedPower(10, 1, 1, 9.9)).toBeLessThan(peak)
    expect(absorbedPower(10, 1, 1, 10.1)).toBeLessThan(peak)
    // The amplitude squared is close to half there too, since Q = 10.
    const a2 = steadyAmplitude(10, 1, 1, 10) ** 2
    expect(Math.abs(steadyAmplitude(10, 1, 1, hi) ** 2 / a2 - 0.5)).toBeLessThan(0.06)
  })

  it('the exact driven solution agrees with RK4, including undamped resonance', () => {
    for (const p of [
      { x0: 1, v0: 0, w0: 10, gamma: 1, f: 1, w: 9 },
      { x0: 0.5, v0: 2, w0: 10, gamma: 20, f: 1, w: 3 },
      { x0: 0.5, v0: 2, w0: 10, gamma: 25, f: 1, w: 3 },
      { x0: 0, v0: 0, w0: 5, gamma: 0, f: 1, w: 5 },
    ]) {
      expect(drivenExact(3, p)).toBeCloseTo(fine(p, 3), 7)
    }
  })
})

describe('quantum examples', () => {
  it('an LC circuit of 1 nH and 0.5 pF rings at 7.12 GHz', () => {
    close(lcOmega(1e-9, 0.5e-12) / (2 * Math.PI) / 1e9, 7.1176, 3)
  })

  it('Rabi: a 10 MHz drive has a 50 ns π pulse; detuning Δ = Ω caps P1 at 0.5', () => {
    const O = 2 * Math.PI * 10e6
    close(piPulseTime(O) * 1e9, 50)
    close(rabiP1(50e-9, O), 1)
    close(rabiMax(O, O), 0.5)
    const W = Math.hypot(O, O)
    close(rabiP1(Math.PI / W, O, O), 0.5)
  })
})
