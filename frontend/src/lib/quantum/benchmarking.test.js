import { describe, it, expect } from 'vitest'
import {
  errorFromP, pFromError, avgFromProcess, processFromAvg, rotX, twirl, avgFidelityOf, overRotationError,
  cliffordRotations, noiseChannel, errorOf, repeatedInfidelity, spamA, directError, survivalCurve,
  simulateRB, RB_SHORT_LENGTHS, interleavedEstimate, simulateInterleaved, xebUnderDepolarising, xebCircuit,
  xebRun, layerFidelity, haarU4, qvCircuitProbs, heavyOutputProbability, qvTest, quantumVolume,
  fidelityNeeded, QV_ASYMPTOTE, qvCnots, predictedFidelity,
} from './benchmarking.js'
import { mulberry32 } from '../research/pulseControl.js'

describe('conversions', () => {
  it('r = (d − 1)(1 − p)/d and back', () => {
    expect(errorFromP(0.996)).toBeCloseTo(0.002, 12)
    expect(errorFromP(0.98, 4)).toBeCloseTo(0.015, 12)
    expect(pFromError(errorFromP(0.97))).toBeCloseTo(0.97, 12)
    expect(avgFromProcess(0.99, 4)).toBeCloseTo(0.992, 12)
    expect(processFromAvg(0.992, 4)).toBeCloseTo(0.99, 12)
  })
})

describe('the Clifford group and twirling', () => {
  it('has 24 distinct orthogonal Bloch rotations', () => {
    const C = cliffordRotations()
    expect(C).toHaveLength(24)
    const keys = new Set(C.map((M) => M.flat().map((x) => Math.round(x)).join(',')))
    expect(keys.size).toBe(24)
    for (const M of C) for (const row of M) expect(row.reduce((a, x) => a + x * x, 0)).toBeCloseTo(1, 9)
  })

  it('twirls an over-rotation to p I with the same average fidelity', () => {
    const T = twirl(rotX(0.1))
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      expect(T[i][j]).toBeCloseTo(i === j ? (1 + 2 * Math.cos(0.1)) / 3 : 0, 12)
    }
    expect(T[0][0]).toBeCloseTo(0.99667, 5)
    expect(avgFidelityOf(T)).toBeCloseTo(avgFidelityOf(rotX(0.1)), 12)
    expect(avgFidelityOf(T)).toBeCloseTo(0.99833, 5)
    expect(overRotationError(0.1)).toBeCloseTo(0.00167, 5)
    expect(errorOf({ theta: 0.1 })).toBeCloseTo(overRotationError(0.1), 12)
  })

  it('twirls an X flip at 1% to r = 0.00667', () => {
    const M = [[1, 0, 0], [0, 0.98, 0], [0, 0, 0.98]]
    expect(twirl(M)[1][1]).toBeCloseTo(2.96 / 3, 12)
    expect(1 - avgFidelityOf(M)).toBeCloseTo(0.00667, 5)
  })

  it('a coherent error repeated adds in angle', () => {
    expect(repeatedInfidelity(100, { theta: 0.01 })).toBeCloseTo(0.2298, 4)
    expect(repeatedInfidelity(100, { rDep: overRotationError(0.01) })).toBeCloseTo(0.00166, 5)
    expect(errorOf({ rDep: 0.002 })).toBeCloseTo(0.002, 12)
    expect(noiseChannel({ rDep: 0.002 })[2][2]).toBeCloseTo(0.996, 12)
  })
})

describe('SPAM', () => {
  it('one direct run of a good gate shows mostly SPAM', () => {
    expect(directError(0.001, 0.02)).toBeCloseTo(0.0401, 4)
    expect(directError(0, 0.02)).toBeCloseTo(0.0392, 4)
    expect(spamA(0.02)).toBeCloseTo(0.4608, 12)
    expect(spamA(0.03)).toBeCloseTo(0.4418, 4)
    expect(survivalCurve(0, 0.001, 0)).toBeCloseTo(1, 12)
  })
})

describe('randomised benchmarking', () => {
  it('recovers r with SPAM in A, seeded', () => {
    const res = simulateRB({ noise: { rDep: 0.002, theta: 0 }, eps: 0.03, seed: 1 })
    expect(res.fit.p).toBeCloseTo(0.99598, 5)
    expect(res.fit.r).toBeCloseTo(0.00201, 5)
    expect(res.fit.A).toBeCloseTo(0.445, 3)
    expect(res.rTrue).toBeCloseTo(0.002, 12)
  })

  it('without noise every sequence survives', () => {
    const res = simulateRB({ noise: { rDep: 0, theta: 0 }, eps: 0, shots: 0, sequences: 3, lengths: [1, 5, 20] })
    for (const p of res.points) expect(p.survival).toBeCloseTo(1, 12)
  })

  it('twirls a coherent over-rotation into the expected decay', () => {
    const res = simulateRB({ noise: { rDep: 0, theta: 0.1 }, eps: 0, seed: 1 })
    expect(res.rTrue).toBeCloseTo(0.00167, 5)
    expect(res.fit.r).toBeCloseTo(0.0017, 4)
  })

  it('short lengths bias the fit low', () => {
    const res = simulateRB({ noise: { rDep: 0.002, theta: 0 }, eps: 0.03, seed: 1, lengths: RB_SHORT_LENGTHS })
    expect(res.fit.r).toBeCloseTo(0.0013, 4)
  })
})

describe('interleaved RB', () => {
  it('the worked example: 0.0010, guaranteed between 0 and 0.0040', () => {
    const e = interleavedEstimate(0.996, 0.994)
    expect(e.r).toBeCloseTo(0.0010, 4)
    expect(e.E).toBeCloseTo(0.0030, 4)
    expect(e.low).toBe(0)
    expect(e.high).toBeCloseTo(0.0040, 4)
    expect(interleavedEstimate(0.996, 0.996).E).toBeCloseTo(2 * errorFromP(0.996), 12)
  })

  it('a simulated run lands near the true gate error', () => {
    const res = simulateInterleaved({ noise: { rDep: 0.002 }, gate: { rDep: 0.001 }, seed: 1 })
    expect(res.rGateTrue).toBeCloseTo(0.001, 12)
    expect(Math.abs(res.estimate.r - 0.001)).toBeLessThan(0.0003)
    expect(res.estimate.low).toBeLessThanOrEqual(0.001)
    expect(res.estimate.high).toBeGreaterThanOrEqual(0.001)
  })
})

describe('XEB', () => {
  it('a depolarised sampler scores f exactly in normalised form', () => {
    const { probs } = xebCircuit(6, 12, 1)
    expect(xebUnderDepolarising(Array.from(probs), 0.5).normalized).toBeCloseTo(0.5, 12)
    expect(xebUnderDepolarising(Array.from(probs), 0).normalized).toBeCloseTo(0, 12)
  })

  it('the six-qubit depth-8 example: predicted 0.775, measured 0.808 ± 0.030', () => {
    expect(predictedFidelity(54, 20, 0.001, 0.01)).toBeCloseTo(0.775, 3)
    expect(predictedFidelity(54, 20, 0.001, 0.02)).toBeCloseTo(0.632, 3)
    const r = xebRun({ n: 6, depth: 8, e2: 0.01 })
    expect(r.oneQ).toBe(54)
    expect(r.twoQ).toBe(20)
    expect(r.xeb).toBeCloseTo(0.808, 3)
    expect(r.xebErr).toBeCloseTo(0.030, 3)
    expect(Math.abs(r.xeb - r.predicted)).toBeLessThan(2 * r.xebErr)
  })
})

describe('layer fidelity', () => {
  it('pins the figure and the worked example', () => {
    const a = layerFidelity({ N: 10, f2: 0.99, f1: 0.999 })
    expect(a.LF).toBeCloseTo(0.8954, 4)
    expect(a.eplg).toBeCloseTo(0.0122, 4)
    const b = layerFidelity({ N: 100, f2: 0.995 })
    expect(b.LF).toBeCloseTo(0.609, 3)
    expect(b.eplg).toBeCloseTo(0.005, 9)
    expect(0.995 ** 200).toBeCloseTo(0.367, 3)
    expect(0.99 ** 50 * 0.98 ** 5).toBeCloseTo(0.547, 3)
  })
})

describe('quantum volume', () => {
  it('Haar SU(4) columns are orthonormal and probabilities sum to 1', () => {
    const U = haarU4(mulberry32(3))
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      let re = 0, im = 0
      for (let k = 0; k < 4; k++) {
        re += U[a][0][k] * U[b][0][k] + U[a][1][k] * U[b][1][k]
        im += U[a][0][k] * U[b][1][k] - U[a][1][k] * U[b][0][k]
      }
      expect(re).toBeCloseTo(a === b ? 1 : 0, 10)
      expect(im).toBeCloseTo(0, 10)
    }
    const p = qvCircuitProbs(5, mulberry32(9))
    expect(p.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10)
    expect(heavyOutputProbability(Array(8).fill(1 / 8))).toBe(0)
  })

  it('ideal heavy-output probability sits near (1 + ln 2)/2', () => {
    expect(QV_ASYMPTOTE).toBeCloseTo(0.847, 3)
    const t = qvTest({ n: 6, e2: 0 })
    expect(t.hIdeal).toBeCloseTo(0.849, 3)
    expect(Math.abs(t.hIdeal - QV_ASYMPTOTE)).toBeLessThan(0.02)
    expect(fidelityNeeded(0.85)).toBeCloseTo(0.476, 3)
  })

  it('width 5 passes and width 6 fails at 1% CNOT error', () => {
    expect(qvCnots(5)).toBe(30)
    expect(qvCnots(6)).toBe(54)
    const five = qvTest({ n: 5, e2: 0.01 })
    expect(five.f).toBeCloseTo(0.740, 3)
    expect(five.hIdeal).toBeCloseTo(0.849, 3)
    expect(five.h).toBeCloseTo(0.758, 3)
    expect(five.sigma).toBeCloseTo(0.043, 3)
    expect(five.lower).toBeCloseTo(0.672, 3)
    expect(five.pass).toBe(true)
    const six = qvTest({ n: 6, e2: 0.01 })
    expect(six.f).toBeCloseTo(0.581, 3)
    expect(six.lower).toBeCloseTo(0.611, 3)
    expect(six.pass).toBe(false)
    expect(quantumVolume({ e2: 0.01 }).qv).toBe(32)
    expect(quantumVolume({ e2: 0.02 }).qv).toBe(8)
  })
})
