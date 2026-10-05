import { describe, it, expect } from 'vitest'
import {
  THETA, circuitOps, inverseOps, foldOps, gateCounts, runProbs, applyReadout, zzOf, idealZZ, noisyZZ,
  readoutFactor, sampleZZ, richardsonWeights, fitZNE, zneSigma, runZNE, quasi1, quasi2, gamma1, gamma2,
  gammaTotal, pecExact, runPEC, summarisePEC, mulberry32, DEVICE_PRESETS,
} from './mitigation.js'

const DEMO = DEVICE_PRESETS.find((p) => p.id === 'demo').device
const ops6 = circuitOps(6)

describe('the circuit', () => {
  it('has the ideal values the brief quotes', () => {
    // L layers of [RY(pi/12) q0, CNOT]: 1, cos(pi/12), cos(pi/12), cos(pi/6), ...
    expect(idealZZ(circuitOps(1))).toBeCloseTo(1, 12)
    expect(idealZZ(circuitOps(2))).toBeCloseTo(Math.cos(THETA), 12)
    expect(idealZZ(ops6)).toBeCloseTo(Math.SQRT1_2, 12)
    for (let L = 1; L <= 10; L++) expect(idealZZ(circuitOps(L))).toBeGreaterThan(0.25)
  })

  it('folding keeps the ideal answer and multiplies the gate count', () => {
    for (const s of [1, 3, 5, 7]) {
      const f = foldOps(ops6, s)
      expect(idealZZ(f)).toBeCloseTo(Math.SQRT1_2, 12)
      expect(gateCounts(f)).toEqual({ n1: 6 * s, n2: 6 * s })
    }
    expect(inverseOps(ops6)[0].g).toBe('cx')
    expect(() => foldOps(ops6, 2)).toThrow()
  })

  it('a probability vector stays normalised under every channel', () => {
    const p = applyReadout(runProbs(foldOps(ops6, 5), { ...DEMO, t1: 0.02 }), 0.05)
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })
})

describe('noise, against Qiskit Aer', () => {
  // AerSimulator(method="density_matrix") with depolarizing_error(0.004, 1) on ry,
  // depolarizing_error(0.03, 2) on cx, save_expectation_value(ZZ) on fold 3 of 6 layers.
  it('matches the density-matrix run without relaxation', () => {
    expect(zzOf(runProbs(foldOps(ops6, 3), { p1: 0.004, p2: 0.03, t1: 0 }))).toBeCloseTo(0.39589029190711467, 12)
  })
  it('matches it with amplitude damping 0.01 composed after every gate', () => {
    expect(zzOf(runProbs(foldOps(ops6, 3), { p1: 0.004, p2: 0.03, t1: 0.01 }))).toBeCloseTo(0.43001365832783744, 12)
  })
  it('gives the demo device values the code track prints', () => {
    const want = [0.5149723145514875, 0.3498086619291259, 0.2375932541972215, 0.16135995939368433]
    ;[1, 3, 5, 7].forEach((s, i) => expect(noisyZZ(foldOps(ops6, s), DEMO)).toBeCloseTo(want[i], 12))
  })
  it('readout multiplies <ZZ> by (1 - 2r)^2 exactly', () => {
    const p = runProbs(ops6, { p1: 0.004, p2: 0.03 })
    expect(zzOf(applyReadout(p, 0.03))).toBeCloseTo(zzOf(p) * readoutFactor(0.03), 12)
    expect(readoutFactor(0.03)).toBeCloseTo(0.8836, 12)
  })
})

describe('ZNE', () => {
  const xs = [1, 3, 5]
  const raw = xs.map((s) => noisyZZ(foldOps(ops6, s), DEMO))
  const fixed = raw.map((v) => v / readoutFactor(DEMO.readout))

  it('Richardson weights are the Lagrange weights at zero', () => {
    const w = richardsonWeights(xs)
    expect(w[0]).toBeCloseTo(1.875, 12)
    expect(w[1]).toBeCloseTo(-1.25, 12)
    expect(w[2]).toBeCloseTo(0.375, 12)
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })

  it('reproduces the numpy fits from the code track', () => {
    expect(fitZNE(xs, fixed, 'linear').value).toBeCloseTo(0.6513041785404154, 10)
    expect(fitZNE(xs, fixed, 'richardson').value).toBeCloseTo(0.6987434729477022, 10)
    expect(fitZNE(xs, fixed, 'exp').value).toBeCloseTo(0.7071683363064439, 10)
    // without readout correction the exponential fit lands on (1-2r)^2 times the ideal
    expect(fitZNE(xs, raw, 'exp').value).toBeCloseTo(0.624853941960374, 10)
  })

  it('a straight line through a convex decay undershoots', () => {
    expect(fitZNE(xs, fixed, 'linear').value).toBeLessThan(Math.SQRT1_2)
  })

  it('the Richardson curve passes through every point', () => {
    const f = fitZNE(xs, fixed, 'richardson')
    xs.forEach((x, i) => expect(f.at(x)).toBeCloseTo(fixed[i], 12))
  })

  it('exponential refuses a non-positive point', () => {
    expect(fitZNE([1, 3], [0.2, -0.1], 'exp')).toBeNull()
  })

  it('Richardson error is the weighted sum of point errors', () => {
    const sig = [0.01, 0.01, 0.01]
    expect(zneSigma(xs, fixed, sig, 'richardson')).toBeCloseTo(0.01 * Math.sqrt(1.875 ** 2 + 1.25 ** 2 + 0.375 ** 2), 6)
  })

  it('sampled points scatter around the exact ones with the stated error', () => {
    const pts = runZNE({ ops: ops6, device: DEMO, scales: xs, budget: 30000, rng: mulberry32(7) })
    for (const p of pts) {
      expect(p.shots).toBe(10000)
      expect(Math.abs(p.value - p.exact)).toBeLessThan(4 * p.sigma)
    }
  })
})

describe('PEC', () => {
  it('the quasi-probabilities sum to one and carry three (or fifteen) negative weights', () => {
    const q = quasi1(0.004)
    expect(q.I + q.X + q.Y + q.Z).toBeCloseTo(1, 12)
    expect(q.X).toBeLessThan(0)
    const q2 = quasi2(0.03)
    expect(q2.II + 15 * q2.other).toBeCloseTo(1, 12)
    expect(q2.other).toBeLessThan(0)
  })

  it('gamma is the sum of |q|, with the closed forms in the brief', () => {
    const q = quasi1(0.004)
    expect(gamma1(0.004)).toBeCloseTo(Math.abs(q.I) + 3 * Math.abs(q.X), 12)
    const q2 = quasi2(0.03)
    expect(gamma2(0.03)).toBeCloseTo(Math.abs(q2.II) + 15 * Math.abs(q2.other), 12)
    expect(gamma1(0.004)).toBeCloseTo(1.0060240963855422, 12)
    expect(gamma2(0.03)).toBeCloseTo(1.0579896907216495, 12)
    expect(gammaTotal(ops6, DEMO)).toBeCloseTo(gamma1(0.004) ** 6 * gamma2(0.03) ** 6, 12)
  })

  it('the full quasi-probability map recovers the ideal value exactly when the model is right', () => {
    expect(pecExact(ops6, DEMO)).toBeCloseTo(Math.SQRT1_2, 12)
    expect(pecExact(circuitOps(10), DEMO)).toBeCloseTo(idealZZ(circuitOps(10)), 12)
  })

  it('and is biased when the device also relaxes', () => {
    const dev = { ...DEMO, t1: 0.02 }
    expect(pecExact(ops6, dev) - Math.SQRT1_2).toBeCloseTo(0.0225, 3)
  })

  it('the sampled estimator converges on the exact mean', () => {
    const run = runPEC({ ops: ops6, device: DEMO, circuits: 3000, shotsEach: 10, rng: mulberry32(11) })
    const s = summarisePEC(run.values, readoutFactor(DEMO.readout))
    expect(Math.abs(s.value - Math.SQRT1_2)).toBeLessThan(4 * s.sigma)
    expect(s.sigma).toBeGreaterThan(0.004)
    expect(s.sigma).toBeLessThan(0.02)
    expect(s.trace[s.trace.length - 1].k).toBe(3000)
  })

  it('sampleZZ reports the binomial error', () => {
    const s = sampleZZ([1, 0, 0, 0], 100, mulberry32(1))
    expect(s.value).toBe(1)
    expect(s.sigma).toBe(0)
  })
})
