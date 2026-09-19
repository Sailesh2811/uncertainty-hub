import { describe, expect, it } from 'vitest'
import {
  buildState, bellStateOf, concurrence, correlation, exactS, bestAngles,
  STANDARD_ANGLES, TSIRELSON, playChsh, sampleCounts, winRateFromS,
} from './bell.js'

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

const PHI_PLUS = buildState({ h: true, phase: false, cnot: true, flip: false })

describe('Bell state preparation', () => {
  it('H then CNOT makes Φ+, and the extra gates reach the other three', () => {
    expect(bellStateOf(PHI_PLUS).name).toBe('Φ+')
    expect(bellStateOf(buildState({ h: true, phase: true, cnot: true, flip: false })).name).toBe('Φ−')
    expect(bellStateOf(buildState({ h: true, phase: false, cnot: true, flip: true })).name).toBe('Ψ+')
    expect(bellStateOf(buildState({ h: true, phase: true, cnot: true, flip: true })).name).toBe('Ψ−')
  })

  it('reports full entanglement for a Bell state and none without the CNOT', () => {
    expect(concurrence(PHI_PLUS)).toBeCloseTo(1, 12)
    expect(concurrence(buildState({ h: true, phase: false, cnot: false, flip: false }))).toBeCloseTo(0, 12)
  })

  it('never measures 01 or 10 on Φ+', () => {
    const counts = sampleCounts(PHI_PLUS, 2000, mulberry32(1))
    expect(counts[1] + counts[2]).toBe(0)
    expect(counts[0]).toBeGreaterThan(850)
    expect(counts[3]).toBeGreaterThan(850)
  })
})

describe('CHSH', () => {
  it('matches E = cos 2(θa − θb) for Φ+ in the code track convention', () => {
    for (const [ta, tb] of [[0, 22.5], [45, -22.5], [10, 70], [-30, 15]]) {
      expect(correlation(PHI_PLUS, ta, tb)).toBeCloseTo(Math.cos(2 * (ta - tb) * Math.PI / 180), 12)
    }
  })

  it('reaches Tsirelson’s bound at the standard angles', () => {
    expect(exactS(PHI_PLUS, STANDARD_ANGLES)).toBeCloseTo(TSIRELSON, 12)
  })

  it('finds angles reaching 2√2 for every Bell state, including the mirrored ones', () => {
    for (const phase of [false, true]) {
      for (const flip of [false, true]) {
        const s = buildState({ h: true, phase, cnot: true, flip })
        expect(Math.abs(exactS(s, bestAngles(s)))).toBeCloseTo(TSIRELSON, 12)
      }
    }
    // Φ− scores nothing at the textbook angles, which is why bestAngles exists.
    const phiMinus = buildState({ h: true, phase: true, cnot: true, flip: false })
    expect(exactS(phiMinus, STANDARD_ANGLES)).toBeCloseTo(0, 12)
  })

  it('cannot pass 2 without entanglement', () => {
    const product = buildState({ h: true, phase: false, cnot: false, flip: false })
    expect(Math.abs(exactS(product, bestAngles(product)))).toBeLessThanOrEqual(2 + 1e-12)
  })

  it('samples an entangled pair above 2 and relates S to the win rate', () => {
    const r = playChsh({ state: PHI_PLUS, angles: STANDARD_ANGLES, rounds: 8000, rng: mulberry32(7) })
    expect(r.S).toBeGreaterThan(2.6)
    expect(r.winRate).toBeCloseTo(winRateFromS(TSIRELSON), 1)
    // No signalling: Bob's own results are 50/50 whichever setting Alice used.
    expect(r.bobOnesGivenA).toBeCloseTo(0.5, 1)
    expect(r.bobOnesGivenAp).toBeCloseTo(0.5, 1)
  })

  it('gives the pre-agreed strategy exactly 2 and a 75% win rate', () => {
    const r = playChsh({ state: PHI_PLUS, angles: STANDARD_ANGLES, rounds: 4000, source: 'classical', rng: mulberry32(3) })
    expect(r.S).toBe(2)
    expect(r.sigma).toBe(0)
    expect(r.winRate).toBeCloseTo(0.75, 1)
  })

  it('lets an anti-correlated pair win by having Bob flip his answer', () => {
    const psiMinus = buildState({ h: true, phase: true, cnot: true, flip: true })
    const plain = playChsh({ state: psiMinus, angles: STANDARD_ANGLES, rounds: 6000, rng: mulberry32(11) })
    const flipped = playChsh({ state: psiMinus, angles: STANDARD_ANGLES, rounds: 6000, flipBob: true, rng: mulberry32(11) })
    expect(plain.S).toBeLessThan(-2.5)
    expect(flipped.S).toBeGreaterThan(2.5)
    expect(flipped.winRate).toBeGreaterThan(0.8)
  })
})
