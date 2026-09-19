import { describe, expect, it } from 'vitest'
import {
  ABORT_QBER, binaryEntropy, checkKey, ketOf, predictedQber, prepare, probZero,
  runBB84, secretFraction,
} from './bb84.js'

// A small seeded generator so the sampled tests are reproducible.
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

describe('one qubit', () => {
  it('reads back the bit for sure when the bases match', () => {
    for (const basis of ['Z', 'X']) {
      expect(probZero(prepare(0, basis), basis)).toBeCloseTo(1, 12)
      expect(probZero(prepare(1, basis), basis)).toBeCloseTo(0, 12)
    }
  })

  it('is a fair coin when the bases differ', () => {
    for (const bit of [0, 1]) {
      expect(probZero(prepare(bit, 'Z'), 'X')).toBeCloseTo(0.5, 12)
      expect(probZero(prepare(bit, 'X'), 'Z')).toBeCloseTo(0.5, 12)
    }
  })

  it('names the four states', () => {
    expect([ketOf(0, 'Z'), ketOf(1, 'Z'), ketOf(0, 'X'), ketOf(1, 'X')]).toEqual(['|0⟩', '|1⟩', '|+⟩', '|−⟩'])
  })
})

describe('the protocol', () => {
  it('keeps about half the qubits and has no errors on a clean channel', () => {
    const recs = runBB84(8000, {}, mulberry32(1))
    const c = checkKey(recs, 1)
    expect(Math.abs(c.sifted / 8000 - 0.5)).toBeLessThan(0.02)
    expect(c.trueQber).toBe(0)
  })

  it('gives a QBER near 25% when Eve intercepts every qubit', () => {
    const c = checkKey(runBB84(20000, { intercept: 1 }, mulberry32(2)), 1)
    expect(Math.abs(c.trueQber - 0.25)).toBeLessThan(0.015)
    expect(c.abort).toBe(true)
  })

  it('scales with the intercepted fraction and adds noise the right way', () => {
    expect(predictedQber(1, 0)).toBeCloseTo(0.25, 12)
    expect(predictedQber(0.3, 0)).toBeCloseTo(0.075, 12)
    expect(predictedQber(0, 0.05)).toBeCloseTo(0.05, 12)
    // Two independent error sources: an error from one can be undone by the other.
    expect(predictedQber(1, 0.1)).toBeCloseTo(0.25 + 0.1 - 2 * 0.025, 12)
    const c = checkKey(runBB84(20000, { intercept: 0.3, noise: 0.02 }, mulberry32(3)), 1)
    expect(Math.abs(c.trueQber - predictedQber(0.3, 0.02))).toBeLessThan(0.012)
  })

  it('lets Eve know exactly the kept bits where her basis matched Alice’s', () => {
    const c = checkKey(runBB84(20000, { intercept: 1 }, mulberry32(4)), 0)
    expect(Math.abs(c.eveKnows / c.kept - 0.5)).toBeLessThan(0.02)
  })

  it('throws the sample away and keeps the rest', () => {
    const recs = runBB84(4000, {}, mulberry32(5))
    const c = checkKey(recs, 0.25)
    expect(c.sampled + c.kept).toBe(c.sifted)
    expect(Math.abs(c.sampled / c.sifted - 0.25)).toBeLessThan(0.03)
    expect(c.keyA.length).toBe(c.kept)
    expect(c.abort).toBe(false)
  })

  it('cannot decide with nothing sampled', () => {
    const c = checkKey(runBB84(100, {}, mulberry32(6)), 0)
    expect(c.qber).toBeNull()
    expect(c.abort).toBe(false)
  })
})

describe('the abort threshold', () => {
  it('is where 1 − 2h(Q) reaches zero, about 11.0%', () => {
    expect(ABORT_QBER).toBeCloseTo(0.110028, 5)
    expect(secretFraction(ABORT_QBER)).toBeCloseTo(0, 9)
  })

  it('matches hand values of the binary entropy', () => {
    expect(binaryEntropy(0.5)).toBeCloseTo(1, 12)
    expect(binaryEntropy(0.05)).toBeCloseTo(0.286397, 5)
    expect(secretFraction(0)).toBe(1)
    expect(secretFraction(0.05)).toBeCloseTo(1 - 2 * 0.286397, 5)
    expect(secretFraction(0.2)).toBe(0)
  })
})
