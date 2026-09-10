import { describe, it, expect } from 'vitest'
import {
  hadamardWalkTrace, hadamardWalkDistribution, hadamardWalkStd,
  classicalWalkDistribution, classicalWalkStd, distributionMoments,
  jacobiEigen, ctqwEvolver, ctqwProbabilities,
  pathGraph, searchHamiltonian, uniformVector, searchHittingTime,
} from './quantumWalk.js'

describe('the discrete-time coined walk', () => {
  it('keeps every distribution normalised to 1', () => {
    for (const steps of [1, 2, 5, 12, 30]) {
      const total = hadamardWalkDistribution(steps).reduce((t, r) => t + r.prob, 0)
      expect(total).toBeCloseTo(1, 9)
    }
  })

  it('reaches only positions of the same parity as the step count, and never past it', () => {
    const steps = 10
    for (const { pos, prob } of hadamardWalkDistribution(steps)) {
      if (prob > 1e-12) {
        expect(Math.abs(pos) % 2).toBe(steps % 2)
        expect(Math.abs(pos)).toBeLessThanOrEqual(steps)
      }
    }
  })

  it('matches known amplitudes after one step, starting from coin |0> at the origin', () => {
    const trace = hadamardWalkTrace(1)
    const afterOne = trace[1]
    // H|0> = (|0>+|1>)/sqrt2; shift sends the |0>-coin part left, the
    // |1>-coin part right, so position -1 carries the (still) |0>-coin
    // amplitude and position +1 carries the |1>-coin amplitude, each 1/sqrt2.
    const left = afterOne.amp0[0] // offset 0 == position -1 for steps=1
    const right = afterOne.amp1[2] // offset 2 == position +1
    expect(left.re).toBeCloseTo(Math.SQRT1_2, 9)
    expect(left.im).toBeCloseTo(0, 9)
    expect(right.re).toBeCloseTo(Math.SQRT1_2, 9)
    expect(right.im).toBeCloseTo(0, 9)
  })

  it('spreads asymmetrically, unlike the classical walk it is compared against', () => {
    const dist = hadamardWalkDistribution(40)
    const left = dist.filter((r) => r.pos < 0).reduce((t, r) => t + r.prob, 0)
    const right = dist.filter((r) => r.pos > 0).reduce((t, r) => t + r.prob, 0)
    expect(Math.abs(left - right)).toBeGreaterThan(0.05)
  })
})

describe('the classical walk, for comparison', () => {
  it('keeps every distribution normalised to 1', () => {
    for (const steps of [1, 5, 20, 60]) {
      const total = classicalWalkDistribution(steps).reduce((t, r) => t + r.prob, 0)
      expect(total).toBeCloseTo(1, 9)
    }
  })

  it('has standard deviation exactly sqrt(steps), matching the distribution\'s own moments', () => {
    for (const steps of [4, 16, 36]) {
      const measured = distributionMoments(classicalWalkDistribution(steps)).std
      expect(measured).toBeCloseTo(classicalWalkStd(steps), 6)
      expect(classicalWalkStd(steps)).toBeCloseTo(Math.sqrt(steps), 9)
    }
  })
})

describe('the quantum-classical spread gap', () => {
  it('grows the quantum standard deviation roughly linearly and the classical one as its square root', () => {
    const s60 = hadamardWalkStd(60)
    const s30 = hadamardWalkStd(30)
    // Linear growth means doubling the steps roughly doubles the std.
    expect(s60 / s30).toBeGreaterThan(1.6)
    expect(s60 / s30).toBeLessThan(2.4)
    // sqrt growth means doubling the steps multiplies std by about sqrt(2).
    const c60 = classicalWalkStd(60)
    const c30 = classicalWalkStd(30)
    expect(c60 / c30).toBeCloseTo(Math.sqrt(2), 2)
  })

  it('has the quantum walk spreading further than the classical one at a large step count', () => {
    expect(hadamardWalkStd(100)).toBeGreaterThan(classicalWalkStd(100))
  })
})

describe('jacobiEigen', () => {
  it('diagonalises a small symmetric matrix exactly', () => {
    const A = [[2, 1], [1, 2]] // eigenvalues 1 and 3
    const { values } = jacobiEigen(A)
    expect([...values].sort((a, b) => a - b)).toEqual([expect.closeTo(1, 9), expect.closeTo(3, 9)])
  })

  it('reconstructs the original matrix from its own eigendecomposition', () => {
    const A = pathGraph(5)
    const { values, vectors } = jacobiEigen(A)
    const n = A.length
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        let sum = 0
        for (let k = 0; k < n; k += 1) sum += vectors[i][k] * values[k] * vectors[j][k]
        expect(sum).toBeCloseTo(A[i][j], 6)
      }
    }
  })
})

describe('the continuous-time walk', () => {
  it('conserves total probability at every time', () => {
    const n = 9
    const evolver = ctqwEvolver(pathGraph(n), uniformVector(n))
    for (const t of [0, 0.5, 2, 7.3]) {
      const total = ctqwProbabilities(evolver, t).reduce((s, p) => s + p, 0)
      expect(total).toBeCloseTo(1, 8)
    }
  })

  it('starts exactly where it is told to, at t = 0', () => {
    const n = 6
    const start = Array.from({ length: n }, (_, i) => (i === 2 ? 1 : 0))
    const evolver = ctqwEvolver(pathGraph(n), start)
    const probs = ctqwProbabilities(evolver, 0)
    expect(probs[2]).toBeCloseTo(1, 9)
    expect(probs.reduce((s, p, i) => (i === 2 ? s : s + p), 0)).toBeCloseTo(0, 9)
  })

  it('moves probability away from the start node as time advances', () => {
    const n = 9
    const start = Array.from({ length: n }, (_, i) => (i === 4 ? 1 : 0))
    const evolver = ctqwEvolver(pathGraph(n), start)
    expect(ctqwProbabilities(evolver, 1.5)[4]).toBeLessThan(1)
  })
})

describe('the search Hamiltonian and its hitting time', () => {
  it('builds a symmetric matrix with the marked vertex singled out on the diagonal', () => {
    const H = searchHamiltonian(6, 2)
    for (let i = 0; i < 6; i += 1) {
      for (let j = 0; j < 6; j += 1) expect(H[i][j]).toBeCloseTo(H[j][i], 12)
    }
    expect(H[2][2]).toBeLessThan(H[0][0])
  })

  it('reports a classical hitting time of exactly n - 1 steps', () => {
    expect(searchHittingTime(10).classicalSteps).toBe(9)
    expect(searchHittingTime(25).classicalSteps).toBe(24)
  })

  it('finds a peak probability at the marked vertex well above the starting 1/n', () => {
    const { quantumProb } = searchHittingTime(16)
    expect(quantumProb).toBeGreaterThan(4 / 16)
  })

  it('grows the quantum hitting time slower than the classical one as the graph grows', () => {
    const small = searchHittingTime(9)
    const big = searchHittingTime(36)
    // Graph is 4x larger; classical hitting time scales linearly (4x), quantum roughly as sqrt (2x).
    expect(big.classicalSteps / small.classicalSteps).toBeCloseTo(4, 0)
    expect(big.quantumTime / small.quantumTime).toBeLessThan(3)
    expect(big.quantumTime / small.quantumTime).toBeGreaterThan(1.3)
  })
})
