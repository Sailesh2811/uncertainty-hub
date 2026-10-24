import { describe, it, expect } from 'vitest'
import { emptyCircuit, placeNewGate } from './circuitModel.js'
import {
  BEFORE_FIRST, stepColumns, circuitUpTo, normalizeStep, shiftStep,
  stepPosition, simulateStepped,
} from './stepThrough.js'

// H on q0 at column 0, CX at column 3 (a gap of two empty columns).
function bellWithGap() {
  let c = emptyCircuit(2)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 1, 3)
  return c
}

describe('stepColumns', () => {
  it('lists occupied columns only, led by the initial state', () => {
    expect(stepColumns(bellWithGap())).toEqual([BEFORE_FIRST, 0, 3])
  })
})

describe('circuitUpTo', () => {
  it('keeps the gates at or before the cursor', () => {
    expect(circuitUpTo(bellWithGap(), 0).gates.map(g => g.type)).toEqual(['H'])
    expect(circuitUpTo(bellWithGap(), BEFORE_FIRST).gates).toEqual([])
  })
})

describe('normalizeStep', () => {
  const c = bellWithGap()
  it('treats the last column as the whole circuit', () => {
    expect(normalizeStep(c, 3)).toBeNull()
    expect(normalizeStep(c, 9)).toBeNull()
  })
  it('falls back to the nearest earlier step when a column empties', () => {
    expect(normalizeStep(c, 2)).toBe(0)
  })
  it('has nothing to step through on an empty circuit', () => {
    expect(normalizeStep(emptyCircuit(2), BEFORE_FIRST)).toBeNull()
  })
})

describe('shiftStep', () => {
  const c = bellWithGap()
  it('steps back from the whole circuit to the column before the last', () => {
    expect(shiftStep(c, null, -1)).toBe(0)
    expect(shiftStep(c, 0, -1)).toBe(BEFORE_FIRST)
    expect(shiftStep(c, BEFORE_FIRST, -1)).toBe(BEFORE_FIRST)
  })
  it('skips empty columns going forward and ends on the whole circuit', () => {
    expect(shiftStep(c, BEFORE_FIRST, 1)).toBe(0)
    expect(shiftStep(c, 0, 1)).toBeNull()
  })
})

describe('stepPosition', () => {
  it('counts steps that hold gates', () => {
    const c = bellWithGap()
    expect(stepPosition(c, BEFORE_FIRST)).toEqual({ index: 0, total: 2 })
    expect(stepPosition(c, 0)).toEqual({ index: 1, total: 2 })
    expect(stepPosition(c, null)).toEqual({ index: 2, total: 2 })
  })
})

describe('simulateStepped', () => {
  it('shows superposition before the CX and entanglement after', () => {
    const c = bellWithGap()
    const mid = simulateStepped(c, 0, 1).view.probs
    expect(Object.keys(mid).sort()).toEqual(['00', '01'])
    const end = simulateStepped(c, null, 1).view.probs
    expect(end['00']).toBeCloseTo(0.5)
    expect(end['11']).toBeCloseTo(0.5)
  })

  it('draws the prefix and the whole circuit from one measurement history', () => {
    let c = emptyCircuit(1)
    c = placeNewGate(c, 'H', 0, 0)
    c = placeNewGate(c, 'MEASURE', 0, 1)
    c = placeNewGate(c, 'X', 0, 2)
    for (let seed = 1; seed < 40; seed++) {
      const { full, view } = simulateStepped(c, 1, seed)
      expect(view.measurements[0].outcome).toBe(full.measurements[0].outcome)
    }
  })
})
