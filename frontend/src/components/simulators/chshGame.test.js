import { describe, it, expect } from 'vitest'
import { playChsh } from './chshGame.js'

// The lab's Bell game must reproduce the numbers the chapter quotes: about
// 85% for Φ+, and no better than the 75% ceiling for a separable pair.
const PHI_PLUS = [
  { id: 'h', type: 'H', targets: [0], controls: [], column: 0 },
  { id: 'cx', type: 'CX', targets: [1], controls: [0], column: 1 },
]
const PRODUCT = [
  { id: 'h0', type: 'H', targets: [0], controls: [], column: 0 },
  { id: 'h1', type: 'H', targets: [1], controls: [], column: 0 },
]

describe('playChsh', () => {
  it('wins about 85% with a Bell pair', () => {
    const game = playChsh(PHI_PLUS, 4000)
    expect(game.rate).toBeGreaterThan(0.82)
    expect(game.rate).toBeLessThan(0.89)
    for (const c of game.cases) expect(c.won / c.played).toBeGreaterThan(0.78)
  })

  it('stays at or below the classical ceiling for a separable pair', () => {
    const game = playChsh(PRODUCT, 4000)
    expect(game.rate).toBeLessThan(0.78)
  })
})
