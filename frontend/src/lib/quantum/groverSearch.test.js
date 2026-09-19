/**
 * Grover's Search project: measurement and the query race.
 *
 * The amplitudes themselves are pinned in grover.test.js. These tests pin the
 * numbers the project brief quotes (12.5%, 78.1%, 94.5%, 33.0%; about 3.2
 * against 4.4 queries at N = 8) so the lab and the brief cannot drift apart.
 */

import { describe, expect, it } from 'vitest'
import { groverTimeline } from './grover.js'
import {
  DATABASE, toBits, hitProbability, expectedClassicalQueries, expectedGroverQueries,
  classicalSearch, groverSearch, race, sampleCounts, oracleFlips,
} from './groverSearch.js'

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('the 8-item database', () => {
  it('writes indices in Qiskit order, so fig is 5 = |101⟩', () => {
    expect(DATABASE[5]).toBe('fig')
    expect(toBits(5)).toBe('101')
    expect(toBits(6)).toBe('110')
  })

  it('needs X on the qubits whose target bit is 0 (q0 is the low bit)', () => {
    expect(oracleFlips(5)).toEqual([1])      // 101: only q1 is 0
    expect(oracleFlips(6)).toEqual([0])      // 110: only q0 is 0
    expect(oracleFlips(0)).toEqual([0, 1, 2])
    expect(oracleFlips(7)).toEqual([])
  })
})

describe('hitProbability', () => {
  it('matches the numbers in the brief for N = 8', () => {
    expect(hitProbability(3, 0)).toBeCloseTo(0.125, 6)
    expect(hitProbability(3, 1)).toBeCloseTo(0.78125, 6)
    expect(hitProbability(3, 2)).toBeCloseTo(0.9453, 4)
    expect(hitProbability(3, 3)).toBeCloseTo(0.33008, 4)
    expect(hitProbability(3, 4)).toBeCloseTo(0.0120, 3)
  })

  it('agrees with stepping the amplitudes one iteration at a time', () => {
    const steps = groverTimeline(3, 5, 4)
    for (let k = 0; k <= 4; k++) {
      expect(steps[2 * k].amplitudes[5] ** 2).toBeCloseTo(hitProbability(3, k), 10)
    }
  })

  it('reaches about 96% for 16 items at 3 iterations (the brief challenge)', () => {
    expect(hitProbability(4, 3)).toBeCloseTo(0.9613, 4)
  })
})

describe('the worked diffuser example', () => {
  it('turns 7 × 0.354 and one −0.354 into 0.177 and 0.884 about a mean of 0.265', () => {
    const [, oracle, diffusion] = groverTimeline(3, 5, 1)
    expect(oracle.amplitudes[5]).toBeCloseTo(-0.35355, 5)
    expect(oracle.mean).toBeCloseTo(0.26517, 5)
    expect(diffusion.amplitudes[5]).toBeCloseTo(0.88388, 5)
    expect(diffusion.amplitudes[0]).toBeCloseTo(0.17678, 5)
  })
})

describe('expected queries', () => {
  it('classical: 4.375 for 8 items and never more than N − 1', () => {
    expect(expectedClassicalQueries(8)).toBeCloseTo(4.375, 10)
    expect(expectedClassicalQueries(4)).toBeCloseTo(2.25, 10)
    const rng = mulberry32(1)
    for (let t = 0; t < 2000; t++) {
      const q = classicalSearch(8, rng)
      expect(q).toBeGreaterThanOrEqual(1)
      expect(q).toBeLessThanOrEqual(7)
    }
  })

  it('Grover: about 3.17 for 8 items and about 26 for 1024', () => {
    expect(expectedGroverQueries(3)).toBeCloseTo(3 / 0.9453, 2)
    expect(expectedGroverQueries(10)).toBeGreaterThan(26)
    expect(expectedGroverQueries(10)).toBeLessThan(26.1)
    expect(expectedClassicalQueries(1024)).toBeCloseTo(512.5, 0)
  })

  it('Grover always pays in whole attempts of k + 1 queries', () => {
    const rng = mulberry32(7)
    for (let t = 0; t < 500; t++) {
      const { queries, attempts } = groverSearch(3, rng)
      expect(queries).toBe(attempts * 3)
    }
  })
})

describe('race', () => {
  it('lands near the expected values with a seeded generator', () => {
    const r = race(3, 20000, mulberry32(42))
    expect(r.N).toBe(8)
    expect(r.k).toBe(2)
    expect(r.classical).toBeCloseTo(4.375, 1)
    expect(r.grover).toBeCloseTo(3.174, 1)
  })

  it('widens the gap like √N', () => {
    const small = race(4, 4000, mulberry32(3))
    const large = race(10, 4000, mulberry32(3))
    expect(small.classical / small.grover).toBeLessThan(3)
    expect(large.classical / large.grover).toBeGreaterThan(15)
  })
})

describe('sampleCounts', () => {
  it('spends every shot and follows the probabilities', () => {
    const counts = sampleCounts([0.25, 0.75], 8000, mulberry32(9))
    expect(counts[0] + counts[1]).toBe(8000)
    expect(counts[1] / 8000).toBeCloseTo(0.75, 1)
  })
})
