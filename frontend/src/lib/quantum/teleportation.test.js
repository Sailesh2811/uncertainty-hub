import { describe, expect, it } from 'vitest'
import {
  applyCorrection, blochVector, runTeleports, sourceState, teleportBranches,
} from './teleportation.js'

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

// Spread over the sphere, including a state with a real y component.
const STATES = [
  [0, 0], [Math.PI, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2],
  [1.0, 0], [2.1, -0.7], [0.4, 2.9],
]

describe('Bloch coordinates', () => {
  it('matches the hand values for the six axis states', () => {
    const v = (t, p) => blochVector(sourceState(t, p))
    expect(v(0, 0).z).toBeCloseTo(1, 12)
    expect(v(Math.PI, 0).z).toBeCloseTo(-1, 12)
    expect(v(Math.PI / 2, 0).x).toBeCloseTo(1, 12)
    expect(v(Math.PI / 2, Math.PI).x).toBeCloseTo(-1, 12)
    expect(v(Math.PI / 2, Math.PI / 2).y).toBeCloseTo(1, 12)
  })

  it('gives (sin θ cos φ, sin θ sin φ, cos θ) for RY(θ) then RZ(φ)', () => {
    const { x, y, z } = blochVector(sourceState(2.1, -0.7))
    expect(x).toBeCloseTo(Math.sin(2.1) * Math.cos(-0.7), 12)
    expect(y).toBeCloseTo(Math.sin(2.1) * Math.sin(-0.7), 12)
    expect(z).toBeCloseTo(Math.cos(2.1), 12)
  })
})

describe('teleportation branches', () => {
  it('has four outcomes of probability 1/4 each, for every state', () => {
    for (const [t, p] of STATES) {
      const probs = teleportBranches(t, p).map(b => b.prob)
      probs.forEach(pr => expect(pr).toBeCloseTo(0.25, 12))
    }
  })

  it('gives Bob the exact state after the corrections, on all four outcomes', () => {
    for (const [t, p] of STATES) {
      for (const b of teleportBranches(t, p)) expect(b.fidelity).toBeCloseTo(1, 12)
    }
  })

  it('leaves Bob with X^m1 Z^m0 |ψ⟩ before the correction', () => {
    // θ = 1.0, φ = 0: |ψ⟩ = cos 0.5 |0⟩ + sin 0.5 |1⟩.
    const [c, s] = [Math.cos(0.5), Math.sin(0.5)]
    const raw = Object.fromEntries(teleportBranches(1.0, 0).map(b => [b.key, b.raw.map(a => a.re)]))
    expect(raw['00'][0]).toBeCloseTo(c, 12); expect(raw['00'][1]).toBeCloseTo(s, 12)
    expect(raw['10'][0]).toBeCloseTo(c, 12); expect(raw['10'][1]).toBeCloseTo(-s, 12)
    expect(raw['01'][0]).toBeCloseTo(s, 12); expect(raw['01'][1]).toBeCloseTo(c, 12)
    expect(raw['11'][0]).toBeCloseTo(-s, 12); expect(raw['11'][1]).toBeCloseTo(c, 12)
  })

  it('fails exactly where a switched-off correction was needed', () => {
    // Without Z, fidelity on m0 = 1 is |⟨ψ|Z|ψ⟩|² = cos²θ.
    const noZ = Object.fromEntries(teleportBranches(1.0, 0, { z: false }).map(b => [b.key, b.fidelity]))
    expect(noZ['00']).toBeCloseTo(1, 12)
    expect(noZ['01']).toBeCloseTo(1, 12)
    expect(noZ['10']).toBeCloseTo(Math.cos(1.0) ** 2, 12)
    // Without X, fidelity on m1 = 1 is |⟨ψ|X|ψ⟩|² = x² = sin²θ for φ = 0.
    const noX = Object.fromEntries(teleportBranches(1.0, 0, { x: false }).map(b => [b.key, b.fidelity]))
    expect(noX['00']).toBeCloseTo(1, 12)
    expect(noX['10']).toBeCloseTo(1, 12)
    expect(noX['01']).toBeCloseTo(Math.sin(1.0) ** 2, 12)
  })

  it('averages Bob’s uncorrected qubit to the centre of the sphere', () => {
    for (const [t, p] of STATES) {
      const avg = teleportBranches(t, p).reduce((acc, b) => {
        const v = blochVector(b.raw)
        return { x: acc.x + b.prob * v.x, y: acc.y + b.prob * v.y, z: acc.z + b.prob * v.z }
      }, { x: 0, y: 0, z: 0 })
      expect(Math.hypot(avg.x, avg.y, avg.z)).toBeCloseTo(0, 12)
    }
  })

  it('applies X before Z, as the code track does', () => {
    const one = { re: 1, im: 0 }
    const zero = { re: 0, im: 0 }
    // ZX|0⟩ = Z|1⟩ = −|1⟩.
    const out = applyCorrection([one, zero], 1, 1)
    expect(out[0].re).toBeCloseTo(0, 12)
    expect(out[1].re).toBeCloseTo(-1, 12)
  })
})

describe('many runs', () => {
  it('passes every check with both corrections, and Bob alone sees a coin', () => {
    const run = runTeleports(teleportBranches(1.0, 0), 4000, mulberry32(7))
    expect(run.zeros).toBe(4000)
    run.counts.forEach(c => expect(Math.abs(c / 4000 - 0.25)).toBeLessThan(0.03))
    expect(Math.abs(run.rawZeros / 4000 - 0.5)).toBeLessThan(0.03)
  })

  it('fails about half the time with Z off on |+⟩', () => {
    // |+⟩: Z|+⟩ = |−⟩ is orthogonal, so the m0 = 1 half always fails.
    const run = runTeleports(teleportBranches(Math.PI / 2, 0, { z: false }), 4000, mulberry32(3))
    expect(Math.abs(run.zeros / 4000 - 0.5)).toBeLessThan(0.03)
  })
})
