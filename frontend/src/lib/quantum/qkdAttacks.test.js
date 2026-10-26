import { describe, it, expect } from 'vitest'
import {
  xorBits, bitsOf, stringOf, readsBit, siftedMean, siftedSpread, interceptTree, interceptError,
  interceptGuess, undetected, bitsToCatch, axisAttack, BREIDBART, optimalGuess, eveInformation,
  bobInformation, INFO_CROSSING, ABORT_QBER, secretFraction, predictedQber, maxHiddenFraction,
  binaryEntropy,
} from './qkdAttacks.js'

describe('one-time pad', () => {
  it('encrypts and decrypts with the same key, and a reused key leaks m1 ⊕ m2', () => {
    const m = bitsOf('1011')
    const k = bitsOf('0110')
    const c = xorBits(m, k)
    expect(stringOf(c)).toBe('1101')
    expect(stringOf(xorBits(c, k))).toBe('1011')
    const m2 = bitsOf('0011')
    expect(stringOf(xorBits(c, xorBits(m2, k)))).toBe(stringOf(xorBits(m, m2)))
    expect(stringOf(xorBits(m, m2))).toBe('1000')
  })
})

describe('the four states', () => {
  it('same basis reads the bit for sure, the other basis is a fair coin', () => {
    for (const b of ['Z', 'X']) {
      expect(readsBit(0, b, b)).toBeCloseTo(1, 12)
      expect(readsBit(1, b, b)).toBeCloseTo(1, 12)
    }
    expect(readsBit(0, 'Z', 'X')).toBeCloseTo(0.5, 12)
    expect(readsBit(1, 'X', 'Z')).toBeCloseTo(0.5, 12)
  })
})

describe('sifting', () => {
  it('keeps n/2 with spread √n/2', () => {
    expect(siftedMean(1000)).toBe(500)
    expect(siftedSpread(1000)).toBeCloseTo(15.81, 2)
    expect(siftedSpread(400)).toBe(10)
  })
})

describe('intercept and resend', () => {
  it('the tree sums to 1 and its wrong leaf is f/4', () => {
    for (const f of [0, 0.3, 1]) {
      expect(interceptTree(f).reduce((s, l) => s + l.p, 0)).toBeCloseTo(1, 12)
      expect(interceptError(f)).toBeCloseTo(f / 4, 12)
    }
    expect(interceptError(1)).toBe(0.25)
    expect(interceptError(0.5)).toBe(0.125)
    expect(interceptGuess(1)).toBe(0.75)
  })
})

describe('the sample check', () => {
  it('pins (3/4)^k and the bits needed', () => {
    expect(undetected(1, 10)).toBeCloseTo(0.0563, 4)
    expect(undetected(1, 20)).toBeCloseTo(0.00317, 5)
    expect(undetected(1, 72)).toBeCloseTo(1.01e-9, 11)
    expect(bitsToCatch(1, 1e-9)).toBe(73)
    expect(bitsToCatch(0.5, 1e-9)).toBe(156)
    expect(bitsToCatch(0, 1e-9)).toBe(Infinity)
  })
})

describe('Eve on an axis', () => {
  it('every axis in the x-z plane leaves 25%, and the intermediate axis guesses best', () => {
    for (const t of [0, 0.2, Math.PI / 8, Math.PI / 4, 1.3, Math.PI / 2]) {
      expect(axisAttack(t).error).toBeCloseTo(0.25, 12)
    }
    expect(axisAttack(0).guess).toBeCloseTo(0.75, 12)
    expect(BREIDBART.guess).toBeCloseTo(Math.cos(Math.PI / 8) ** 2, 12)
    expect(BREIDBART.guess).toBeCloseTo(0.854, 3)
    expect(axisAttack(Math.PI / 8).guess).toBeCloseTo(0.827, 3)
  })
})

describe('the optimal individual attack', () => {
  it('has the right endpoints and sits above both simple attacks', () => {
    expect(optimalGuess(0)).toBe(0.5)
    expect(optimalGuess(0.5)).toBe(1)
    expect(optimalGuess(0.25)).toBeCloseTo(0.933, 3)
    expect(optimalGuess(0.1)).toBeCloseTo(0.8, 12)
    expect(optimalGuess(0.25)).toBeGreaterThan(BREIDBART.guess)
  })

  it("Eve's information equals Bob's at (1 − 1/√2)/2, where P_guess = cos²(π/8)", () => {
    expect(INFO_CROSSING).toBeCloseTo((1 - Math.SQRT1_2) / 2, 9)
    expect(INFO_CROSSING).toBeCloseTo(0.146, 3)
    expect(optimalGuess(INFO_CROSSING)).toBeCloseTo(Math.cos(Math.PI / 8) ** 2, 9)
    expect(eveInformation(INFO_CROSSING)).toBeCloseTo(bobInformation(INFO_CROSSING), 9)
    // Intercept and resend: equal information at 25%.
    expect(1 - binaryEntropy(0.75)).toBeCloseTo(bobInformation(0.25), 12)
    expect(bobInformation(0.25)).toBeCloseTo(0.189, 3)
  })
})

describe('noise and the threshold', () => {
  it('pins 11.0%, the secret fractions and the largest hidden attack', () => {
    expect(ABORT_QBER).toBeCloseTo(0.110, 3)
    expect(secretFraction(0.02)).toBeCloseTo(0.717, 3)
    expect(secretFraction(0.05)).toBeCloseTo(0.427, 3)
    expect(secretFraction(0.25)).toBe(0)
    expect(predictedQber(0.2, 0.05)).toBeCloseTo(0.095, 12)
    expect(secretFraction(0.095)).toBeCloseTo(0.094, 3)
    expect(maxHiddenFraction(0)).toBeCloseTo(0.440, 3)
    expect(maxHiddenFraction(0.02)).toBeCloseTo(0.375, 3)
    expect(maxHiddenFraction(0.05)).toBeCloseTo(0.267, 3)
    expect(maxHiddenFraction(0.12)).toBeNull()
  })
})
