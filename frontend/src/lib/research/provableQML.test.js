import { describe, it, expect } from 'vitest'
import {
  groupFor, featureKernel, conceptLabel, binomial, estimateKernel, ridgeFit, runTrial, runTrials,
  mulberry32, powmod,
} from './provableQML.js'
import { createSweep, stepSweep, samplesTo, sweepCSV } from './qmlBench.js'

describe('the group and the kernel', () => {
  it('finds a generator and inverts it', () => {
    for (const p of [127, 257, 1031]) {
      const G = groupFor(p)
      for (const x of [1, 2, 3, p - 1]) expect(powmod(G.g, G.dlog[x], p)).toBe(x)
    }
  })

  it('matches overlaps of explicit states |phi(x)> = d^-1/2 sum_i |x g^i>', () => {
    // numpy on 257-dimensional vectors, g = 3, d = 64 (scratch rs23/ref.py).
    const G = groupFor(257)
    expect([G.g, G.d]).toEqual([3, 64])
    const k = (x, y) => featureKernel(G.dlog[x], G.dlog[y], G.order, G.d)
    expect(k(3, 5)).toBeCloseTo(0.0244140625, 12)
    expect(k(3, 200)).toBeCloseTo(0.908447265625, 12)
    expect(k(10, 11)).toBe(0)
    expect(k(100, 156)).toBeCloseTo(0.908447265625, 12)
  })

  it('the concept splits the group in half and is antisymmetric under x -> p - x', () => {
    const G = groupFor(257)
    let plus = 0
    for (let x = 1; x < 257; x++) {
      const y = conceptLabel(G.dlog[x], G.order, 17)
      if (y > 0) plus++
      expect(conceptLabel(G.dlog[257 - x], G.order, 17)).toBe(-y) // log(-1) = (p - 1)/2
    }
    expect(plus).toBe(128)
  })
})

describe('kernel estimation', () => {
  it('binomial draws have the right mean and variance, small and large', () => {
    for (const [R, q] of [[64, 0.3], [16, 0.02], [4096, 0.6]]) {
      const rng = mulberry32(5)
      let s = 0, s2 = 0
      const m = 20000
      for (let i = 0; i < m; i++) { const k = binomial(R, q, rng); s += k; s2 += k * k }
      const mean = s / m, v = s2 / m - mean * mean
      expect(Math.abs(mean - R * q)).toBeLessThan(5 * Math.sqrt(R * q * (1 - q) / m))
      expect(v / (R * q * (1 - q))).toBeGreaterThan(0.93)
      expect(v / (R * q * (1 - q))).toBeLessThan(1.07)
    }
  })

  it('both estimators are unbiased; the SWAP test is noisier at small F', () => {
    const spread = (est, F) => {
      const rng = mulberry32(9)
      const xs = Array.from({ length: 20000 }, () => estimateKernel(F, 64, est, rng))
      const m = xs.reduce((a, v) => a + v, 0) / xs.length
      return { m, v: xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length }
    }
    const inv = spread('inversion', 0.1), swp = spread('swap', 0.1)
    expect(inv.m).toBeCloseTo(0.1, 2)
    expect(swp.m).toBeCloseTo(0.1, 2)
    expect(inv.v).toBeCloseTo((0.1 * 0.9) / 64, 3)
    expect(swp.v).toBeCloseTo((1 - 0.01) / 64, 3)
  })
})

it('ridge regression solves (K + lambda I) a = y', () => {
  const K = [[1, 0.5, 0.1], [0.5, 1, 0.3], [0.1, 0.3, 1]]
  const y = [1, -1, 1]
  const { alpha } = ridgeFit(K, y, 0.05)
  for (let i = 0; i < 3; i++) {
    const lhs = K[i].reduce((a, v, j) => a + v * alpha[j], 0) + 0.05 * alpha[i]
    expect(lhs).toBeCloseTo(y[i], 10)
  }
})

// The studio's comparison rows.
describe('reproduction', () => {
  it('Liu et al.: the quantum learner succeeds and a generic classical one stays at chance', () => {
    const r = runTrials({ p: 1031, nTrain: 64, shots: 64, seed: 1 }, 20)
    expect(r.quantum.mean).toBeGreaterThan(0.95)
    expect(Math.abs(r.rbf.mean - 0.5)).toBeLessThan(4 * r.rbf.se + 0.02)
    expect(r.testSize).toBe(100)
  })

  it('the classical learner with a log table matches the exact quantum kernel exactly', () => {
    const t = runTrial({ p: 521, nTrain: 32, shots: 0, seed: 3 })
    expect(t.dlog).toEqual(t.quantum)
  })

  it('robust: 16 shots per entry costs at most a few points', () => {
    const exact = runTrials({ p: 1031, nTrain: 64, shots: 0, seed: 2 }, 20)
    const few = runTrials({ p: 1031, nTrain: 64, shots: 16, seed: 2 }, 20)
    expect(exact.quantum.mean - few.quantum.mean).toBeLessThan(0.03)
  })

  it('the samples needed do not grow with p at fixed d/p', () => {
    const at = (p) => runTrials({ p, nTrain: 16, seed: 4 }, 20).quantum.mean
    expect(Math.abs(at(2053) - at(257))).toBeLessThan(0.05)
  })

  it('reports the test size it could use at small p', () => {
    expect(runTrial({ p: 127, nTrain: 64, seed: 1 }).test).toBe(62)
  })
})

describe('sweep runner', () => {
  it('sweeps training size and exports the settings', () => {
    const sw = createSweep({ axis: 'train', p: 257, nTrain: 32, shots: 0, estimator: 'inversion', precision: 'quick', seed: 1 })
    while (!sw.done) stepSweep(sw, 1e9)
    expect(sw.points.map((q) => q.x)).toEqual([4, 8, 16, 32, 64, 128])
    expect(samplesTo(sw.points, 0.9)).toBeLessThanOrEqual(32)
    const csv = sweepCSV(sw.config, sw.points).split('\n')
    expect(csv[0].split(',')).toHaveLength(15)
    expect(csv[1].startsWith('train,4,257,4,0,inversion,10,1,100,')).toBe(true)
  })
})
