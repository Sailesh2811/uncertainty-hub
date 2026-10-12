import { describe, it, expect } from 'vitest'
import {
  mulberry32, haarSU2, buildCircuit, runCircuit, probsOf, overlap2, idealDistribution,
  collisionMoment, linearXEB, normalizedXEB, exactXEB, crossingCZs,
  createNoisyRun, stepNoisy, noisySummary, spoofOverRun, porterThomasHistogram,
  distributionMetrics, renyi2Middle, anticoncentrationSweep, predictedFidelity,
  SYCAMORE, sycamorePrediction,
} from './rcsXeb.js'

const run = (opts) => {
  const r = createNoisyRun(opts)
  stepNoisy(r, opts.trajectories)
  return { summary: noisySummary(r), run: r }
}

describe('gates and circuits', () => {
  it('Haar SU(2) gates are unitary and |a|^2 averages 1/2', () => {
    const rng = mulberry32(1)
    let mean = 0
    for (let k = 0; k < 4000; k++) {
      const U = haarSU2(rng)
      const a2 = U.ar ** 2 + U.ai ** 2
      const b2 = U.br ** 2 + U.bi ** 2
      expect(a2 + b2).toBeCloseTo(1, 12)
      // columns orthogonal: conj(a) b + conj(c) d = 0
      const re = U.ar * U.br + U.ai * U.bi + U.cr * U.dr + U.ci * U.di
      const im = U.ar * U.bi - U.ai * U.br + U.cr * U.di - U.ci * U.dr
      expect(Math.hypot(re, im)).toBeLessThan(1e-12)
      mean += a2
    }
    expect(mean / 4000).toBeCloseTo(0.5, 1)
  })

  it('counts gates: n per cycle plus a final layer, and the brickwork CZs', () => {
    const c = buildCircuit(6, 4, 1)
    expect(c.oneQ).toBe(6 * 5)
    expect(c.twoQ).toBe(3 + 2 + 3 + 2)
    expect(crossingCZs(c)).toBe(2) // pair (2,3) on odd cycles crosses the middle of 6
  })

  it('the ideal distribution is normalised and the run is deterministic', () => {
    const a = idealDistribution(8, 6, 3)
    const b = idealDistribution(8, 6, 3)
    expect(a.probs.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 12)
    expect([...a.probs]).toEqual([...b.probs])
  })

  it('without CZs the output is a product of Haar qubits: mean Z = (4/3)^n', () => {
    // depth 0 is the final single-qubit layer only
    let z = 0
    const m = 3000
    for (let k = 0; k < m; k++) z += collisionMoment(idealDistribution(3, 0, k + 1).probs)
    expect(z / m).toBeCloseTo((4 / 3) ** 3, 1)
  })

  it('a Pauli error costs fidelity, and no error costs none', () => {
    const c = buildCircuit(6, 5, 2)
    const ideal = runCircuit(c).state
    const clean = runCircuit(c, { noise: { e1: 0, e2: 0, rng: mulberry32(1) } }).state
    expect(overlap2(ideal, clean)).toBeCloseTo(1, 12)
    const hit = runCircuit(c, { noise: { e1: 1, e2: 0, rng: mulberry32(1) } })
    expect(hit.errors).toBe(6 * 6)
    expect(overlap2(ideal, hit.state)).toBeLessThan(0.5)
  })
})

describe('XEB estimators', () => {
  it('a perfect sampler scores 1 and a uniform one 0, exactly', () => {
    const { probs } = idealDistribution(8, 10, 4)
    expect(exactXEB(probs, probs).normalized).toBeCloseTo(1, 12)
    const uniform = new Float64Array(probs.length).fill(1 / probs.length)
    expect(exactXEB(probs, uniform).normalized).toBeCloseTo(0, 12)
    expect(exactXEB(probs, probs).raw).toBeCloseTo(collisionMoment(probs) - 1, 12)
  })

  it('raw and normalised XEB agree when the circuit anti-concentrates', () => {
    const { probs } = idealDistribution(10, 30, 5)
    const samples = Float64Array.from({ length: 50 }, (_, i) => probs[i])
    expect(Math.abs(collisionMoment(probs) - 2)).toBeLessThan(0.15)
    expect(normalizedXEB(probs, samples)).toBeCloseTo(linearXEB(probs, samples) / (collisionMoment(probs) - 1), 12)
  })

  it('with no noise the device scores 1 and its fidelity is 1', () => {
    const { summary } = run({ n: 6, depth: 8, e1: 0, e2: 0, er: 0, trajectories: 400, seed: 1 })
    expect(summary.fidelity).toBeCloseTo(1, 12)
    expect(Math.abs(summary.xeb - 1)).toBeLessThan(4 * summary.xebErr)
  })

  it('the textbook white-noise shortcut returns its own input', () => {
    const opts = { n: 8, depth: 12, e1: 0.0016, e2: 0.0062, er: 0.0377, trajectories: 1500, seed: 2, model: 'white' }
    const { summary } = run(opts)
    expect(Math.abs(summary.xeb - summary.predicted)).toBeLessThan(4 * summary.xebErr)
  })

  it('a result does not depend on how the run was chunked', () => {
    const opts = { n: 6, depth: 6, e1: 0.01, e2: 0.03, er: 0.02, trajectories: 120, seed: 9 }
    const whole = run(opts).summary
    const r = createNoisyRun(opts)
    while (r.done < opts.trajectories) stepNoisy(r, 7)
    expect(noisySummary(r)).toEqual(whole)
  })
})

// The studio's comparison rows. Real Pauli errors inside the circuit, scored
// like an experiment.
describe('reproduction', () => {
  it('at Sycamore error rates XEB sits 0 to 25% above the digital model (Arute et al.: within 10 to 20%)', () => {
    const { summary } = run({ n: 8, depth: 12, e1: SYCAMORE.e1, e2: SYCAMORE.e2, er: SYCAMORE.er, trajectories: 1600, seed: 2 })
    const r = summary.xeb / summary.predicted
    expect(r).toBeGreaterThan(0.97)
    expect(r).toBeLessThan(1.25)
  })

  it('XEB overestimates the fidelity more as the chain grows', () => {
    const at = (n) => run({ n, depth: 16, e1: 0.004, e2: 0.02, er: 0, trajectories: 800, seed: 2 }).summary
    const small = at(6)
    const large = at(10)
    expect(Math.abs(small.xeb / small.fidelity - 1)).toBeLessThan(0.15)
    expect(large.xeb / large.fidelity).toBeGreaterThan(1.25)
  })

  it('the cut spoofer scores high on shallow circuits and fades with depth', () => {
    const at = (depth) => spoofOverRun(createNoisyRun({ n: 8, depth, e1: 0, e2: 0, trajectories: 0, instances: 8 })).xeb
    expect(at(2)).toBeGreaterThan(0.3)
    expect(at(16)).toBeLessThan(0.2)
  })

  it('the digital model at Sycamore scale gives 0.15% against 0.224% measured', () => {
    expect(sycamorePrediction()).toBeCloseTo(0.0015136, 6)
    expect(predictedFidelity(10, 0, 0.1, 0)).toBeCloseTo(0.9 ** 10, 12)
  })
})

describe('Porter-Thomas and entanglement', () => {
  it('the histogram density and the theory both integrate to about the mass below y = 6', () => {
    const { probs } = idealDistribution(12, 30, 1)
    const h = porterThomasHistogram(probs, 30, 6)
    const area = (arr) => arr.reduce((s, v) => s + v * h.width, 0)
    expect(area(h.theory)).toBeCloseTo(1 - Math.exp(-6), 10)
    expect(Math.abs(area(h.observed) - area(h.theory))).toBeLessThan(0.02)
    const m = distributionMetrics(probs)
    expect(m.varRescaled).toBeCloseTo(m.Z - 1, 12)
  })

  it('S2 is 0 for a product state and 1 bit for a Bell pair across the cut', () => {
    const product = runCircuit(buildCircuit(4, 0, 3)).state
    expect(renyi2Middle(product).s2).toBeCloseTo(0, 10)
    // (|0000> + |0110>)/sqrt2: qubits 1 and 2 (either side of the cut) entangled
    const re = new Float64Array(16)
    re[0] = Math.SQRT1_2
    re[0b0110] = Math.SQRT1_2
    expect(renyi2Middle({ re, im: new Float64Array(16), n: 4 }).s2).toBeCloseTo(1, 10)
  })

  it('deep circuits reach the Haar values of Z and S2', () => {
    const [row] = anticoncentrationSweep(8, [30], 30, 4)
    expect(Math.abs(row.Z - (2 * 256) / 257)).toBeLessThan(4 * row.zErr + 0.03)
    expect(Math.abs(row.S2 - renyi2Middle(idealDistribution(8, 30, 1).state).haar)).toBeLessThan(0.15)
  })

  it('the excess collision grows with n at fixed depth', () => {
    const excess = (n) => {
      const [row] = anticoncentrationSweep(n, [12], 20, 1)
      return row.Z - (2 * 2 ** n) / (2 ** n + 1)
    }
    const e8 = excess(8), e12 = excess(12)
    expect(e12).toBeGreaterThan(e8 * 1.8)
  })
})

describe('independent references', () => {
  it('the circuit matches Qiskit', () => {
    // Statevector of the same gates (UnitaryGate + cz) in Qiskit: probabilities
    // agree to 8e-17 and 2^n sum p^2 = 4.101452 for n = 6, depth 5, seed 11.
    expect(collisionMoment(idealDistribution(6, 5, 11).probs)).toBeCloseTo(4.101452, 5)
  })

  it('the trajectories match an exact Aer density-matrix run', () => {
    // Aer density_matrix with the same Pauli channels (e1 = 1%, e2 = 4% over
    // the 15 two-qubit Paulis) and 3% readout flips, n = 6, depth 6, one
    // circuit (circuitSeed 3): exact XEB 0.437367, state fidelity 0.411807.
    const { summary } = run({ n: 6, depth: 6, e1: 0.01, e2: 0.04, er: 0.03, trajectories: 4000, seed: 5, instances: 1, circuitSeed: 3 })
    expect(Math.abs(summary.xeb - 0.437367)).toBeLessThan(4 * summary.xebErr)
    expect(Math.abs(summary.stateFidelity - 0.411807)).toBeLessThan(4 * summary.stateFidelityErr)
  })
})

it('probsOf matches squared amplitudes', () => {
  const s = runCircuit(buildCircuit(3, 2, 1)).state
  const p = probsOf(s)
  expect(p[5]).toBeCloseTo(s.re[5] ** 2 + s.im[5] ** 2, 14)
})
