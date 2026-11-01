import { describe, it, expect } from 'vitest'
import { simulate } from '../quantum/simulator.js'
import { quantumKernel as projectKernel } from '../quantum/quantumKernel.js'
import {
  angleKernel, zzKernel, featureDimension, swapP0, qubitsFor, kernelSE, shotsFor, gramCost, sampledMatrix,
  trainSVM, svmDecide, accuracyOf, dualObjective, compareOn, symEigen, matrixFunction, geometricDifference,
  haarMean, haarVariance, concentrationAt, concentrationTable, minEigenvalue, kernelMatrix, mulberry32, TAU,
  fitOn, decisionAt,
} from './quantumKernels.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

function ryState(x) {
  const circuit = { numQubits: x.length, gates: x.map((v, q) => ({ id: `g${q}`, type: 'RY', targets: [q], params: [v], column: 0 })) }
  return simulate(circuit).statevector
}
const overlap2 = (a, b) => {
  let re = 0, im = 0
  for (let i = 0; i < a.length; i++) {
    re += a[i].re * b[i].re + a[i].im * b[i].im
    im += a[i].re * b[i].im - a[i].im * b[i].re
  }
  return re * re + im * im
}

describe('feature maps', () => {
  it('the angle kernel is the overlap of RY product states, cos²(Δ/2) per qubit', () => {
    const rng = mulberry32(5)
    for (let t = 0; t < 10; t++) {
      const x = [rng() * TAU, rng() * TAU, rng() * TAU]
      const y = [rng() * TAU, rng() * TAU, rng() * TAU]
      close(angleKernel(x, y), overlap2(ryState(x), ryState(y)), 9)
    }
    close(angleKernel([0.4, 1.0], [1.2, 0.6]), Math.cos(0.4) ** 2 * Math.cos(0.2) ** 2)
  })

  it('the ZZ kernel at bandwidth 1 is the project kernel, and a bandwidth scales the inputs', () => {
    close(zzKernel([1, 2], [2, 0.5]), projectKernel([1, 2], [2, 0.5]))
    close(zzKernel([1, 2], [2, 0.5], 0.5), projectKernel([0.5, 1], [1, 0.25]))
    close(zzKernel([3, 1], [3, 1]), 1)
  })

  it('feature space dimension is 2ⁿ', () => {
    expect(featureDimension(2)).toBe(4)
    expect(featureDimension(50)).toBe(2 ** 50)
  })
})

describe('estimating an entry', () => {
  it('swap test and compute-uncompute: P(0), qubits, error and shots', () => {
    close(swapP0(0.25), 0.625)
    expect(qubitsFor(4, 'cu')).toBe(4)
    expect(qubitsFor(4, 'swap')).toBe(9)
    expect(kernelSE(0.25, 1000, 'cu')).toBeCloseTo(0.0137, 4)
    expect(kernelSE(0.25, 1000, 'swap')).toBeCloseTo(0.0306, 4)
    expect(shotsFor(0.25, 0.01, 'cu')).toBe(1875)
    expect(shotsFor(0.25, 0.01, 'swap')).toBe(9375)
    // The swap test always costs (1 + k)/k times as many shots.
    close(shotsFor(0.25, 0.01, 'swap') / shotsFor(0.25, 0.01, 'cu'), 5)
  })

  it('the swap test error matches its binomial: 2√(p(1 − p)/S) with p = (1 + k)/2', () => {
    for (const k of [0.1, 0.5, 0.9]) close(kernelSE(k, 400, 'swap'), 2 * Math.sqrt(swapP0(k) * (1 - swapP0(k)) / 400))
  })

  it('a Gram matrix for 15 training and 7 test points is 210 circuits', () => {
    expect(gramCost(15, 7, 1000)).toEqual({ train: 105, test: 105, circuits: 210, shots: 210000 })
  })

  it('a sampled matrix keeps its diagonal and its symmetry', () => {
    const K = [[1, 0.3, 0.6], [0.3, 1, 0.2], [0.6, 0.2, 1]]
    const S = sampledMatrix(K, 500, 3)
    for (let i = 0; i < 3; i++) {
      expect(S[i][i]).toBe(1)
      for (let j = 0; j < 3; j++) expect(S[i][j]).toBe(S[j][i])
    }
  })
})

describe('the SVM', () => {
  it('solves a separable toy problem with the two closest points as support vectors', () => {
    const X = [[0], [1], [3], [4]]
    const y = [-1, -1, 1, 1]
    const K = kernelMatrix(X, X, (a, b) => a[0] * b[0] + 1)
    const m = trainSVM(K, y, { C: 100 })
    expect(m.support.sort()).toEqual([1, 2])
    const f = svmDecide(K, m, y)
    // The margin points sit on f = ±1.
    close(f[1], -1, 4)
    close(f[2], 1, 4)
    expect(accuracyOf(f, y)).toBe(1)
  })

  it('satisfies the dual constraints and beats the trivial α = 0 on the ad hoc data', () => {
    const r = compareOn('adhoc')
    const m = trainSVM(r.Kq, r.ytr, { C: 10 })
    close(m.alpha.reduce((s, a, i) => s + a * r.ytr[i], 0), 0, 8)
    for (const a of m.alpha) expect(a >= 0 && a <= 10 + 1e-9).toBe(true)
    expect(dualObjective(r.Kq, r.ytr, m.alpha)).toBeGreaterThan(0)
  })

  it('the comparison the chapter quotes, at bandwidth 1', () => {
    const a = compareOn('adhoc')
    expect([a.nTrain, a.nTest]).toEqual([15, 7])
    close(a.quantum.testAcc, 1)
    close(a.classical.testAcc, 6 / 7)
    expect(a.quantum.support).toBe(7)
    expect(a.classical.support).toBe(13)
    expect(a.quantum.alignment).toBeCloseTo(0.360, 3)
    expect(a.classical.alignment).toBeCloseTo(0.118, 3)
    const ri = compareOn('rings')
    close(ri.quantum.testAcc, 6 / 7)
    close(ri.classical.testAcc, 1)
    const b = compareOn('blobs')
    expect([b.nTrain, b.nTest]).toEqual([14, 6])
    close(b.quantum.testAcc, 4 / 6)
    close(b.classical.testAcc, 1)
  })

  it('the angle map ties or loses: 4 of 7 on ad hoc, every test point on rings and blobs', () => {
    close(compareOn('adhoc', { map: 'angle' }).quantum.testAcc, 4 / 7)
    close(compareOn('rings', { map: 'angle' }).quantum.testAcc, 1)
    close(compareOn('blobs', { map: 'angle' }).quantum.testAcc, 1)
  })

  it('bandwidth 0.2 ties the RBF SVM on all three; 0.1 loses ad hoc', () => {
    for (const d of ['adhoc', 'rings', 'blobs']) {
      const r = compareOn(d, { c: 0.2 })
      close(r.quantum.testAcc, r.classical.testAcc)
    }
    close(compareOn('adhoc', { c: 0.1 }).quantum.testAcc, 4 / 7)
  })

  it('shot noise breaks positive semidefiniteness at 100 shots but not the classifier', () => {
    const exact = compareOn('adhoc')
    expect(exact.quantum.minEig).toBeGreaterThan(0)
    const s100 = compareOn('adhoc', { shots: 100, seed: 1 })
    expect(s100.quantum.minEig).toBeCloseTo(-0.086, 3)
    close(s100.quantum.testAcc, 1)
    expect(compareOn('adhoc', { shots: 10000, seed: 1 }).quantum.minEig).toBeGreaterThan(0)
  })
})

describe('the geometric difference', () => {
  it('eigen and matrix functions are right on a known matrix', () => {
    const M = [[2, 1], [1, 2]]
    const vals = symEigen(M).values.sort((a, b) => a - b)
    close(vals[0], 1)
    close(vals[1], 3)
    const sq = matrixFunction(M, Math.sqrt)
    const back = sq.map((row) => [0, 1].map((j) => row[0] * sq[0][j] + row[1] * sq[1][j]))
    close(back[0][0], 2)
    close(back[0][1], 1)
  })

  it('a kernel compared with itself has g close to 1', () => {
    const r = compareOn('rings')
    expect(geometricDifference(r.Kc, r.Kc)).toBeCloseTo(1, 1)
  })

  it('the ZZ kernel is far from RBF (g about 4 to 5), the angle kernel close to it (about 1.2)', () => {
    const zz = ['adhoc', 'rings', 'blobs'].map((d) => { const r = compareOn(d); return geometricDifference(r.Kq, r.Kc) })
    expect(zz.map((g) => g.toFixed(2))).toEqual(['4.76', '5.16', '4.13'])
    const ang = ['adhoc', 'rings', 'blobs'].map((d) => { const r = compareOn(d, { map: 'angle' }); return geometricDifference(r.Kq, r.Kc) })
    expect(ang.map((g) => g.toFixed(2))).toEqual(['1.44', '1.19', '1.16'])
  })

  it('shrinking the bandwidth to 0.2 brings g down to about 1.7 to 1.9', () => {
    const g = ['adhoc', 'rings', 'blobs'].map((d) => { const r = compareOn(d, { c: 0.2 }); return geometricDifference(r.Kq, r.Kc) })
    expect(g.map((v) => v.toFixed(2))).toEqual(['1.90', '1.80', '1.68'])
  })
})

describe('concentration', () => {
  it('Haar mean and spread', () => {
    close(haarMean(4), 0.0625)
    expect(Math.sqrt(haarVariance(2))).toBeCloseTo(0.194, 3)
    expect(Math.sqrt(haarVariance(8))).toBeCloseTo(0.0039, 4)
  })

  it('at bandwidth 1 the ZZ kernel tracks the Haar values, and the spread collapses', () => {
    const t = concentrationTable(1)
    const at = (n) => t.find((r) => r.n === n)
    expect(at(2).sd).toBeCloseTo(0.215, 3)
    expect(at(8).sd).toBeCloseTo(0.0051, 4)
    expect(at(8).mean).toBeCloseTo(0.0050, 4)
    expect(at(8).shotsToResolve).toBe(18845)
  })

  it('bandwidth 0.02 keeps the spread at 8 qubits, 22 times wider', () => {
    const narrow = concentrationTable(0.02).find((r) => r.n === 8)
    const wide = concentrationTable(1).find((r) => r.n === 8)
    expect(narrow.sd).toBeCloseTo(0.115, 3)
    expect(narrow.mean).toBeCloseTo(0.310, 3)
    expect(narrow.shotsToResolve).toBe(1629)
    expect(Math.round(narrow.sd / wide.sd)).toBe(22)
  })

  it('is seeded: the same call gives the same numbers', () => {
    expect(concentrationAt(5, { c: 1 })).toEqual(concentrationAt(5, { c: 1 }))
  })

  it('fitOn draws the same model compareOn scores', () => {
    const fit = fitOn('adhoc')
    expect(fit.model.support.length).toBe(7)
    const r = compareOn('adhoc')
    const vals = fit.Xte.map((x) => decisionAt(fit, x))
    close(accuracyOf(vals, fit.yte), r.quantum.testAcc)
    const rbf = fitOn('rings', { kernel: 'rbf' })
    close(accuracyOf(rbf.Xte.map((x) => decisionAt(rbf, x)), rbf.yte), 1)
  })

  it('minEigenvalue is re-exported from the project module', () => {
    close(minEigenvalue([[2, 1], [1, 2]]), 1)
  })
})
