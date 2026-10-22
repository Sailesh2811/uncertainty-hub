import { describe, it, expect } from 'vitest'
import {
  surfaceRate,
  distanceForTarget,
  concatRows,
  distillLadder,
  levelsNeeded,
  SURFACE_THRESHOLD,
  CONCAT_THRESHOLD,
} from './ftScaling.js'

describe('fault tolerance lab scaling laws', () => {
  const ds = [3, 5, 7, 9, 11]

  it('lowers p_L with distance below threshold', () => {
    const p = SURFACE_THRESHOLD / 10
    const rates = ds.map((d) => surfaceRate(p, d))
    for (let i = 1; i < rates.length; i += 1) expect(rates[i]).toBeLessThan(rates[i - 1])
    // A (p/p_th)^((d+1)/2) with A = 0.1: d = 3 at p = p_th/10 is 0.1 * 0.01.
    expect(surfaceRate(p, 3)).toBeCloseTo(1e-3, 12)
  })

  it('raises p_L with distance above threshold, and finds no distance there', () => {
    const p = SURFACE_THRESHOLD * 1.5
    const rates = ds.map((d) => surfaceRate(p, d))
    for (let i = 1; i < rates.length; i += 1) expect(rates[i]).toBeGreaterThan(rates[i - 1])
    expect(distanceForTarget(p, 1e-9)).toBeNull()
  })

  it('picks the smallest odd distance meeting a target', () => {
    const d = distanceForTarget(1e-3, 1e-12)
    expect(surfaceRate(1e-3, d)).toBeLessThanOrEqual(1e-12)
    expect(surfaceRate(1e-3, d - 2)).toBeGreaterThan(1e-12)
  })

  it('squares the error per concatenation level: p_(k+1) = p_k^2 / p_th', () => {
    const rows = concatRows(1e-5, 3)
    for (let k = 1; k < rows.length; k += 1) {
      expect(rows[k].rate).toBeCloseTo(rows[k - 1].rate ** 2 / CONCAT_THRESHOLD, 20)
      expect(rows[k].qubits).toBe(7 ** k)
    }
    expect(levelsNeeded(2e-4, 1e-9)).toBeNull()
  })

  it('distils 15 to 1 at 35 p^3', () => {
    const rows = distillLadder(1e-2, 2)
    expect(rows[1].rate).toBeCloseTo(35e-6, 15)
    expect(rows[2].cost).toBe(225)
    expect(distillLadder(0.2, 1)[1].rate).toBeGreaterThan(0.2)
  })
})
