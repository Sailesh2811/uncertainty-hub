import { describe, it, expect } from 'vitest'
import {
  groverIterations, successProbability, groverRun, uniformState, distance, traceDistancePure,
  maxOutcomeGap, hybridTrace, oneQueryGap, distancesForEveryItem, summedDistance, summedBound,
  queryLowerBound, successCeiling, firstAllowedT, groverFirstReaching, chebyshev, orPolynomial,
  orPolynomialError, orChebyshevDegree, binomial, alternatingSum, deutschRun, pairedParitySuccess,
  parityTable, parityQueries, bruteForce, problemScalings, groverAngle,
} from './lowerBounds.js'

const POW2 = [4, 8, 16, 32, 64, 128, 256]

describe('Grover runs', () => {
  it('uses ⌊(π/4)√N⌋ iterations and matches sin²((2T+1)θ) on the simulated state', () => {
    expect([4, 16, 64, 256, 1024, 1e6].map(groverIterations)).toEqual([1, 3, 6, 12, 25, 785])
    for (const N of [4, 16, 64, 256]) {
      for (let T = 0; T <= groverIterations(N) + 2; T += 1) {
        const psi = groverRun(N, 3, T)[T]
        expect(psi[3] ** 2).toBeCloseTo(successProbability(N, T), 12)
      }
    }
    expect(successProbability(4, 1)).toBeCloseTo(1, 12)
    expect(successProbability(16, 3)).toBeCloseTo(0.9613, 4)
  })

  it('the run with no marked item never leaves |s⟩', () => {
    const s = uniformState(64)
    for (const psi of groverRun(64, null, 6)) expect(distance(psi, s)).toBeLessThan(1e-12)
  })
})

describe('the hybrid argument', () => {
  it('one query moves two states apart by exactly 2|α_x|', () => {
    const phi = groverRun(16, 2, 2)[2]
    for (const x of [0, 2, 7]) {
      const { alpha, gap } = oneQueryGap(phi, x)
      expect(gap).toBeCloseTo(2 * Math.abs(alpha), 12)
    }
    expect(oneQueryGap(uniformState(16), 5).gap).toBeCloseTo(0.5, 12)
  })

  it('N = 16, x = 5: distances 0, 0.5, 0.968, 1.375 against bounds 0, 0.5, 1, 1.5', () => {
    const rows = hybridTrace(16, 5, 3)
    expect(rows.map((r) => r.bound)).toEqual([0, 0.5, 1, 1.5])
    expect(rows[1].dist).toBeCloseTo(0.5, 12)
    expect(rows[2].dist).toBeCloseTo(0.968, 3)
    expect(rows[3].dist).toBeCloseTo(1.375, 12)
    for (const N of POW2) for (const r of hybridTrace(N, 1, groverIterations(N) + 2)) expect(r.dist).toBeLessThanOrEqual(r.bound + 1e-12)
  })

  it('the distance is 2 sin(Tθ) for every marked item', () => {
    for (const N of [16, 64]) {
      const T = 3
      for (const d of distancesForEveryItem(N, T)) expect(d).toBeCloseTo(2 * Math.sin(T * groverAngle(N)), 12)
    }
  })

  it('summed distances stay under 2T√N, with equality at T = 1', () => {
    expect(summedDistance(16, 1)).toBeCloseTo(8, 12)
    expect(summedDistance(16, 3)).toBeCloseTo(22, 12)
    expect(summedBound(16, 3)).toBe(24)
    expect(summedDistance(64, 6)).toBeCloseTo(87.434, 3)
    expect(summedDistance(256, 12)).toBeCloseTo(349.182, 3)
    expect(summedBound(256, 12)).toBe(384)
    expect(summedDistance(4, 2)).toBeCloseTo(4 * Math.sqrt(3), 12)
    for (const N of POW2) for (let T = 0; T <= groverIterations(N) + 2; T += 1) {
      expect(summedDistance(N, T)).toBeLessThanOrEqual(summedBound(N, T) + 1e-9)
    }
  })

  it('the lower bound (2N/3 − 1)/(2√N), and Grover sits above it', () => {
    expect(queryLowerBound(16)).toBeCloseTo(1.208, 3)
    expect(queryLowerBound(64)).toBeCloseTo(2.604, 3)
    expect(queryLowerBound(256)).toBeCloseTo(5.302, 3)
    expect(queryLowerBound(1e6)).toBeCloseTo(333.333, 3)
    expect([16, 64, 256].map((N) => firstAllowedT(N))).toEqual([2, 3, 6])
    expect([16, 64, 256].map((N) => groverFirstReaching(N))).toEqual([2, 4, 8])
    for (const N of POW2) {
      for (let T = 0; T <= groverIterations(N) + 2; T += 1) expect(successProbability(N, T)).toBeLessThanOrEqual(successCeiling(N, T) + 1e-12)
      expect(groverFirstReaching(N)).toBeGreaterThanOrEqual(firstAllowedT(N))
    }
    expect(successCeiling(16, 1)).toBeCloseTo(0.5625, 12)
    expect(successProbability(16, 1)).toBeCloseTo(0.4727, 4)
    expect(successCeiling(256, 6)).toBeCloseTo(0.7539, 4)
    expect(successProbability(256, 6)).toBeCloseTo(0.5276, 4)
  })
})

describe('from distance to probability', () => {
  it('outcome gap ≤ trace distance ≤ Euclidean distance, at N = 16, T = 3', () => {
    const a = groverRun(16, null, 3)[3]
    const b = groverRun(16, 5, 3)[3]
    expect(distance(a, b)).toBeCloseTo(1.375, 12)
    expect(traceDistancePure(a, b)).toBeCloseTo(0.9985, 4)
    expect(maxOutcomeGap(a, b)).toBeCloseTo(0.8988, 4)
    expect(maxOutcomeGap(a, b)).toBeCloseTo(successProbability(16, 3) - 1 / 16, 12)
  })
})

describe('polynomials', () => {
  it('Chebyshev values', () => {
    expect(chebyshev(3, 0.5)).toBeCloseTo(4 * 0.125 - 1.5, 12)
    expect(chebyshev(3, 2)).toBeCloseTo(4 * 8 - 6, 9)
    expect(chebyshev(3, -2)).toBeCloseTo(-26, 9)
    expect(chebyshev(4, -2)).toBeCloseTo(8 * 16 - 8 * 4 + 1, 9)
  })

  it('the OR polynomial is 0 at k = 0 and within its error of 1 elsewhere', () => {
    expect(orPolynomial(16, 4, 0)).toBeCloseTo(0, 12)
    expect(orPolynomialError(16, 4)).toBeCloseTo(0.2549, 4)
    expect(orPolynomialError(64, 8)).toBeCloseTo(0.2631, 4)
    expect(orPolynomialError(256, 15)).toBeCloseTo(0.2990, 4)
    expect(orPolynomialError(256, 14)).toBeCloseTo(0.3366, 4)
    expect([4, 16, 64, 256, 1024, 1e6].map((N) => orChebyshevDegree(N))).toEqual([2, 4, 8, 15, 29, 882])
    for (const N of [16, 64, 256]) {
      expect(orPolynomialError(N, orChebyshevDegree(N))).toBeLessThanOrEqual(1 / 3)
      expect(orPolynomialError(N, orChebyshevDegree(N) - 1)).toBeGreaterThan(1 / 3)
    }
  })

  it('alternating binomial sums vanish below degree N', () => {
    expect(binomial(4, 2)).toBe(6)
    for (const N of [2, 4, 6]) {
      for (let j = 0; j < N; j += 1) expect(alternatingSum(N, j)).toBe(0)
    }
    expect(alternatingSum(2, 2)).toBe(2)
    expect(alternatingSum(4, 4)).toBe(24)
  })

  it('Deutsch finds x0 ⊕ x1 with one query; its amplitude is degree 1 in ±1 form', () => {
    for (const [x0, x1] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const { a1, p1 } = deutschRun(x0, x1)
      const y0 = x0 ? -1 : 1
      const y1 = x1 ? -1 : 1
      expect(a1).toBeCloseTo((y0 - y1) / 2, 12)
      expect(p1).toBeCloseTo((1 - y0 * y1) / 2, 12)
      expect(Math.round(p1)).toBe(x0 ^ x1)
    }
  })

  it('pairing: below N/2 queries every input succeeds with probability 1/2', () => {
    expect(parityQueries(2)).toBe(1)
    expect(parityQueries(16)).toBe(8)
    for (const N of [2, 4]) {
      for (let T = 0; T < N / 2; T += 1) {
        const t = parityTable(N, T)
        expect(t.worst).toBe(0.5)
        expect(t.average).toBe(0.5)
      }
      expect(parityTable(N, N / 2).worst).toBe(1)
    }
    expect(pairedParitySuccess([1, 0, 1, 1], 1)).toBe(0.5)
  })
})

describe('consequences', () => {
  it('brute force over 2^n witnesses', () => {
    expect(bruteForce(20).grover).toBe(804)
    expect(bruteForce(40).root).toBe(2 ** 20)
    expect(bruteForce(40).grover).toBe(823549)
  })

  it('search, collision and distinctness at N = 10^6', () => {
    const s = problemScalings(1e6)
    expect(s.search.quantum).toBeCloseTo(1000, 9)
    expect(s.collision.classical).toBeCloseTo(1000, 9)
    expect(s.collision.quantum).toBeCloseTo(100, 9)
    expect(s.distinctness.quantum).toBeCloseTo(10000, 6)
  })
})
