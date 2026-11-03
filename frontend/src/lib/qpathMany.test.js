import { describe, expect, it } from 'vitest'
import {
  applyGateM,
  applyGateN,
  arrowOf,
  basisN,
  bestRounds,
  cnotN,
  diffusion,
  groverChance,
  majorityVote,
  measureAllN,
  measureOneN,
  patternsN,
  probOfN,
  probsByPattern,
  probsN,
  productN,
  runProgramN,
  sameStateN,
  sampleN,
  signFlip,
  uniformN,
  zerosN,
} from './qpathMany'
import { PATTERNS, ZERO_ZERO, applyOn, cnot, product } from './qpathTwoQubits'

const seq = (values) => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('Q-Path many-qubit maths', () => {
  it('orders patterns first qubit first and agrees with the two-qubit module on every gate', () => {
    expect(patternsN(2)).toEqual(PATTERNS)
    expect(patternsN(3)).toEqual(['000', '001', '010', '011', '100', '101', '110', '111'])
    expect(zerosN(2)).toEqual(ZERO_ZERO)
    for (const gate of [{ kind: 'X' }, { kind: 'Z' }, { kind: 'H' }, { kind: 'RY', theta: 35 }]) {
      for (const [a, b] of [[20, -60], [0, 45], [80, 10]]) {
        const s = product(a, b)
        expect(sameStateN(applyGateN(s, { ...gate, on: 0 }), applyOn(s, 0, gate))).toBe(true)
        expect(sameStateN(applyGateN(s, { ...gate, on: 1 }), applyOn(s, 1, gate))).toBe(true)
        expect(sameStateN(cnotN(s, 0, 1), cnot(s, 0))).toBe(true)
        expect(sameStateN(cnotN(s, 1, 0), cnot(s, 1))).toBe(true)
      }
    }
    expect(sameStateN(productN([20, -60]), product(20, -60))).toBe(true)
  })

  it('makes CNOT the controlled flip on three qubits, on any pair', () => {
    expect(cnotN(basisN(3, '100'), 0, 2)).toEqual(basisN(3, '101'))
    expect(cnotN(basisN(3, '101'), 0, 2)).toEqual(basisN(3, '100'))
    expect(cnotN(basisN(3, '010'), 1, 0)).toEqual(basisN(3, '110'))
    expect(cnotN(basisN(3, '001'), 0, 1)).toEqual(basisN(3, '001'))
    const ghz = runProgramN(zerosN(3), [{ kind: 'H', on: 0 }, { kind: 'CNOT', control: 0, target: 1 }, { kind: 'CNOT', control: 1, target: 2 }]).at(-1)
    expect(probsByPattern(ghz)['000']).toBeCloseTo(0.5)
    expect(probsByPattern(ghz)['111']).toBeCloseTo(0.5)
    expect(applyGateM(basisN(2, '10'), { kind: 'CNOT', control: 0 })).toEqual(basisN(2, '11'))
  })

  it('spreads every pattern evenly with H on each qubit', () => {
    let s = zerosN(3)
    for (let q = 0; q < 3; q++) s = applyGateN(s, { kind: 'H', on: q })
    expect(sameStateN(s, uniformN(3))).toBe(true)
    expect(probsN(s).every((p) => Math.abs(p - 0.125) < 1e-9)).toBe(true)
    expect(probOfN(s, 1, 1)).toBeCloseTo(0.5)
  })

  it('runs Grover on three qubits to the numbers the chapter prints', () => {
    expect(groverChance(3, '101', 1)).toBeCloseTo(0.7813, 3)
    expect(groverChance(3, '101', 2)).toBeCloseTo(0.9453, 3)
    expect(groverChance(3, '101', 3)).toBeCloseTo(0.3301, 3)
    expect(bestRounds(3)).toBe(2)
    expect(bestRounds(20)).toBe(804)
    // A sign flip moves no chance, and the diffusion of the even spread is the even spread.
    const flipped = signFlip(uniformN(3), ['101'])
    expect(probsN(flipped)).toEqual(probsN(uniformN(3)))
    expect(flipped[5]).toBeLessThan(0)
    expect(sameStateN(diffusion(uniformN(3)), uniformN(3))).toBe(true)
  })

  it('answers Deutsch-Jozsa in one run on one and two inputs', () => {
    const run = (n, ones) => {
      let s = zerosN(n)
      for (let q = 0; q < n; q++) s = applyGateN(s, { kind: 'H', on: q })
      s = signFlip(s, ones)
      for (let q = 0; q < n; q++) s = applyGateN(s, { kind: 'H', on: q })
      return probsN(s)[0]
    }
    // Constant rules: all zeros with certainty.
    expect(run(1, [])).toBeCloseTo(1)
    expect(run(1, ['0', '1'])).toBeCloseTo(1)
    expect(run(2, [])).toBeCloseTo(1)
    expect(run(2, ['00', '01', '10', '11'])).toBeCloseTo(1)
    // Balanced rules: never all zeros.
    expect(run(1, ['1'])).toBeCloseTo(0)
    expect(run(1, ['0'])).toBeCloseTo(0)
    for (const ones of [['00', '01'], ['00', '10'], ['00', '11'], ['01', '10'], ['01', '11'], ['10', '11']]) expect(run(2, ones)).toBeCloseTo(0)
  })

  it('measures with the chances and collapses what it read', () => {
    const s = uniformN(3)
    expect(measureAllN(s, () => 0.7)).toMatchObject({ index: 5, pattern: '101' })
    const one = measureOneN(productN([45, 0, 90]), 0, () => 0.9)
    expect(one.outcome).toBe(1)
    expect(arrowOf(one.after, 0)).toBe(90)
    expect(arrowOf(one.after, 1)).toBe(0)
    expect(arrowOf(one.after, 2)).toBe(90)
    const counts = sampleN(basisN(2, '10'), 5)
    expect(counts).toEqual({ '00': 0, '01': 0, '10': 5, '11': 0 })
    const spread = sampleN(uniformN(2), 8, seq([0.1, 0.3, 0.6, 0.9]))
    expect(Object.values(spread).reduce((a, b) => a + b, 0)).toBe(8)
  })

  it('reads an arrow off a product and refuses one off an entangled pair', () => {
    expect(arrowOf(productN([30, -20]), 0)).toBeCloseTo(30)
    expect(arrowOf(productN([30, -20]), 1)).toBeCloseTo(-20)
    const bell = runProgramN(zerosN(2), [{ kind: 'H', on: 0 }, { kind: 'CNOT', control: 0, target: 1 }]).at(-1)
    expect(arrowOf(bell, 0)).toBeNull()
    expect(majorityVote([1, 0, 1])).toBe(1)
    expect(majorityVote([0, 0, 1])).toBe(0)
  })
})
