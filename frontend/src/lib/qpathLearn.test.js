// The numbers of the Q-Path machine-learning track, pinned.

import { describe, it, expect } from 'vitest'
import {
  BEST_THETA,
  DATA,
  SCALE,
  VOTE_TRAIN,
  descentPath,
  descentStep,
  encode,
  encode3,
  encodeLinked,
  encodeSeparate,
  loss,
  output,
  probZeroAt,
  scaleSeparates,
  similarity1,
  similarity2,
  slope,
  voteScore,
  deepSlope,
  dialWave,
  kernelEstimates,
  kernelPair,
  kernelValues,
  mulberry32,
  race,
  shotGrowth,
  slopeUnderShots,
  typicalSlope,
  waveAt,
} from './qpathLearn'
import { depthOneVariance, haarVariance, normalSignChance, summarise, sampleGradients } from './quantum/plateau'
import { probZero } from './qpathQubit'
import { probs, product } from './qpathTwoQubits'

describe('angle encoding', () => {
  it('turns a number into SCALE degrees per unit, folded on to the half circle', () => {
    expect(SCALE).toBe(9)
    expect(encode(5)).toBe(45)
    expect(encode(10)).toBe(90)
    expect(encode(0)).toBe(encode(20)) // 180 degrees is the same arrow
    expect(probZeroAt(3, 18)).toBeCloseTo(probZeroAt(7, 18), 12) // 54 and 126 share a shadow
  })

  it('only 8 to 10 degrees per unit separate {1..4} from {6..9}', () => {
    const a = [1, 2, 3, 4]
    const b = [6, 7, 8, 9]
    for (let s = 1; s <= 20; s++) expect(scaleSeparates(s, a, b)).toBe(s >= 8 && s <= 10)
  })

  it('separate encoding is a product; linked is not; three features are eight bars', () => {
    expect(encodeSeparate(5, 10)).toEqual(product(45, 90))
    const linked = encodeLinked(0, 5)
    expect(probs(linked).reduce((s, p) => s + p, 0)).toBeCloseTo(1, 12)
    expect(linked[0] * linked[3] - linked[1] * linked[2]).toBeCloseTo(0, 12) // still a product here
    const bars = encode3([0, 10, 0])
    expect(bars).toHaveLength(8)
    expect(bars[parseInt('010', 2)]).toBeCloseTo(1, 12)
  })
})

describe('the one-dial model', () => {
  it('outputs the chance of 0 after the turn', () => {
    expect(output(5, 0)).toBeCloseTo(0.5, 12)
    expect(output(5, -45)).toBeCloseTo(1, 12)
    expect(output(6.5, BEST_THETA)).toBeCloseTo(0.6545, 3)
    expect(output(5, -23)).toBeGreaterThanOrEqual(0.85)
    expect(output(5, -22)).toBeLessThan(0.85)
  })

  it('pins the loss at four dials, with −22.5 the minimum', () => {
    expect(DATA.map((p) => p.x)).toEqual([5, 6, 7, 8, 9, 10])
    expect(Math.abs(loss(DATA, 0) - 0.22)).toBeLessThan(0.003)
    expect(Math.abs(loss(DATA, -22.5) - 0.0913)).toBeLessThan(0.002)
    expect(Math.abs(loss(DATA, -15) - 0.107)).toBeLessThan(0.002)
    expect(Math.abs(loss(DATA, 30) - 0.487)).toBeLessThan(0.002)
    for (let t = -90; t <= 90; t += 1) expect(loss(DATA, t)).toBeGreaterThanOrEqual(loss(DATA, BEST_THETA) - 1e-9)
  })

  it('pins the slope and the descent', () => {
    expect(Math.abs(slope(DATA, 10) - 0.0103)).toBeLessThan(0.001)
    expect(slope(DATA, BEST_THETA)).toBeCloseTo(0, 6)
    expect(descentStep(DATA, 10)).toBeCloseTo(10 - 1000 * slope(DATA, 10), 9)
    const run = descentPath(DATA, 30, 1000, 15)
    expect(Math.abs(run[15] - BEST_THETA)).toBeLessThan(3)
    const fast = descentPath(DATA, 30, 4000, 10)
    for (let i = 1; i <= 10; i++) expect(Math.abs(fast[i] - BEST_THETA)).toBeGreaterThan(3)
  })
})

describe('similarity', () => {
  it('one qubit: cos squared of the angle between the arrows', () => {
    expect(similarity1(20, 65)).toBeCloseTo(0.5, 12)
    expect(similarity1(30, 60)).toBeCloseTo(0.75, 12)
    expect(similarity1(40, 40)).toBeCloseTo(1, 12)
    expect(similarity1(encode(3), encode(3))).toBeCloseTo(probZero(0), 12)
  })

  it('two qubits: separate is the product of one-qubit similarities, linked is not', () => {
    expect(similarity2(encodeSeparate(0, 0), encodeSeparate(0, 5))).toBeCloseTo(0.5, 12)
    expect(similarity2(encodeLinked(0, 0), encodeLinked(0, 5))).toBeCloseTo(0, 12)
    expect(similarity2(encodeLinked(0, 0), encodeLinked(5, 0))).toBeCloseTo(0.5, 12)
    for (const [x, y, u, v] of [[0, 0, 2, 7], [3, 4, 5, 6], [1, 9, 8, 2]]) {
      const sep = similarity2(encodeSeparate(x, y), encodeSeparate(u, v))
      expect(sep).toBeCloseTo(similarity1(encode(x), encode(u)) * similarity1(encode(y), encode(v)), 12)
    }
  })

  it('the kernel vote ties at 5 and leans to class A at 4.5', () => {
    expect(VOTE_TRAIN.map((t) => t.x)).toEqual([1, 2, 3, 7, 8, 9])
    expect(voteScore(5)).toBeCloseTo(0, 12)
    expect(voteScore(4.5)).toBeCloseTo(0.367, 3)
    expect(voteScore(2)).toBeGreaterThan(0)
    expect(voteScore(8)).toBeLessThan(0)
  })
})

describe('the flat landscape', () => {
  it('draws a dial wave of height 0.79 on seed 1, through its three runs', () => {
    const w = dialWave(1)
    expect(Math.hypot(w.B, w.C)).toBeCloseTo(0.786, 3)
    expect(waveAt(w, 0)).toBeCloseTo(w.A + w.B, 12)
    expect(waveAt(w, 90)).toBeCloseTo(w.A + w.C, 12)
  })

  it('pins the typical slope at 16 layers to the 2-design value within three standard errors', () => {
    const want = { 2: 0.3, 4: 0.14, 6: 0.07, 8: 0.036 }
    for (const n of [2, 4, 6, 8]) {
      expect(deepSlope(n)).toBeCloseTo(want[n], n === 8 ? 3 : 2)
      const s = summarise(sampleGradients(n, 16, 'random', 200, mulberry32(5)))
      expect(Math.abs(s.global.variance - haarVariance(n))).toBeLessThan(3 * s.global.se + 1e-12)
      const t = typicalSlope(n, 16, 200, mulberry32(5))
      expect(t.global).toBeCloseTo(Math.sqrt(s.global.variance), 12)
    }
    expect(deepSlope(8) / deepSlope(18)).toBeGreaterThan(30)
    expect(deepSlope(8) / deepSlope(18)).toBeLessThan(34)
  })

  it('keeps the local one-layer slope at 0.50 while the global one is 0.023', () => {
    expect(Math.sqrt(depthOneVariance(8).local)).toBeCloseTo(0.5, 12)
    expect(Math.sqrt(depthOneVariance(8).global)).toBeCloseTo(0.023, 3)
    const t = typicalSlope(8, 1, 40, mulberry32(5))
    expect(t.local).toBeGreaterThan(0.35)
    expect(t.global).toBeLessThan(0.05)
  })

  it('reads the right sign about 65% of the time at 8 qubits and 100 shots', () => {
    expect(normalSignChance(deepSlope(8), 100)).toBeCloseTo(0.65, 2)
    const r = slopeUnderShots(8, 100, { rng: mulberry32(2) })
    expect(r.right + r.wrong).toBe(20)
    expect(r.expected).toBeCloseTo(0.65, 2)
  })
})

describe('what is honestly faster', () => {
  it('races the RBF kernel against the quantum kernel on three datasets', () => {
    expect(race('blobs').rbf).toBe(1)
    expect(race('blobs').quantum).toBeLessThan(0.9)
    expect(race('rings').rbf).toBe(1)
    expect(race('rings').quantum).toBeLessThan(1)
    expect(race('adhoc').quantum).toBe(1)
  })

  it('estimates a kernel within 0.1 at 10000 shots', () => {
    const k = kernelPair()
    const rng = mulberry32(4)
    for (const v of kernelEstimates(k, 10000, 12, rng)) expect(Math.abs(v - k)).toBeLessThan(0.1)
  })

  it('concentrates the kernel towards 2^-n as the features grow', () => {
    const means = [2, 3, 4, 5, 6].map((n) => kernelValues(n, 40, mulberry32(3)).mean)
    means.forEach((m, i) => expect(m).toBeGreaterThan(0.7 * 2 ** -(i + 2)))
    for (let i = 1; i < means.length; i++) expect(means[i]).toBeLessThan(means[i - 1])
    expect(shotGrowth(6, 16)).toBe(1048576)
  })
})
