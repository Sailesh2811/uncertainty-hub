import { describe, it, expect } from 'vitest'
import {
  EXAMPLE_CNF, EXAMPLE_VARS, verify, bruteForce, assignmentOf,
  majorityError, chernoffBound, runsFor,
  pathSum, statevector, randomCircuit, TINY_CIRCUITS, enumeratePaths, hadamardCount, pathCount, statevectorBytes,
  factorDecision, primeFactors, isPrime,
  porterThomasTail, fractionAbove, porterThomasRun, CLAIMS,
} from './complexityClasses.js'

describe('SAT', () => {
  it('the example has exactly two satisfying assignments, 0011 and 1011', () => {
    const b = bruteForce(EXAMPLE_CNF, EXAMPLE_VARS)
    expect(b.satisfying).toEqual([12, 13])
    expect(b.firstAt).toBe(13)
    expect(b.reads).toBe(196)
  })

  it('a certificate is checked in one pass; a wrong one names the clause it fails', () => {
    const good = verify(EXAMPLE_CNF, [false, false, true, true])
    expect(good).toEqual({ ok: true, failed: [], reads: 12 })
    expect(verify(EXAMPLE_CNF, [true, true, true, true]).failed).toEqual([3])
    expect(assignmentOf(12, 4)).toEqual([false, false, true, true])
  })
})

describe('majority vote', () => {
  it('matches the binomial tail by hand', () => {
    expect(majorityError(1 / 3, 1)).toBeCloseTo(1 / 3, 12)
    expect(majorityError(1 / 3, 3)).toBeCloseTo(7 / 27, 12)
    expect(majorityError(1 / 3, 5)).toBeCloseTo(51 / 243, 12)
    expect(majorityError(0.1, 3)).toBeCloseTo(0.028, 12)
    expect(() => majorityError(0.3, 4)).toThrow()
  })

  it('needs 47 runs for 1% and 193 for one in a million at p = 1/3', () => {
    expect(majorityError(1 / 3, 45)).toBeGreaterThan(0.01)
    expect(majorityError(1 / 3, 47)).toBeLessThanOrEqual(0.01)
    expect(runsFor(1 / 3, 0.01)).toBe(47)
    expect(runsFor(1 / 3, 1e-6)).toBe(193)
    expect(runsFor(0.5, 0.01)).toBe(Infinity)
  })

  it('the Hoeffding bound always lies above the exact tail', () => {
    for (const p of [0.1, 0.25, 1 / 3, 0.45]) {
      for (const k of [1, 3, 11, 51, 101]) expect(chernoffBound(p, k)).toBeGreaterThanOrEqual(majorityError(p, k))
    }
    expect(chernoffBound(1 / 3, 47)).toBeCloseTo(Math.exp(-47 / 18), 12)
  })
})

describe('path sum', () => {
  it('H then H: the paths to |0⟩ add, the paths to |1⟩ cancel', () => {
    const hh = TINY_CIRCUITS.hh.gates
    const to0 = pathSum(hh, 0, 0)
    const to1 = pathSum(hh, 0, 1)
    expect(to0.re).toBeCloseTo(1, 12)
    expect([to0.plus, to0.minus, to0.paths]).toEqual([2, 0, 4])
    expect(to1.re).toBeCloseTo(0, 12)
    expect([to1.plus, to1.minus]).toEqual([1, 1])
    expect(pathSum(TINY_CIRCUITS.hzh.gates, 0, 1).re).toBeCloseTo(1, 12)
    expect(enumeratePaths(TINY_CIRCUITS.bell.gates)).toHaveLength(4)
  })

  it('agrees with the statevector on every output of random circuits', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const [n, d] of [[1, 6], [2, 4], [3, 5], [4, 6]]) {
        const g = randomCircuit(n, d, seed)
        const sv = statevector(g, n)
        for (let y = 0; y < 2 ** n; y++) {
          const r = pathSum(g, 0, y)
          expect(r.re).toBeCloseTo(sv.re[y], 10)
          expect(r.im).toBeCloseTo(sv.im[y], 10)
          expect(r.paths).toBe(pathCount(g))
          expect(r.stack).toBe(g.length + 1)
        }
      }
    }
  })

  it('a deeper circuit extends a shallower one with the same seed', () => {
    const short = randomCircuit(4, 3, 5)
    expect(randomCircuit(4, 6, 5).slice(0, short.length)).toEqual(short)
  })

  it('pins the lab: seed 5 grows 1, 3, 6, 7, 9, 11 Hadamards; seed 3 gives 0.177 − 0.073i', () => {
    expect([1, 2, 3, 4, 5, 6].map((d) => hadamardCount(randomCircuit(4, d, 5)))).toEqual([1, 3, 6, 7, 9, 11])
    const deep = pathSum(randomCircuit(4, 6, 5), 0, 0)
    expect([deep.paths, deep.ending, deep.stack]).toEqual([2048, 128, 26])
    expect(Math.hypot(deep.re, deep.im)).toBeLessThan(1e-12)
    const s3 = pathSum(randomCircuit(4, 6, 3), 0, 0)
    expect(s3.re).toBeCloseTo(0.177, 3)
    expect(s3.im).toBeCloseTo(-0.073, 3)
    expect(s3.stack).toBe(26)
  })

  it('50 qubits of statevector are 18 petabytes', () => {
    expect(statevectorBytes(50) / 1e15).toBeCloseTo(18.0, 1)
    expect(2 ** 20).toBe(1048576)
  })
})

describe('factoring as a decision problem', () => {
  it('certifies yes with a factor and no with the factorisation', () => {
    expect(factorDecision(91, 10)).toMatchObject({ answer: 'yes', certificate: [7] })
    expect(factorDecision(91, 5)).toMatchObject({ answer: 'no', certificate: [7, 13] })
    expect(primeFactors(3233)).toEqual([53, 61])
    expect(primeFactors(221)).toEqual([13, 17])
    expect([2, 13, 61].every(isPrime)).toBe(true)
    expect(isPrime(91)).toBe(false)
  })
})

describe('Porter-Thomas', () => {
  it('the law gives e^(−1) = 0.368 and e^(−2) = 0.135', () => {
    expect(porterThomasTail(1)).toBeCloseTo(0.368, 3)
    expect(porterThomasTail(2)).toBeCloseTo(0.135, 3)
    expect(fractionAbove([0.5, 0.25, 0.25, 0], 1)).toBe(0.25)
  })

  it('a deep 12-qubit circuit follows it; a depth-1 circuit does not', () => {
    const deep = porterThomasRun(12, 20, 1)
    expect(deep.above1).toBeCloseTo(0.354, 3)
    expect(deep.above2).toBeCloseTo(0.134, 3)
    expect(deep.Z).toBeCloseTo(2.152, 3)
    const flat = porterThomasRun(12, 1, 1)
    expect(flat.above1).toBeCloseTo(0.197, 3)
    expect(flat.Z).toBeCloseTo(9.110, 3)
  })
})

describe('claims', () => {
  it('six theorems, three oracle results, six conjectures', () => {
    const count = (s) => CLAIMS.filter((c) => c.status === s).length
    expect([count('theorem'), count('oracle'), count('conjecture')]).toEqual([6, 3, 6])
  })
})
