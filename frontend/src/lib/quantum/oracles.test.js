/**
 * Deutsch–Jozsa / Bernstein–Vazirani numerics, checked against hand-computed
 * values: constant gives all zeros, balanced never does, s·x gives s, and the
 * classical query counts match the brief (2^(n−1) + 1 and n).
 */

import { describe, expect, it } from 'vitest'
import {
  dot, toBits, constantTable, linearTable, randomBalanced, presets, classify, linearForm,
  kickback, finalAmplitudes, probabilities, sampleCounts, mysteryOracle, classicalPlan,
  classicalVerdict, classicalQueriesToDecide, randomGuessError,
} from './oracles.js'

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

describe('bits and the dot product', () => {
  it('writes x as q(n−1) … q0, like Qiskit', () => {
    expect(toBits(5, 3)).toBe('101')
    expect(toBits(11, 4)).toBe('1011')
  })

  it('counts shared 1 bits mod 2', () => {
    expect(dot(0b101, 0b111)).toBe(0)
    expect(dot(0b101, 0b100)).toBe(1)
    expect(dot(0b1011, 0b0001)).toBe(1)
    expect(dot(0, 0b111)).toBe(0)
  })
})

describe('classify and linearForm', () => {
  it('sorts the presets', () => {
    const [zero, one, first, parity] = presets(3)
    expect(classify(zero.table)).toBe('constant')
    expect(classify(one.table)).toBe('constant')
    expect(classify(first.table)).toBe('balanced')
    expect(classify(parity.table)).toBe('balanced')
    expect(classify([0, 0, 0, 1])).toBe('neither')
  })

  it('finds the secret of s·x ⊕ b, and refuses a nonlinear table', () => {
    expect(linearForm(linearTable(4, 0b1011), 4)).toEqual({ s: 0b1011, b: 0 })
    expect(linearForm(linearTable(3, 0b110, 1), 3)).toEqual({ s: 0b110, b: 1 })
    expect(linearForm([0, 1, 1, 1], 2)).toBeNull()
  })

  it('makes a random balanced table with exactly half ones', () => {
    const t = randomBalanced(4, mulberry32(1))
    expect(t.length).toBe(16)
    expect(t.filter(Boolean).length).toBe(8)
  })
})

describe('the circuit', () => {
  it('kicks f(x) back as a sign on each input', () => {
    const k = kickback([0, 1, 1, 0])
    expect(k).toEqual([0.5, -0.5, -0.5, 0.5])
  })

  it('gives all zeros with certainty for a constant function, either value', () => {
    for (const v of [0, 1]) {
      const p = probabilities(constantTable(3, v))
      expect(p[0]).toBeCloseTo(1, 12)
    }
    expect(finalAmplitudes(constantTable(3, 1))[0]).toBeCloseTo(-1, 12) // a global sign only
  })

  it('never gives all zeros for a balanced function', () => {
    const rng = mulberry32(2)
    for (let t = 0; t < 20; t++) {
      const p = probabilities(randomBalanced(3, rng))
      expect(p[0]).toBeCloseTo(0, 12)
      expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    }
  })

  it('reads out s for f(x) = s·x', () => {
    const p = probabilities(linearTable(4, 0b1011))
    expect(p[0b1011]).toBeCloseTo(1, 12)
  })

  it('gives a partial all-zeros chance when the promise is broken', () => {
    // f = AND on 2 bits: ones = 1 of 4, a(0) = (3 − 1)/4 = 0.5.
    expect(probabilities([0, 0, 0, 1])[0]).toBeCloseTo(0.25, 12)
  })

  it('samples every shot', () => {
    const counts = sampleCounts(probabilities(randomBalanced(2, mulberry32(3))), 500, mulberry32(4))
    expect(counts.reduce((a, b) => a + b, 0)).toBe(500)
    expect(counts[0]).toBe(0)
  })

  it('always hands out a promised oracle', () => {
    const rng = mulberry32(5)
    for (let t = 0; t < 60; t++) {
      expect(classify(mysteryOracle(3, rng))).not.toBe('neither')
    }
  })
})

describe('the classical side', () => {
  it('asks 2^(n−1) + 1 inputs before it can call a function constant', () => {
    expect(classicalPlan('dj', 3).length).toBe(5)
    expect(classicalQueriesToDecide(constantTable(3, 0), 3)).toBe(5)
    expect(classicalVerdict('dj', constantTable(3, 1), 3, 5)).toMatchObject({ done: true, answer: 'constant' })
    expect(classicalVerdict('dj', constantTable(3, 1), 3, 4).done).toBe(false)
  })

  it('stops at the first differing answer', () => {
    expect(classicalQueriesToDecide(presets(3)[3].table, 3)).toBe(2) // parity: f(1) ≠ f(0)
    expect(classicalQueriesToDecide(presets(3)[2].table, 3)).toBe(5) // first bit: 0 for x < 4
  })

  it('reads one bit of s per query for Bernstein–Vazirani', () => {
    const table = linearTable(4, 0b1011)
    expect(classicalPlan('bv', 4)).toEqual([1, 2, 4, 8])
    expect(classicalVerdict('bv', table, 4, 4)).toMatchObject({ done: true, answer: '1011' })
    expect(classicalVerdict('bv', table, 4, 3).done).toBe(false)
  })

  it('bounds the error of guessing constant after k agreeing random queries', () => {
    expect(randomGuessError(3, 1)).toBe(1)
    expect(randomGuessError(3, 2)).toBeCloseTo(2 * (4 / 8) * (3 / 7), 12)
    expect(randomGuessError(4, 3)).toBeCloseTo(2 * (8 / 16) * (7 / 15) * (6 / 14), 12)
    expect(randomGuessError(3, 5)).toBe(0)
  })
})
