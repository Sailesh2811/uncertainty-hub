import { describe, it, expect } from 'vitest'
import { N, X_TABLE, Z_TABLE, decode, firedChecks, decodeCensus } from './surfaceD3.js'
import { syndromeOf, singleError, STABILISERS } from '../../components/chapters/figures/surfaceCode.js'

const errorOf = (map) => {
  const out = new Array(N).fill('I')
  Object.entries(map).forEach(([q, p]) => { out[Number(q)] = p })
  return out
}

const popcount = (m) => { let c = 0; for (let x = m; x; x &= x - 1) c += 1; return c }

describe('distance 3 surface code lookup decoder', () => {
  it('has four checks of each type, two of each on the boundary with weight 2', () => {
    for (const type of ['X', 'Z']) {
      const checks = STABILISERS.filter((s) => s.type === type)
      expect(checks).toHaveLength(4)
      expect(checks.filter((s) => s.boundary).every((s) => s.qubits.length === 2)).toBe(true)
      expect(checks.filter((s) => s.boundary)).toHaveLength(2)
    }
  })

  it('lights the same checks as the chapter for every single-qubit error', () => {
    for (let q = 0; q < N; q += 1) {
      for (const p of ['X', 'Z', 'Y']) {
        const bits = syndromeOf(singleError(q, p))
        const fired = firedChecks(errorOf({ [q]: p }))
        STABILISERS.forEach((s, i) => expect(fired.has(s.id)).toBe(bits[i] === 1))
      }
    }
  })

  it('fixes every single-qubit X, Z and Y error', () => {
    for (let q = 0; q < N; q += 1) {
      for (const p of ['X', 'Z', 'Y']) {
        const r = decode(errorOf({ [q]: p }))
        expect(r.residualSilent).toBe(true)
        expect(r.logical).toBe(false)
      }
    }
    expect(decodeCensus(1, ['X', 'Z', 'Y'])).toEqual({ total: 27, ok: 27 })
  })

  it('stores a minimum-weight correction for all 16 syndromes on each side', () => {
    expect(X_TABLE.size).toBe(16)
    expect(Z_TABLE.size).toBe(16)
    for (const table of [X_TABLE, Z_TABLE]) {
      const weights = [...table.values()].map(popcount)
      expect(weights.filter((w) => w === 0)).toHaveLength(1)
      expect(Math.max(...weights)).toBeLessThanOrEqual(2)
    }
  })

  it('applies a correction that silences every check, even when it is wrong', () => {
    const r = decode(errorOf({ 0: 'X', 1: 'X' }))
    expect(r.residualSilent).toBe(true)
    // X0 X1 lights only the top boundary check, whose cheapest cause is X2,
    // so error and correction together are the logical X along the top row.
    expect(r.correction).toEqual(errorOf({ 2: 'X' }))
    expect(r.logical).toBe(true)
    expect(r.verdict).toBe('X')
  })

  it('treats a stabiliser as no error at all', () => {
    const r = decode(errorOf({ 1: 'X', 2: 'X', 4: 'X', 5: 'X' }))
    expect(firedChecks(errorOf({ 1: 'X', 2: 'X', 4: 'X', 5: 'X' })).size).toBe(0)
    expect(r.logical).toBe(false)
  })
})
