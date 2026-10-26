import { describe, it, expect } from 'vitest'
import * as P from './pulses.js'
import { propagator, simulateGate, anharmRad } from '../research/pulseControl.js'
import { piPulseNs, rabiAngleDeg, leakage } from '../../components/chapters/figures/cryoMath.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('the two-level drive', () => {
  it('agrees with the cryogenics chapter: theta = 2 pi f t and the 20 ns pi pulse at 25 MHz', () => {
    expect(P.piPulseNs).toBe(piPulseNs)
    close(piPulseNs(25), 20)
    close(rabiAngleDeg(25, 20), 180)
    close(P.pulseAngle('square', 20, 25), Math.PI)
    close(P.amplitudeForAngleMHz('square', 20), 25)
  })

  it('Rabi formula: resonance reaches 1; 10 MHz off at 25 MHz reaches 0.862 at 26.9 MHz', () => {
    close(P.rabiP1(25, 0, 20), 1)
    close(P.rabiP1(25, 0, 10), 0.5)
    expect(P.maxP1(25, 10)).toBeCloseTo(0.862, 3)
    expect(P.generalizedRabiMHz(25, 10)).toBeCloseTo(26.93, 2)
    expect(P.rabiP1(25, 10, 20)).toBeCloseTo(0.850, 3)
    close(P.maxP1(25, 25), 0.5)
  })

  it('Ramsey: 0.5 MHz detuning gives a 2000 ns fringe', () => {
    close(P.ramseyPeriodNs(0.5), 2000)
    close(P.ramseyP1(0.5, 0), 1)
    close(P.ramseyP1(0.5, 1000), 0)
    close(P.ramseyP1(0.5, 500), 0.5)
  })
})

describe('envelopes', () => {
  it('the Gaussian is the research module\'s lifted Gaussian, area 10.70 ns at 20 ns, so a pi pulse peaks at 46.7 MHz', () => {
    expect(P.gaussianEnvelope(20).area).toBeCloseTo(10.705, 3)
    expect(P.amplitudeForAngleMHz('gaussian', 20)).toBeCloseTo(46.71, 2)
    expect(P.amplitudeForAngleMHz('gaussian', 10)).toBeCloseTo(93.41, 2)
    close(P.gaussianEnvelope(20).shape(10), 1)
    close(P.gaussianEnvelope(20).shape(0), 0)
  })

  it('at 10 ns, 250 MHz from the carrier, the square keeps 0.127 of its weight and the Gaussian 0.0070', () => {
    expect(P.spectrumAt(P.squareEnvelope(10), -250)).toBeCloseTo(0.127, 3)
    expect(P.spectrumAt(P.gaussianEnvelope(10), -250)).toBeCloseTo(0.0070, 4)
    close(P.spectrumAt(P.gaussianEnvelope(20), 0), 1, 1e-6)
  })
})

describe('the three-level propagator', () => {
  it('equals pulseControl.propagator for a Gaussian on resonance', () => {
    const a = P.evolve({ envelope: 'gaussian', tg: 20, rabiMHz: P.amplitudeForAngleMHz('gaussian', 20), alphaMHz: -250, beta: -0.5 }).U
    const b = propagator({ tg: 20, beta: -0.5, delta: anharmRad(-250) }).U
    for (let i = 0; i < 18; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(1e-5)
  })

  it('reduces to the Rabi formula when the third level is far away', () => {
    for (const d of [0, 5, 10]) {
      const r = P.pulseReport({ envelope: 'square', tg: 20, rabiMHz: 25, detMHz: d, alphaMHz: -50000 })
      expect(Math.abs(r.p1 - P.rabiP1(25, d, 20))).toBeLessThan(5e-4)
    }
  })

  it('a square 20 ns pi pulse at alpha = -250 MHz leaks 0.49%, against the chapter\'s schematic 1%', () => {
    const s = P.squareAtTime({ alphaMHz: -250, tg: 20 })
    expect(s.leakage).toBeCloseTo(4.88e-3, 4)
    expect(s.error).toBeCloseTo(6.52e-3, 4)
    close(leakage(25, -250), 0.01, 1e-12)
  })

  it('the Gaussian of the same area leaks 2.7e-5 with error 4.3e-3', () => {
    const g = P.gaussianAtTime({ alphaMHz: -250, tg: 20 })
    expect(g.leakage).toBeCloseTo(2.75e-5, 6)
    expect(g.error).toBeCloseTo(4.34e-3, 5)
  })

  it('leakage falls steeply with gate time, and faster with a stronger anharmonicity', () => {
    const at = (tg, a = -250) => P.gaussianAtTime({ alphaMHz: a, tg }).leakage
    expect(at(6)).toBeCloseTo(0.0407, 3)
    expect(at(10)).toBeCloseTo(3.08e-4, 5)
    expect(at(40)).toBeLessThan(2e-6)
    expect(at(20, -200)).toBeCloseTo(6.8e-5, 6)
    expect(at(20, -340)).toBeCloseTo(8.6e-6, 7)
  })

  it('calibration finds the pi amplitudes: 46.69 MHz Gaussian, 24.96 MHz square', () => {
    expect(P.findPiAmplitude({ envelope: 'gaussian', tg: 20, alphaMHz: -250 })).toBeCloseTo(46.69, 2)
    expect(P.findPiAmplitude({ envelope: 'square', tg: 20, alphaMHz: -250 })).toBeCloseTo(24.96, 2)
  })
})

describe('DRAG at 20 ns, alpha = -250 MHz', () => {
  const d = P.dragReport({ alphaMHz: -250, tg: 20 })

  it('beta = -1/2 cuts the error 230-fold and the leakage only fourfold', () => {
    expect(d.firstOrder.error).toBeCloseTo(1.88e-5, 7)
    expect(d.firstOrder.leakage).toBeCloseTo(6.79e-6, 8)
    expect(d.gaussian.error / d.firstOrder.error).toBeCloseTo(230.6, 0)
    expect(d.gaussian.leakage / d.firstOrder.leakage).toBeCloseTo(4.04, 2)
  })

  it('the best beta for the gate is -0.497, next to -1/2; the best for leakage alone is -1', () => {
    expect(d.optimal.beta).toBeCloseTo(-0.497, 3)
    expect(d.optimal.error).toBeCloseTo(1.863e-5, 8)
    expect(d.minLeak.beta).toBeCloseTo(-1.0, 2)
    expect(d.minLeak.leakage).toBeLessThan(2e-10)
    const at1 = simulateGate({ delta: anharmRad(-250), tg: 20, beta: -1 })
    expect(at1.error).toBeCloseTo(4.43e-3, 5)
  })

  it('beta = -1 puts a spectral zero on the 1 to 2 transition', () => {
    const at = (beta) => P.dragSpectrumAt({ tg: 20, alphaMHz: -250, beta, fMHz: -250 })
    expect(at(0)).toBeCloseTo(P.spectrumAt(P.gaussianEnvelope(20), -250), 9)
    expect(at(-0.5)).toBeCloseTo(at(0) / 2, 5)
    expect(at(-1)).toBeLessThan(2e-6)
  })

  it('from square to Gaussian with DRAG, leakage falls about 720-fold', () => {
    const s = P.squareAtTime({ alphaMHz: -250, tg: 20 })
    expect(s.leakage / d.firstOrder.leakage).toBeCloseTo(719, -1)
  })

  it('at 10 ns DRAG still helps, 55-fold, and the best beta drifts to -0.487', () => {
    const d10 = P.dragReport({ alphaMHz: -250, tg: 10 })
    expect(d10.gaussian.error).toBeCloseTo(0.0172, 4)
    expect(d10.firstOrder.error).toBeCloseTo(3.11e-4, 6)
    expect(d10.gaussian.error / d10.firstOrder.error).toBeCloseTo(55.3, 0)
    expect(d10.optimal.beta).toBeCloseTo(-0.487, 3)
  })
})

describe('calibration data', () => {
  it('the Rabi sweep fit lands within 0.05 MHz of the true pi amplitude', () => {
    const fit = P.fitRabi(P.rabiSweep({ seed: 1 }))
    expect(fit).toBeCloseTo(46.68, 2)
    expect(Math.abs(fit - 46.687)).toBeLessThan(0.05)
  })

  it('the Ramsey fit recovers 0.500 MHz', () => {
    expect(P.fitRamsey(P.ramseyData({ seed: 1 }))).toBeCloseTo(0.500, 3)
  })
})

describe('cross-resonance', () => {
  const rates = { zx: 2, ix: 1, zi: 0.5, zz: 0.1 }

  it('a pure ZX drive makes ZX90 in 125 ns at 2 MHz, echoed or not', () => {
    close(P.crTimeNs(2), 125)
    expect(P.crGate({ zx: 2 }).fidelity).toBeCloseTo(1, 10)
    expect(P.crGate({ zx: 2, echo: true }).fidelity).toBeCloseTo(1, 10)
  })

  it('with IX, ZI and ZZ errors the plain pulse falls to 0.856 and the echo restores 0.99983', () => {
    expect(P.crGate(rates).fidelity).toBeCloseTo(0.856, 3)
    expect(P.crGate({ ...rates, echo: true }).fidelity).toBeCloseTo(0.99983, 5)
    expect(P.crGate({ ...rates, ix: 2 }).fidelity).toBeCloseTo(0.584, 3)
    expect(P.crGate({ ...rates, ix: 2, echo: true }).fidelity).toBeCloseTo(0.99983, 5)
  })

  it('virtual Z: Z(theta) R_phi = R_(phi + theta) Z(theta)', () => {
    const th = 0.7, phi = 0.3
    const lhs = P.matMul(P.rz(th), P.axisRotation(phi, Math.PI / 2))
    const rhs = P.matMul(P.axisRotation(phi + th, Math.PI / 2), P.rz(th))
    expect(P.gateFidelity(lhs, rhs)).toBeCloseTo(1, 12)
  })
})
