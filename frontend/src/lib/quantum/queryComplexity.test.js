import { describe, expect, it } from 'vitest'
import {
  bits, fromBits, dot, bitOracle, bitOracleMatrix, matMulReal, oracleOnTarget, TARGETS, hadamardAll,
  bvStages, bvProbabilities, bvClassical, bvClassicalQueries, orDeterministicQueries, orRandomQueries,
  orRandomSuccess, gf2Rref, gf2Rank, gf2Independent, gf2Nullspace, gf2Candidates, simonFunction,
  simonDistribution, orthogonalOutcomes, simonExpectedRuns, simonRun, collisionProbability, collisionApprox,
  queriesForCollision, expectedCollisionQueries, classicalSearch, seededRng,
} from './queryComplexity.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('bit strings and the oracle', () => {
  it('reads strings most significant bit first and takes dot products mod 2', () => {
    expect(fromBits('101')).toBe(5)
    expect(bits(5, 3)).toBe('101')
    expect(dot(fromBits('101'), fromBits('111'))).toBe(0)
    expect(dot(fromBits('101'), fromBits('100'))).toBe(1)
  })

  it('U_f is a permutation and its own inverse', () => {
    const and = (x) => (x === 3 ? 1 : 0)
    expect(bitOracle(and, 3, 0)).toEqual({ x: 3, y: 1 })
    expect(bitOracle(and, 3, 1)).toEqual({ x: 3, y: 0 })
    const U = bitOracleMatrix(and, 2)
    const UU = matMulReal(U, U)
    UU.forEach((row, i) => row.forEach((v, j) => expect(v).toBe(i === j ? 1 : 0)))
  })

  it('with the target in |−⟩ the call is the phase (−1)^f(x); with |0⟩ it is not a phase', () => {
    expect(oracleOnTarget(1, TARGETS.minus).phase).toBe(-1)
    expect(oracleOnTarget(0, TARGETS.minus).phase).toBe(1)
    expect(oracleOnTarget(1, TARGETS.zero).phase).toBe(null)
    expect(oracleOnTarget(1, TARGETS.plus).phase).toBe(1)
  })
})

describe('Bernstein-Vazirani', () => {
  it('H twice is the identity', () => {
    const v = [0.1, 0.7, -0.2, 0.3]
    hadamardAll(hadamardAll(v)).forEach((a, i) => close(a, v[i]))
  })

  it('n = 3, s = 101: amplitudes 0.354, signs (−1)^(s·x), then all weight on 101', () => {
    const { spread, marked, final } = bvStages(3, 5)
    spread.forEach((a) => close(a, 1 / Math.sqrt(8)))
    expect(marked.map((a) => Math.sign(a))).toEqual([1, -1, 1, -1, -1, 1, -1, 1])
    close(final[5], 1)
    close(final[0], 0)
    for (let n = 1; n <= 5; n++) for (let s = 0; s < 2 ** n; s++) close(bvProbabilities(n, s)[s], 1)
  })

  it('classically, n queries on unit strings read s one bit each', () => {
    const c = bvClassical(5, fromBits('10110'))
    expect(c.queries).toHaveLength(5)
    expect(c.recovered).toBe(fromBits('10110'))
    expect(bvClassicalQueries(5)).toBe(5)
  })
})

describe('OR', () => {
  it('N deterministic reads; 11 random reads of 16 for error at most 1/3', () => {
    expect(orDeterministicQueries(16)).toBe(16)
    expect(orRandomQueries(16, 1 / 3)).toBe(11)
    close(orRandomSuccess(16, 11), 0.6875)
    expect(orRandomQueries(1000, 1 / 3)).toBe(667)
  })
})

describe('GF(2) elimination', () => {
  it('ranks, null spaces and candidates', () => {
    expect(gf2Rank([fromBits('001'), fromBits('111')], 3)).toBe(2)
    expect(gf2Rank([fromBits('110'), fromBits('110')], 3)).toBe(1)
    expect(gf2Rref([fromBits('111'), fromBits('001')], 3).rows).toEqual([fromBits('110'), fromBits('001')])
    expect(gf2Nullspace([fromBits('001'), fromBits('111')], 3)).toEqual([fromBits('110')])
    expect(gf2Candidates([fromBits('001'), fromBits('111')], 3)).toEqual([fromBits('110')])
    expect(gf2Candidates([fromBits('001')], 3)).toHaveLength(3)
    expect(gf2Independent([fromBits('001')], 0, 3)).toBe(false)
  })

  it('the null space really is orthogonal to every row, on random systems', () => {
    const rng = seededRng(3)
    for (let t = 0; t < 200; t++) {
      const n = 2 + Math.floor(rng() * 5)
      const rows = Array.from({ length: Math.floor(rng() * n) }, () => Math.floor(rng() * 2 ** n))
      const basis = gf2Nullspace(rows, n)
      expect(basis.length).toBe(n - gf2Rank(rows, n))
      for (const b of basis) for (const r of rows) expect(dot(b, r)).toBe(0)
    }
  })
})

describe('Simon', () => {
  it('the function is two-to-one with f(x) = f(x ⊕ s)', () => {
    const s = fromBits('110')
    const t = simonFunction(3, s)
    for (let x = 0; x < 8; x++) expect(t[x]).toBe(t[x ^ s])
    expect(new Set(t).size).toBe(4)
  })

  it('every run returns a uniform z with z·s = 0', () => {
    for (const [n, s] of [[3, 6], [4, 9], [5, 22]]) {
      const P = simonDistribution(simonFunction(n, s))
      const ok = orthogonalOutcomes(n, s)
      expect(ok).toHaveLength(2 ** (n - 1))
      P.forEach((p, z) => close(p, ok.includes(z) ? 2 / 2 ** n : 0))
    }
    expect(orthogonalOutcomes(3, 6).map((z) => bits(z, 3))).toEqual(['000', '001', '110', '111'])
  })

  it('expected runs: 2, 3.333, 4.476, 5.543, and always below n + 0.607', () => {
    close(simonExpectedRuns(2), 2)
    close(simonExpectedRuns(3), 10 / 3)
    expect(simonExpectedRuns(4)).toBeCloseTo(4.476, 3)
    expect(simonExpectedRuns(5)).toBeCloseTo(5.543, 3)
    expect(simonExpectedRuns(20)).toBeCloseTo(20.607, 3)
    for (let n = 2; n < 40; n++) expect(simonExpectedRuns(n)).toBeLessThan(n + 0.607)
  })

  it('seeded runs always find s, and average near the exact expectation', () => {
    let total = 0
    for (let seed = 1; seed <= 2000; seed++) {
      const r = simonRun(4, 9, seed)
      expect(r.solved).toBe(9)
      total += r.queries
    }
    expect(Math.abs(total / 2000 - simonExpectedRuns(4))).toBeLessThan(0.1)
  })

  it('the seeded runs the lab and chapter quote', () => {
    const r3 = simonRun(3, fromBits('110'), 1)
    expect(r3.steps.map((s) => bits(s.z, 3))).toEqual(['110', '000', '110', '111'])
    expect(r3.queries).toBe(4)
    const r5 = simonRun(5, fromBits('10110'), 1)
    expect(r5.queries).toBe(6)
    expect(bits(r5.steps[1].z, 5)).toBe('00000')
    expect(r5.steps.map((s) => s.candidates.length)).toEqual([15, 15, 7, 3, 3, 1])
    expect(classicalSearch(5, fromBits('10110'), 1).queries).toBe(10)
    expect(classicalSearch(5, fromBits('10110'), 1).found).toBe(fromBits('10110'))
  })
})

describe('the classical cost', () => {
  it('n = 10, k = 32: approximation 0.5, exact 0.393', () => {
    close(collisionApprox(10, 32), 0.5)
    expect(collisionProbability(10, 32)).toBeCloseTo(0.393, 3)
    close(collisionProbability(10, 32), 1 - Math.exp(-0.5), 1e-3)
  })

  it('half a chance needs 38 queries at n = 10 and 1206 at n = 20', () => {
    expect(queriesForCollision(10, 0.5)).toBe(38)
    expect(queriesForCollision(20, 0.5)).toBe(1206)
    expect(queriesForCollision(5, 0.5)).toBe(7)
  })

  it('expected queries to the first collision: 3.657, 7.145, 40.116', () => {
    expect(expectedCollisionQueries(3)).toBeCloseTo(3.657, 3)
    expect(expectedCollisionQueries(5)).toBeCloseTo(7.145, 3)
    expect(expectedCollisionQueries(10)).toBeCloseTo(40.116, 3)
  })

  it('a collision search recovers s from its pair', () => {
    for (let seed = 1; seed < 30; seed++) {
      const r = classicalSearch(4, 9, seed)
      expect(r.found).toBe(9)
    }
  })
})
