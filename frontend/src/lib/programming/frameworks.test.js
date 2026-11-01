import { describe, it, expect } from 'vitest'
import {
  bitLabel, flipOrder, indexOf, expZ, dExpZ, parameterShift, finiteDifference,
  descend, depolarisedZ, BELL_PROBS, zzOf, round,
} from './frameworks.js'

describe('bit order', () => {
  it('writes q0 first in Cirq and last in Qiskit', () => {
    expect(bitLabel([1, 0], 'cirq')).toBe('10')
    expect(bitLabel([1, 0], 'qiskit')).toBe('01')
    expect(bitLabel([1, 0, 0], 'cirq')).toBe('100')
    expect(bitLabel([1, 0, 0], 'qiskit')).toBe('001')
    expect(bitLabel([1, 1, 0], 'pennylane')).toBe('110')
  })

  it('converts between the two by reversing, and the index changes with it', () => {
    expect(flipOrder('001')).toBe('100')
    expect(flipOrder(flipOrder('0110'))).toBe('0110')
    expect(indexOf('10')).toBe(2)
    expect(indexOf('01')).toBe(1)
  })
})

describe('the parameter-shift rule', () => {
  it('is exact for RX at every angle, unlike a finite difference', () => {
    for (let t = -3; t <= 3; t += 0.25) {
      expect(parameterShift(expZ, t)).toBeCloseTo(dExpZ(t), 12)
    }
    expect(Math.abs(finiteDifference(expZ, 0.8) - dExpZ(0.8))).toBeGreaterThan(1e-9)
    expect(Math.abs(finiteDifference(expZ, 0.8) - dExpZ(0.8))).toBeLessThan(1e-6)
  })

  it('gives the numbers the gradient listing prints at θ = 0.8', () => {
    expect(round(expZ(0.8))).toBe(0.6967)
    expect(round(dExpZ(0.8))).toBe(-0.7174)
    expect(round(parameterShift(expZ, 0.8))).toBe(-0.7174)
    expect(round(expZ(0.8 + Math.PI / 2))).toBe(-0.7174)
    expect(round(expZ(0.8 - Math.PI / 2))).toBe(0.7174)
  })
})

describe('gradient descent on cos θ', () => {
  it('matches what GradientDescentOptimizer(0.5) printed from θ = 0.5', () => {
    const t = descend({ theta0: 0.5, eta: 0.5, steps: 10 })
    expect([1, 2, 5, 10].map((k) => round(t[k].theta))).toEqual([0.7397, 1.0768, 2.4674, 3.1183])
    expect([1, 2, 5, 10].map((k) => round(t[k].cost))).toEqual([0.7387, 0.4742, -0.7812, -0.9997])
  })

  it('stalls at θ = 0, where the gradient is zero, and overshoots with a large step', () => {
    expect(descend({ theta0: 0, eta: 0.5, steps: 5 })[5].theta).toBe(0)
    const big = descend({ theta0: 0.5, eta: 3, steps: 3 })
    expect(big[1].theta).toBeLessThan(Math.PI)
    expect(big[2].theta).toBeGreaterThan(Math.PI)
  })
})

describe('noise and the Bell pair', () => {
  it('depolarising at p = 0.1 leaves ⟨Z⟩ = 0.8667, and p = 0.75 leaves 0', () => {
    expect(round(depolarisedZ(0.1))).toBe(0.8667)
    expect(depolarisedZ(0.75)).toBeCloseTo(0, 12)
  })

  it('the Bell pair has ⟨ZZ⟩ = 1', () => {
    expect(zzOf(BELL_PROBS)).toBe(1)
    expect(zzOf([0.25, 0.25, 0.25, 0.25])).toBe(0)
  })
})
