// Group editing in the circuit model: a multi-gate selection moves, copies
// and pastes as one rigid shape, and an illegal group move is a no-op.

import { describe, expect, it } from 'vitest'
import {
  emptyCircuit, placeNewGate, moveGates, removeGates, copyGates, pasteGates,
  duplicateGates, gatesInRect, setCondition,
} from './circuitModel.js'

// H on q0 at col 0, CX (q0 -> q1) at col 1, X on q2 at col 0.
function sample() {
  let c = emptyCircuit(3)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 1, 1)
  c = placeNewGate(c, 'X', 2, 0)
  return c
}
const byType = (c, t) => c.gates.find(g => g.type === t)

describe('moveGates', () => {
  it('shifts every selected gate by the same wires and columns', () => {
    const c = sample()
    const ids = [byType(c, 'H').id, byType(c, 'CX').id]
    const next = moveGates(c, ids, 1, 2)
    expect(byType(next, 'H')).toMatchObject({ targets: [1], column: 2 })
    expect(byType(next, 'CX')).toMatchObject({ controls: [1], targets: [2], column: 3 })
    expect(byType(next, 'X')).toEqual(byType(c, 'X'))
  })

  it('returns the circuit unchanged when the group would leave the register', () => {
    const c = sample()
    const ids = [byType(c, 'H').id, byType(c, 'CX').id]
    expect(moveGates(c, ids, 2, 0)).toBe(c)
    expect(moveGates(c, ids, 0, -1)).toBe(c)
  })

  it('returns the circuit unchanged when the group would land on another gate', () => {
    const c = sample()
    // H on q0 col 0 moved down two wires lands on X at q2 col 0.
    expect(moveGates(c, [byType(c, 'H').id], 2, 0)).toBe(c)
  })
})

describe('copy, paste, duplicate, remove', () => {
  it('pastes a group keeping its layout, past anything in the way', () => {
    const c = sample()
    const group = copyGates(c, [byType(c, 'H').id, byType(c, 'CX').id])
    const { circuit: next, ids } = pasteGates(c, group, 0, 0)
    expect(ids).toHaveLength(2)
    const pasted = next.gates.filter(g => ids.includes(g.id))
    const h = pasted.find(g => g.type === 'H')
    const cx = pasted.find(g => g.type === 'CX')
    // Same relative layout: CX one column after H, control on H's wire.
    expect(cx.column - h.column).toBe(1)
    expect(cx.controls[0]).toBe(h.targets[0])
    // Pushed right past the existing H and CX.
    expect(h.column).toBeGreaterThanOrEqual(2)
  })

  it('pulls a pasted group back on-grid when it would overhang', () => {
    const c = sample()
    const group = copyGates(c, [byType(c, 'CX').id]) // spans 2 wires
    const { circuit: next, ids } = pasteGates(c, group, 2, 5)
    const cx = next.gates.find(g => g.id === ids[0])
    expect(Math.max(...cx.targets, ...cx.controls)).toBe(2)
  })

  it('duplicates a group just after itself', () => {
    const c = sample()
    const { circuit: next, ids } = duplicateGates(c, [byType(c, 'H').id, byType(c, 'CX').id])
    const cols = next.gates.filter(g => ids.includes(g.id)).map(g => g.column).sort()
    expect(cols).toEqual([2, 3])
  })

  it('removes the whole group and nothing else', () => {
    const c = sample()
    const next = removeGates(c, [byType(c, 'H').id, byType(c, 'X').id])
    expect(next.gates.map(g => g.type)).toEqual(['CX'])
  })

  it('copies are detached, conditions included', () => {
    let c = emptyCircuit(2)
    c = placeNewGate(c, 'MEASURE', 0, 0)
    c = placeNewGate(c, 'X', 1, 1)
    const x = byType(c, 'X')
    c = setCondition(c, x.id, { bits: [{ bit: 0, value: 1 }] })
    const [copy] = copyGates(c, [x.id])
    copy.condition.bits[0].value = 0
    expect(byType(c, 'X').condition.bits[0].value).toBe(1)
  })
})

describe('gatesInRect', () => {
  it('selects gates whose column and span fall inside the band', () => {
    const c = sample()
    const ids = gatesInRect(c, { colMin: 0, colMax: 0, rowMin: 0, rowMax: 2 })
    expect(ids.sort()).toEqual([byType(c, 'H').id, byType(c, 'X').id].sort())
    const one = gatesInRect(c, { colMin: 1, colMax: 1, rowMin: 1, rowMax: 1 })
    expect(one).toEqual([byType(c, 'CX').id])
  })
})
