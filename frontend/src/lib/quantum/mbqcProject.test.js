// The numbers the cluster-state-mbqc brief and its validators quote, pinned
// against the numpy reference solutions of the code track.
import { describe, expect, it } from 'vitest'
import {
  clusterAmplitudes, negativeCount, stabilizerExpectations, teleport, wireFidelity, allPatterns,
  patternSummary, runWire, wireFrame, flipBit, runPair, pairCorrection, purityA, resources, bloch,
  DEFAULT_ANGLES, INPUT_PSI, linearCluster, expectation, fidelity, bondProbability, percolate,
  spanningFraction, seededRng,
} from './mbqcProject.js'
import * as lesson from './mbqc.js'

const bitsOf = (s) => s.split('').map(Number)

describe('linear cluster state (code steps 1 and 2)', () => {
  it('has amplitudes ±1/(2√2) with minus signs on 011 and 110 for n = 3', () => {
    const rows = clusterAmplitudes(3)
    for (const r of rows) expect(Math.abs(r.amp)).toBeCloseTo(0.3536, 4)
    expect(rows.filter((r) => r.amp < 0).map((r) => r.bits)).toEqual(['011', '110'])
    expect([3, 4, 5].map(negativeCount)).toEqual([2, 6, 12])
  })

  it('is stabilised by every K_a, and single Paulis average to zero', () => {
    for (const k of stabilizerExpectations(5)) expect(k).toBeCloseTo(1, 10)
    const s = linearCluster(5)
    expect(expectation(s, { 2: 'X' })).toBeCloseTo(0, 10)
    expect(expectation(s, { 2: 'Z' })).toBeCloseTo(0, 10)
  })
})

describe('one-bit teleportation (code step 3)', () => {
  it('leaves X^m H Rz(θ)|ψ⟩ with probability 1/2 for either outcome', () => {
    for (const m of [0, 1]) {
      const t = teleport(0.7, m)
      expect(t.p).toBeCloseTo(0.5, 10)
      expect(t.fidelity).toBeCloseTo(1, 10)
      expect(t.fidelityWrongSign).toBeCloseTo(0.7864, 4)
    }
  })
})

describe('the five-qubit wire (code steps 4 and 5)', () => {
  it('without adaptation is right only when m0 = m1 = m2 = 0', () => {
    expect(wireFidelity(bitsOf('0000'), false)).toBeCloseTo(1, 10)
    expect(wireFidelity(bitsOf('0001'), false)).toBeCloseTo(1, 10)
    expect(wireFidelity(bitsOf('0100'), false)).toBeCloseTo(0.8381, 4)
    expect(wireFidelity(bitsOf('0110'), false)).toBeCloseTo(0.1547, 4)
    expect(wireFidelity(bitsOf('1011'), false)).toBeCloseTo(0.7446, 4)
    expect(wireFidelity(bitsOf('1111'), false)).toBeCloseTo(0.6806, 4)
    expect(wireFidelity(bitsOf('0010'), false)).toBeCloseTo(0.4954, 4)
    const s = patternSummary(false)
    expect(s.min).toBeCloseTo(0.1547, 4)
    expect(s.mean).toBeCloseTo(0.6458, 4)
    expect(s.right).toBe(2)
  })

  it('with adaptation is exact for all 16 patterns, each of probability 1/16', () => {
    const rows = allPatterns(true)
    expect(rows).toHaveLength(16)
    for (const r of rows) {
      expect(r.fidelity).toBeCloseTo(1, 10)
      expect(r.prob).toBeCloseTo(0.0625, 10)
    }
    expect(patternSummary(true).min).toBeCloseTo(1, 10)
    // Pattern 0110 flips β (m1 = 1) and γ (m0 ⊕ m2 = 1), leaves α.
    expect(rows[6].used).toEqual([0, 0.6, -1.1, 0.8])
  })

  it('tracks the frame: x = m1 ⊕ m3, z = m0 ⊕ m2, and flips on the X part', () => {
    expect(wireFrame([1, 0, 1, 1])).toEqual({ x: 1, z: 0 })
    expect(wireFrame([1, 1, 0, 0])).toEqual({ x: 1, z: 1 })
    for (let b = 0; b < 16; b++) {
      const ms = [(b >> 3) & 1, (b >> 2) & 1, (b >> 1) & 1, b & 1]
      for (let k = 1; k < 4; k++) expect(flipBit(k, ms)).toBe(wireFrame(ms.slice(0, k)).x)
    }
  })

  it('reports the next angle and a probability of 1/2 for a partial run', () => {
    const r = runWire({ outcomes: [1] })
    expect(r.nextAngle).toBeCloseTo(-DEFAULT_ANGLES.alpha, 12)
    expect(r.nextP0).toBeCloseTo(0.5, 10)
    expect(runWire({ outcomes: [1], adapt: false }).nextAngle).toBeCloseTo(DEFAULT_ANGLES.alpha, 12)
  })

  it('gives a target Bloch vector of unit length', () => {
    const r = runWire({ outcomes: [0, 0, 0, 0] })
    const v = bloch(r.target)
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(1, 10)
    const v0 = bloch(INPUT_PSI)
    expect(v0.z).toBeCloseTo(Math.cos(0.8), 10)
  })
})

describe('two wires and a rung (code step 6)', () => {
  it('matches H⊗H, CZ, H⊗H for all 16 patterns after the byproducts', () => {
    for (let b = 0; b < 16; b++) {
      const o = [(b >> 3) & 1, (b >> 2) & 1, (b >> 1) & 1, b & 1]
      expect(runPair({ outcomes: o }).fidelity).toBeCloseTo(1, 10)
    }
    expect(pairCorrection(1, 0, 1, 0)).toEqual({ xa: 1, za: 1, xb: 1, zb: 0 })
    expect(pairCorrection(0, 1, 0, 0)).toEqual({ xa: 1, za: 0, xb: 0, zb: 1 })
  })

  it('entangles the outputs, which a pattern without the rung cannot', () => {
    const r = runPair({ outcomes: [0, 0, 0, 0] })
    expect(purityA(r.target)).toBeCloseTo(0.8545, 4)
    expect(runPair({ outcomes: [0, 0, 0, 0], rung: false }).fidelity).toBeCloseTo(0.8912, 4)
  })
})

describe('the lesson and the project share one angle convention', () => {
  it('gives the same one-bit teleport output as mbqc.js for both outcomes and both signs', () => {
    for (const theta of [0.7, -1.3]) {
      for (const m of [0, 1]) {
        const mine = teleport(theta, m).output
        const theirs = lesson.oneBit(INPUT_PSI, theta, m).out
        expect(fidelity(mine, theirs)).toBeCloseTo(1, 10)
        expect(lesson.oneBit(INPUT_PSI, theta, m).prob).toBeCloseTo(0.5, 10)
      }
    }
  })

  it('agrees with the lesson wire on every outcome pattern, adapted or not', () => {
    const angles = [0, DEFAULT_ANGLES.alpha, DEFAULT_ANGLES.beta, DEFAULT_ANGLES.gamma]
    for (const adapt of [true, false]) {
      for (const row of allPatterns(adapt)) {
        const theirs = lesson.runWire({ input: INPUT_PSI, angles, pick: row.outcomes, adapt })
        expect(row.fidelity).toBeCloseTo(theirs.fidelity, 10)
      }
    }
  })
})

describe('loss and percolation (code step 7)', () => {
  it('multiplies fusion success by the survival of both photons', () => {
    expect(bondProbability(0.5, 1)).toBe(0.5)
    expect(bondProbability(0.5, 0.95)).toBeCloseTo(0.45125, 12)
    expect(bondProbability(0.75, 0.95)).toBeCloseTo(0.676875, 12)
    expect(bondProbability(0.75, 0.8)).toBeCloseTo(0.48, 12)
  })

  it('spans at p = 1, never at p = 0, and finds the spanning cluster', () => {
    const rng = seededRng(3)
    const full = percolate(6, 1, rng)
    expect(full.spans).toBe(true)
    expect(full.bonds).toHaveLength(2 * 6 * 5)
    expect(full.spanning.size).toBe(36)
    const none = percolate(6, 0, rng)
    expect(none.spans).toBe(false)
    expect(none.bonds).toHaveLength(0)
    expect(none.spanning.size).toBe(0)
  })

  it('sharpens around the square-lattice threshold 1/2 as the grid grows', () => {
    // 400 trials: one standard error is at most 0.025.
    const f = (L, p) => spanningFraction(L, p, 400, 11)
    expect(f(32, 0.4)).toBeLessThan(0.1)
    expect(f(32, 0.6)).toBeGreaterThan(0.9)
    expect(f(8, 0.4)).toBeGreaterThan(f(32, 0.4))
    expect(f(32, 0.6)).toBeGreaterThan(f(8, 0.6))
    const half = f(32, 0.5)
    expect(half).toBeGreaterThan(0.35)
    expect(half).toBeLessThan(0.65)
  })
})

describe('resources (code step 7)', () => {
  it('counts qubits, bonds and rungs for a brick layout', () => {
    expect(resources(1, 1)).toEqual({ qubits: 7, bonds: 6, rungs: 0 })
    expect(resources(2, 1)).toEqual({ qubits: 14, bonds: 13, rungs: 1 })
    expect(resources(2, 5)).toEqual({ qubits: 62, bonds: 63, rungs: 3 })
    expect(resources(4, 10)).toEqual({ qubits: 244, bonds: 255, rungs: 15 })
    expect(resources(10, 100)).toEqual({ qubits: 6010, bonds: 6450, rungs: 450 })
  })
})
