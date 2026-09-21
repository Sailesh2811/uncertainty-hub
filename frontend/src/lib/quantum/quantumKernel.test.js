import { describe, expect, it } from 'vitest'
import {
  featureState, overlap, quantumKernel, closedFormKernel, factorisedKernel, cosineKernel,
  parity, linearKernel, rbfKernel, kernelMatrix, alignment, trainLSSVM, decide, accuracy,
  circuitCost, circuitFidelity, noisyKernel, correctKernel, sampleKernel, kernelStderr,
  minEigenvalue, concentration, mulberry32, DATASETS, split, asVector, TAU,
} from './quantumKernel.js'

// Reference values printed by Qiskit 2.4 for ZZFeatureMap(entanglement='full')
// on the same points, via Statevector(...).inner and SparsePauliOp('ZZ').
const A = [0.7, 2.1]
const B = [2.5, 1.0]
const C = [4.2, 5.3]

const fit = (points, kfn, lambda = 0.01) => {
  const { train, test } = split(points, 0.3)
  const X = train.map(asVector)
  const Ktr = kernelMatrix(X, X, kfn)
  const alpha = trainLSSVM(Ktr, train.map((p) => p.label), lambda)
  const Kte = kernelMatrix(test.map(asVector), X, kfn)
  return {
    Ktr,
    labels: train.map((p) => p.label),
    train: accuracy(decide(Ktr, alpha), train.map((p) => p.label)),
    test: accuracy(decide(Kte, alpha), test.map((p) => p.label)),
  }
}

describe('the ZZ feature map', () => {
  it('reproduces Qiskit’s ZZFeatureMap kernel to ten decimals', () => {
    expect(quantumKernel(A, A)).toBeCloseTo(1, 12)
    expect(quantumKernel(A, B)).toBeCloseTo(0.2946819722, 10)
    expect(quantumKernel(A, C)).toBeCloseTo(0.5701432389, 10)
    expect(quantumKernel(B, C)).toBeCloseTo(0.0582906798, 10)
    expect(quantumKernel(A, B, { reps: 1 })).toBeCloseTo(0.6397361728, 10)
    expect(quantumKernel(A, B, { reps: 3 })).toBeCloseTo(0.1604474660, 10)
    // Three qubits, full entanglement: every pair gets a block.
    expect(quantumKernel([0.4, 1.9, 5.0], [2.2, 0.6, 3.3])).toBeCloseTo(0.1192623869, 10)
  })

  it('reproduces Qiskit’s parity expectation', () => {
    expect(parity(A)).toBeCloseTo(-0.0833282311, 10)
    expect(parity(B)).toBeCloseTo(-0.1180451211, 10)
    expect(parity(C)).toBeCloseTo(0.2001017505, 10)
    expect(parity([0.4, 1.9, 5.0])).toBeCloseTo(0.4623892551, 10)
  })

  it('is a normalised state, so the kernel is a symmetric probability', () => {
    const rnd = mulberry32(4)
    for (let t = 0; t < 30; t++) {
      const x = [rnd() * TAU, rnd() * TAU]
      const y = [rnd() * TAU, rnd() * TAU]
      expect(overlap(featureState(x), featureState(x))).toBeCloseTo(1, 12)
      const k = quantumKernel(x, y)
      expect(k).toBeGreaterThanOrEqual(0)
      expect(k).toBeLessThanOrEqual(1)
      expect(quantumKernel(y, x)).toBeCloseTo(k, 12)
    }
  })

  it('matches the closed form at one repetition, with and without entangling', () => {
    const rnd = mulberry32(11)
    for (let t = 0; t < 20; t++) {
      const x = [rnd() * TAU, rnd() * TAU, rnd() * TAU]
      const y = [rnd() * TAU, rnd() * TAU, rnd() * TAU]
      expect(closedFormKernel(x, y)).toBeCloseTo(quantumKernel(x, y, { reps: 1 }), 12)
      expect(closedFormKernel(x, y, { entangle: false }))
        .toBeCloseTo(quantumKernel(x, y, { reps: 1, entangle: false }), 12)
    }
  })

  it('factorises once the entangling blocks are removed, at every depth', () => {
    const rnd = mulberry32(21)
    for (const reps of [1, 2, 3]) {
      for (let t = 0; t < 8; t++) {
        const x = [rnd() * TAU, rnd() * TAU]
        const y = [rnd() * TAU, rnd() * TAU]
        expect(factorisedKernel(x, y, { reps })).toBeCloseTo(quantumKernel(x, y, { reps, entangle: false }), 12)
        // Only at one repetition is that product a plain cosine kernel.
        if (reps === 1) expect(cosineKernel(x, y)).toBeCloseTo(factorisedKernel(x, y, { reps: 1 }), 12)
        else expect(Math.abs(cosineKernel(x, y) - factorisedKernel(x, y, { reps }))).toBeGreaterThan(1e-6)
      }
    }
  })
})

describe('alignment and the model', () => {
  it('is 1 for the ideal kernel and near 0 for a kernel that ignores the labels', () => {
    const y = [1, 1, -1, -1]
    const ideal = y.map((a) => y.map((b) => a * b))
    expect(alignment(ideal, y)).toBeCloseTo(1, 12)
    const blind = y.map(() => y.map(() => 1))
    expect(alignment(blind, y)).toBeCloseTo(0, 12)
  })

  it('ranks the kernels on the ad hoc data before any training happens', () => {
    const points = DATASETS.adhoc.build()
    const labels = split(points, 0.3).train.map((p) => p.label)
    const X = split(points, 0.3).train.map(asVector)
    const al = (kfn) => alignment(kernelMatrix(X, X, kfn), labels)
    const q = al((a, b) => quantumKernel(a, b))
    // The labels came from the feature map's own parity, so it fits them best.
    expect(q).toBeGreaterThan(al((a, b) => rbfKernel(a, b)))
    expect(al((a, b) => rbfKernel(a, b))).toBeGreaterThan(al(linearKernel))
    expect(al(linearKernel)).toBeLessThan(0.05)
  })

  it('separates the ad hoc data with the quantum kernel where a line cannot', () => {
    const points = DATASETS.adhoc.build()
    expect(fit(points, (a, b) => quantumKernel(a, b)).test).toBe(1)
    expect(fit(points, linearKernel).test).toBeLessThan(0.8)
  })

  it('loses to the classical kernels on data that was not built for it', () => {
    // The honest half of the story: no kernel wins everywhere.
    const blobs = DATASETS.blobs.build()
    expect(fit(blobs, linearKernel).test).toBe(1)
    expect(fit(blobs, (a, b) => rbfKernel(a, b)).test).toBe(1)
    expect(fit(blobs, (a, b) => quantumKernel(a, b)).test).toBeLessThan(0.9)
    const rings = DATASETS.rings.build()
    expect(fit(rings, (a, b) => rbfKernel(a, b)).test).toBe(1)
    expect(fit(rings, (a, b) => quantumKernel(a, b)).test).toBeLessThan(1)
  })

  it('keeps the split stable as points are appended', () => {
    const points = DATASETS.blobs.build()
    const before = split(points, 0.3).test.length
    const after = split([...points, { x: 1, y: 1, label: 1 }], 0.3).test
    expect(after.length).toBeGreaterThanOrEqual(before)
    expect(split(points, 0.3).test.every((p, i) => after[i] === p)).toBe(true)
  })
})

describe('shots, noise and what they cost', () => {
  it('counts the compute-uncompute circuit the way Qiskit transpiles it', () => {
    // Qiskit transpiles the two-qubit compute-uncompute circuit to 8 CX at
    // optimisation level 0 and 6 at level 1, where the pair at the seam cancels.
    expect(circuitCost(2).cx).toBe(8)
    expect(circuitCost(2).cx2).toBe(6)
    expect(circuitCost(2, { entangle: false }).cx).toBe(0)
    expect(circuitCost(4).cx).toBe(48)   // six pairs, 2 CX each, 2 reps, doubled
    // Aer's depolarizing_error(0.03, 2) leaves the state alone 1 - 0.03*15/16
    // of the time, and over 8 CX that is the 0.7959 its noise model reproduces.
    expect(circuitFidelity(circuitCost(2), 0.03)).toBeCloseTo(0.7959, 4)
    // The squashing this predicts is what an Aer run measures: 0.731 k + 0.067.
    const dev = { fidelity: circuitFidelity(circuitCost(2), 0.03), readout: 0.03 }
    expect(noisyKernel(1, 2, dev) - noisyKernel(0, 2, dev)).toBeCloseTo(0.733, 3)
    expect(noisyKernel(0, 2, dev)).toBeCloseTo(0.067, 3)
  })

  it('has shot noise that falls as 1 over the square root of the shots', () => {
    const rng = mulberry32(9)
    const k = 0.3
    expect(kernelStderr(k, 4000) / kernelStderr(k, 1000)).toBeCloseTo(0.5, 6)
    const draws = Array.from({ length: 600 }, () => sampleKernel(k, 1000, rng))
    const mean = draws.reduce((s, v) => s + v, 0) / draws.length
    const sd = Math.sqrt(draws.reduce((s, v) => s + (v - mean) ** 2, 0) / draws.length)
    expect(mean).toBeCloseTo(k, 2)
    expect(sd).toBeCloseTo(kernelStderr(k, 1000), 3)
    // A device reports whole counts, so every estimate is a multiple of 1/shots.
    expect(draws.every((v) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9)).toBe(true)
  })

  it('squashes the kernel toward a random guess, and the squashing can be undone', () => {
    const device = { fidelity: 0.9, readout: 0.02 }
    expect(noisyKernel(0.4, 2, {})).toBeCloseTo(0.4, 12)      // a perfect device changes nothing
    expect(noisyKernel(1, 2, device)).toBeLessThan(1)
    expect(noisyKernel(0, 2, device)).toBeGreaterThan(0)
    // Everything is pulled toward the all-zero share of a random register, 1/4.
    for (const k of [0, 0.05, 0.5, 0.9, 1]) {
      expect(Math.abs(noisyKernel(k, 2, device) - 0.25)).toBeLessThan(Math.abs(k - 0.25) + 1e-12)
      expect(correctKernel(noisyKernel(k, 2, device), 2, device)).toBeCloseTo(k, 10)
    }
  })

  it('breaks the kernel matrix’s positive semidefiniteness once it is sampled', () => {
    const points = DATASETS.adhoc.build()
    const X = split(points, 0.3).train.map(asVector)
    const exact = kernelMatrix(X, X, (a, b) => quantumKernel(a, b))
    expect(minEigenvalue(exact)).toBeGreaterThan(-1e-9)
    const rng = mulberry32(31)
    const sampled = exact.map((row, i) => row.map((v, j) => (i === j ? 1 : sampleKernel(v, 500, rng))))
    for (let i = 0; i < sampled.length; i++) {
      for (let j = 0; j < i; j++) sampled[i][j] = sampled[j][i]   // one circuit per pair
    }
    expect(minEigenvalue(sampled)).toBeLessThan(-0.01)
  })

  it('concentrates: unrelated points overlap by 2^-n, and the shots needed grow with it', () => {
    const rows = [2, 4, 6].map((n) => concentration(n, { reps: 2, entangle: true }, mulberry32(3), 200))
    rows.forEach((r) => expect(r.mean).toBeGreaterThan(2 ** -r.n * 0.7))
    expect(rows[0].mean).toBeGreaterThan(rows[1].mean)
    expect(rows[1].mean).toBeGreaterThan(rows[2].mean)
    expect(rows[0].sd).toBeGreaterThan(rows[2].sd * 5)
    expect(rows[2].shotsNeeded).toBeGreaterThan(rows[0].shotsNeeded * 5)
  })
})
