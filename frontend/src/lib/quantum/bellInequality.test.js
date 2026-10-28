import { describe, expect, it } from 'vitest'
import {
  correlator, chsh, CHSH_ANGLES, TSIRELSON, winRate, noisyBell, deterministicStrategies, detectedChsh,
  DETECTION_THRESHOLD, ghzExpectation, GHZ_CHECKS, ghzScore, PRODUCT_ZERO_PLUS, lossyChsh, playLossyChsh,
} from './bellInequality.js'
import { densityOf, PAIRS, seededRng } from './densityMatrix.js'
import { CHSH_ALICE, CHSH_BOB } from '../../components/simulators/chshGame.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)
const bell = densityOf(PAIRS['Φ+'])

describe('CHSH', () => {
  it('uses the same axes as the CHSH game of the entanglement lesson', () => {
    expect([CHSH_ANGLES.a0, CHSH_ANGLES.a1]).toEqual(CHSH_ALICE)
    expect([CHSH_ANGLES.b0, CHSH_ANGLES.b1]).toEqual(CHSH_BOB)
  })

  it('Φ+ has E(a, b) = cos(a − b)', () => {
    for (const [a, b] of [[0, 0], [0, 45], [90, -45], [30, 100]]) close(correlator(bell, a, b), Math.cos(((a - b) * Math.PI) / 180))
  })

  it('reaches 2√2 at the CHSH angles, and wins cos²(22.5°) of the game', () => {
    close(chsh(bell, CHSH_ANGLES), TSIRELSON)
    close(winRate(TSIRELSON), Math.cos(Math.PI / 8) ** 2)
    close(winRate(2), 0.75)
  })

  it('never exceeds 2√2 over random angles', () => {
    const rng = seededRng(9)
    for (let i = 0; i < 300; i++) {
      const s = chsh(bell, { a0: 360 * rng(), a1: 360 * rng(), b0: 360 * rng(), b1: 360 * rng() })
      expect(Math.abs(s)).toBeLessThanOrEqual(TSIRELSON + 1e-9)
    }
  })

  it('every deterministic strategy scores ±2', () => {
    const all = deterministicStrategies()
    expect(all).toHaveLength(16)
    for (const s of all) expect(Math.abs(s.S)).toBe(2)
  })

  it('visibility v gives S = 2√2 v; the violation needs v > 1/√2', () => {
    close(chsh(noisyBell(0.8), CHSH_ANGLES), 0.8 * TSIRELSON)
    expect(chsh(noisyBell(0.7), CHSH_ANGLES)).toBeLessThan(2)
    expect(chsh(noisyBell(0.71), CHSH_ANGLES)).toBeGreaterThan(2)
  })

  it('a product state never violates, at any angles', () => {
    const rng = seededRng(2)
    for (let i = 0; i < 200; i++) {
      expect(Math.abs(chsh(PRODUCT_ZERO_PLUS, { a0: 360 * rng(), a1: 360 * rng(), b0: 360 * rng(), b1: 360 * rng() }))).toBeLessThanOrEqual(2 + 1e-9)
    }
  })

  it('the detection threshold is 2/(1 + √2) = 0.828', () => {
    close(detectedChsh(1), TSIRELSON)
    close(detectedChsh(DETECTION_THRESHOLD), 2)
    expect(DETECTION_THRESHOLD).toBeCloseTo(0.828, 3)
    expect(detectedChsh(0.8)).toBeLessThan(2)
    expect(detectedChsh(0.9)).toBeGreaterThan(2)
  })
})

describe('GHZ', () => {
  it('quantum mechanics gives XXX = +1 and XYY = YXY = YYX = −1', () => {
    for (const { settings, product } of GHZ_CHECKS) close(ghzExpectation(settings), product)
  })

  it('no list of pre-agreed answers passes more than three of the four checks', () => {
    let best = 0
    for (let m = 0; m < 64; m++) {
      const bit = (k) => ((m >> k) & 1 ? -1 : 1)
      const values = [0, 1, 2].map((q) => ({ X: bit(2 * q), Y: bit(2 * q + 1) }))
      best = Math.max(best, ghzScore(values))
    }
    expect(best).toBe(3)
  })
})

describe('lossy detection', () => {
  it('lossyChsh reduces to detectedChsh for Φ+ at the CHSH angles', () => {
    for (const eta of [1, 0.9, 0.828, 0.7]) close(lossyChsh(bell, CHSH_ANGLES, eta), detectedChsh(eta))
  })

  it('a played game lands near ½ + S/8', () => {
    const rng = seededRng(21)
    const wins = playLossyChsh(bell, CHSH_ANGLES, { rounds: 4000, rng })
    expect(Math.abs(wins / 4000 - winRate(TSIRELSON))).toBeLessThan(0.02)
    const lossy = playLossyChsh(bell, CHSH_ANGLES, { eta: 0.8, rounds: 4000, rng })
    expect(Math.abs(lossy / 4000 - winRate(detectedChsh(0.8)))).toBeLessThan(0.02)
  })

  it('a product state stays within 2 even with lossy detectors', () => {
    const rng = seededRng(5)
    for (let i = 0; i < 100; i++) {
      const ang = { a0: 360 * rng(), a1: 360 * rng(), b0: 360 * rng(), b1: 360 * rng() }
      expect(Math.abs(lossyChsh(PRODUCT_ZERO_PLUS, ang, 0.3 + 0.7 * rng()))).toBeLessThanOrEqual(2 + 1e-9)
    }
  })
})
