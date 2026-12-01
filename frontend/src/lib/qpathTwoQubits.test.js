import { describe, expect, it } from 'vitest'
import {
  BELL,
  PATTERNS,
  ZERO_ZERO,
  applyGate2,
  applyOn,
  cnot,
  factor,
  isProduct,
  measureAll,
  measureOne,
  probOf,
  probs,
  product,
  runProgram2,
  sameState,
  sampleAll,
} from './qpathTwoQubits'
import { amplitudes, applyGate } from './qpathQubit'

const H0 = { kind: 'H', on: 0 }
const H1 = { kind: 'H', on: 1 }
const X0 = { kind: 'X', on: 0 }
const X1 = { kind: 'X', on: 1 }
const CNOT = { kind: 'CNOT' }

describe('Q-Path two-qubit maths', () => {
  it('reads patterns first qubit then second, and a product is the four products', () => {
    expect(PATTERNS).toEqual(['00', '01', '10', '11'])
    expect(product(0, 0)).toEqual([1, 0, 0, 0])
    expect(product(90, 0).map(Math.round)).toEqual([0, 0, 1, 0]) // first qubit 1, second 0: pattern 10
    const p = probs(product(45, 0))
    expect(p[0]).toBeCloseTo(0.5) // chapter 4 step 3
    expect(p[2]).toBeCloseTo(0.5)
    expect(p[1] + p[3]).toBeCloseTo(0)
    expect(probs(product(45, 45)).every((x) => Math.abs(x - 0.25) < 1e-9)).toBe(true) // step 4
  })

  it('agrees with the one-qubit gates on each qubit separately', () => {
    for (const gate of [{ kind: 'X' }, { kind: 'Z' }, { kind: 'H' }, { kind: 'RY', theta: 35 }]) {
      for (const [phi1, phi2] of [[20, -60], [0, 45], [80, 10]]) {
        const s = product(phi1, phi2)
        expect(sameState(applyOn(s, 0, gate), product(applyGate(phi1, gate), phi2))).toBe(true)
        expect(sameState(applyOn(s, 1, gate), product(phi1, applyGate(phi2, gate)))).toBe(true)
      }
    }
    const { a, b } = amplitudes(30)
    expect(applyOn(ZERO_ZERO, 1, { kind: 'RY', theta: 30 })).toEqual([a, b, 0, 0])
  })

  it('makes CNOT the controlled flip on every pattern', () => {
    const basis = (i) => PATTERNS.map((_, j) => (i === j ? 1 : 0))
    expect(cnot(basis(0))).toEqual(basis(0))
    expect(cnot(basis(1))).toEqual(basis(1))
    expect(cnot(basis(2))).toEqual(basis(3))
    expect(cnot(basis(3))).toEqual(basis(2))
    expect(cnot(basis(1), 1)).toEqual(basis(3)) // control the second qubit instead
    expect(runProgram2(ZERO_ZERO, [X1, CNOT]).at(-1)).toEqual(basis(1))
  })

  it('builds the Bell state from H and CNOT, and it is not a product', () => {
    expect(BELL[0]).toBeCloseTo(Math.SQRT1_2)
    expect(BELL[3]).toBeCloseTo(Math.SQRT1_2)
    expect(BELL[1]).toBeCloseTo(0)
    expect(BELL[2]).toBeCloseTo(0)
    expect(isProduct(BELL)).toBe(false)
    expect(factor(BELL)).toBeNull()
    for (const [phi1, phi2] of [[20, -60], [0, 45], [80, 10], [45, 45]]) {
      const s = product(phi1, phi2)
      expect(isProduct(s)).toBe(true)
      const [f1, f2] = factor(s)
      expect(sameState(product(f1, f2), s)).toBe(true)
    }
    // The twins: a product with 00 and 11 both possible must give 01 a chance.
    const p = probs(product(45, 45))
    expect(p[1]).toBeGreaterThan(0)
  })

  it('keeps the Bell state when H is applied to both qubits (chapter 5, agreeing a second way)', () => {
    expect(sameState(runProgram2(BELL, [H0, H1]).at(-1), BELL)).toBe(true)
    expect(sameState(runProgram2(BELL, [X1]).at(-1), [0, Math.SQRT1_2, Math.SQRT1_2, 0])).toBe(true) // always disagree
    expect(sameState(runProgram2(ZERO_ZERO, [H0, CNOT]).at(-1), BELL)).toBe(true)
    expect(sameState(runProgram2(ZERO_ZERO, [X0, H0, CNOT]).at(-1), [Math.SQRT1_2, 0, 0, -Math.SQRT1_2])).toBe(true)
  })

  it('measures all and measures one, collapsing what it saw', () => {
    expect(measureAll(BELL, () => 0.2)).toEqual({ index: 0, pattern: '00', after: [1, 0, 0, 0] })
    expect(measureAll(BELL, () => 0.7)).toEqual({ index: 3, pattern: '11', after: [0, 0, 0, 1] })
    expect(measureAll(ZERO_ZERO, () => 0.999).pattern).toBe('00')
    const one = measureOne(BELL, 0, () => 0.9)
    expect(one.outcome).toBe(1)
    expect(one.after.map((x) => Math.round(x))).toEqual([0, 0, 0, 1]) // the second is now 1 as well
    expect(probOf(one.after, 1, 1)).toBeCloseTo(1)
    const first = measureOne(product(45, 45), 0, () => 0.1)
    expect(first.outcome).toBe(0)
    expect(sameState(first.after, product(0, 45))).toBe(true) // the other arrow is untouched
    expect(probOf(BELL, 0, 0)).toBeCloseTo(0.5)
    expect(probOf(BELL, 1, 1)).toBeCloseTo(0.5)
  })

  it('counts every shot and never sees 01 or 10 from the Bell state', () => {
    const counts = sampleAll(BELL, 200)
    expect(counts['00'] + counts['11']).toBe(200)
    expect(counts['01'] + counts['10']).toBe(0)
    expect(() => applyGate2(ZERO_ZERO, { kind: 'Y', on: 0 })).toThrow()
  })
})
