import { describe, it, expect } from 'vitest'
import {
  STATES, STATE_KEYS, bloch, poincare, linearAt, nameOf, overlap, through, plateRotation, sphereAngle,
  pbs, extinctionError, measureIn, passiveReceiver, misalignment, angleForError, driftErrors,
  beatGain, beatTerm, quadratureSnr, dB, DETECTORS, darkPerGate, etaTotal, clickProbability,
  bb84Clicks, lossForQber, jitterSpill, afterpulseError, measuredRate, GYS, transmittance, darkCrossoverDb,
} from './polarisation.js'
import { linkObservables } from '../quantum/qkdPipeline.js'

const close = (a, b, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(eps)

describe('polarisation states', () => {
  it('puts the six states on the axes of the Bloch sphere', () => {
    const want = { H: [0, 0, 1], V: [0, 0, -1], D: [1, 0, 0], A: [-1, 0, 0], R: [0, 1, 0], L: [0, -1, 0] }
    for (const k of STATE_KEYS) bloch(STATES[k]).forEach((x, i) => close(x, want[k][i]))
    // Poincaré is the same sphere with S1 = z, S2 = x, S3 = y.
    expect(poincare(STATES.D).map((x) => Math.round(x))).toEqual([0, 1, 0])
    expect(poincare(STATES.R).map((x) => Math.round(x))).toEqual([0, 0, 1])
  })

  it('makes orthogonal states opposite and conjugate bases unbiased', () => {
    close(overlap(STATES.H, STATES.V), 0)
    close(overlap(STATES.D, STATES.H), 0.5)
    close(overlap(STATES.R, STATES.D), 0.5)
    close(sphereAngle(STATES.H, STATES.V), 180)
  })

  it('doubles physical angles on the sphere', () => {
    const b = bloch(linearAt(30))
    expect(b.map((x) => x.toFixed(2))).toEqual(['0.87', '0.00', '0.50'])
    close(measureIn(linearAt(30), 'HV'), 0.75)
  })
})

describe('wave plates and the beam splitter', () => {
  it('turns H and D into the named states', () => {
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 22.5 }]))).toBe('D')
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 45 }]))).toBe('V')
    expect(nameOf(through(STATES.H, [{ type: 'qwp', angle: -45 }]))).toBe('R')
    expect(nameOf(through(STATES.H, [{ type: 'qwp', angle: 45 }]))).toBe('L')
    expect(nameOf(through(STATES.D, [{ type: 'qwp', angle: 0 }]))).toBe('R')
    expect(nameOf(through(STATES.R, [{ type: 'qwp', angle: 45 }]))).toBe('H')
    expect(nameOf(through(STATES.H, [{ type: 'hwp', angle: 45 }, { type: 'hwp', angle: 22.5 }]))).toBe('A')
  })

  it('describes a plate as a turn about the axis at twice its angle', () => {
    expect(plateRotation('hwp', 22.5)).toEqual({ turn: 180, axisAngle: 45 })
    expect(plateRotation('qwp', 45)).toEqual({ turn: 90, axisAngle: 90 })
  })

  it('measures every basis with a plate and a PBS', () => {
    for (const [k, basis] of [['H', 'HV'], ['D', 'DA'], ['R', 'RL']]) close(measureIn(STATES[k], basis), 1)
    for (const [k, basis] of [['V', 'HV'], ['A', 'DA'], ['L', 'RL']]) close(measureIn(STATES[k], basis), 0)
    close(measureIn(STATES.H, 'RL'), 0.5)
  })

  it('leaks 1/(1 + ER) through a finite extinction ratio', () => {
    expect((100 * extinctionError(30)).toFixed(4)).toBe('0.0999')
    expect((100 * extinctionError(20)).toFixed(2)).toBe('0.99')
    close(pbs(STATES.H, 30).reflect, extinctionError(30))
  })

  it('gives the passive receiver probabilities', () => {
    const h = passiveReceiver(STATES.H)
    expect([h.H, h.V, h.D, h.A].map((x) => x.toFixed(2))).toEqual(['0.50', '0.00', '0.25', '0.25'])
    const d = passiveReceiver(STATES.D)
    expect([d.H, d.V, d.D, d.A].map((x) => x.toFixed(2))).toEqual(['0.25', '0.25', '0.50', '0.00'])
    const r = passiveReceiver(STATES.R)
    expect([r.H, r.V, r.D, r.A].map((x) => x.toFixed(2))).toEqual(['0.25', '0.25', '0.25', '0.25'])
  })
})

describe('fibre drift', () => {
  it('gives sin²(Δ/2) and inverts it', () => {
    expect((100 * misalignment(20)).toFixed(2)).toBe('3.02')
    close(misalignment(90), 0.5)
    expect(angleForError(0.033).toFixed(1)).toBe('20.9')
    expect((angleForError(0.033) / 2).toFixed(1)).toBe('10.5')
    expect(angleForError(0.01).toFixed(1)).toBe('11.5')
  })

  it('leaves H/V alone under a turn about S1', () => {
    const e = driftErrors(20)
    close(e.HV, 0)
    close(e.DA, misalignment(20))
    close(driftErrors(90).DA, 0.5)
  })
})

describe('linear detection', () => {
  it('gives the beat gain and the 3 dB heterodyne price', () => {
    close(beatGain(1e-9, 1e-3), 2000, 1e-6)
    expect(beatTerm(1e-9, 1e-3).toExponential(2)).toBe('2.00e-6')
    expect(dB(beatGain(1e-9, 1e-3)).toFixed(1)).toBe('33.0')
    const s = quadratureSnr(10)
    close(s.homodyne, 40, 1e-9)
    close(s.heterodyne, 20, 1e-9)
    expect([dB(s.homodyne).toFixed(1), dB(s.heterodyne).toFixed(1)]).toEqual(['16.0', '13.0'])
    expect([s.homodyneVar, s.heterodyneVar]).toEqual([0.5, 1])
  })
})

describe('photon counters and the click model', () => {
  it('turns detector numbers into gates, dead time, jitter and afterpulse error', () => {
    expect(darkPerGate(DETECTORS.ingaas).toExponential(2)).toBe('1.00e-6')
    expect(darkPerGate(DETECTORS.snspd).toExponential(2)).toBe('1.00e-8')
    close(measuredRate(1e5, DETECTORS.ingaas.dead), 5e4, 1e-6)
    expect((100 * jitterSpill(200e-12, 1e-9)).toFixed(2)).toBe('1.24')
    expect((100 * jitterSpill(350e-12, 1e-9)).toFixed(1)).toBe('15.3')
    expect(jitterSpill(30e-12, 1e-9)).toBeLessThan(1e-20)
    expect((100 * afterpulseError(0.05)).toFixed(2)).toBe('2.38')
  })

  it('matches the QKD in Practice model when there are no afterpulses', () => {
    const want = linkObservables(50, 0.5)
    const got = bb84Clicks({ mu: 0.5, eta: transmittance(50), y0: GYS.y0, ed: GYS.ed })
    close(got.Q, want.Q, 1e-15)
    close(got.E, want.E, 1e-15)
    expect(got.Q.toExponential(2)).toBe('2.01e-3')
    expect((100 * got.E).toFixed(2)).toBe('3.34')
    expect((100 * clickProbability(0.5, 0.1, 1e-6)).toFixed(2)).toBe('4.88')
  })

  it('gives the 20 dB link and the reach of each detector', () => {
    const ing = DETECTORS.ingaas
    const sn = DETECTORS.snspd
    const a = bb84Clicks({ mu: 0.5, eta: etaTotal(20, ing.eta), y0: darkPerGate(ing), ed: 0.01, ap: ing.ap })
    expect(a.signal.toExponential(2)).toBe('5.00e-4')
    expect(a.Q.toExponential(2)).toBe('5.26e-4')
    expect((100 * a.E).toFixed(2)).toBe('3.43')
    const b = bb84Clicks({ mu: 0.5, eta: etaTotal(20, ing.eta), y0: darkPerGate(ing), ed: 0.01 })
    expect((100 * b.E).toFixed(2)).toBe('1.10')
    const c = bb84Clicks({ mu: 0.5, eta: etaTotal(20, sn.eta), y0: darkPerGate(sn), ed: 0.01 })
    expect((100 * c.E).toFixed(2)).toBe('1.00')
    expect(c.Q.toExponential(2)).toBe('4.49e-3')
    expect((c.signal / a.signal).toFixed(2)).toBe('8.98')
    expect(lossForQber(ing).toFixed(1)).toBe('39.9')
    expect(lossForQber(sn).toFixed(1)).toBe('70.6')
    expect(Math.round(lossForQber(ing) / 0.2)).toBe(200)
    expect(Math.round(lossForQber(sn) / 0.2)).toBe(353)
    expect(darkCrossoverDb(0.5, ing.eta, darkPerGate(ing)).toFixed(1)).toBe('47.0')
  })
})
