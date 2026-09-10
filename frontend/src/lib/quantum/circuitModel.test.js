/**
 * The circuit model — placement, collision, and the optimiser.
 *
 * CLAUDE.md makes this the single home for layout logic, which means every
 * drag-and-drop bug in the sandbox and the lesson labs is ultimately a bug in
 * here. These tests cover the invariants a component cannot check for itself:
 * a gate never lands on top of another, a multi-qubit gate never leaves the
 * grid, and the optimiser never changes what the circuit computes.
 */

import { describe, expect, it } from 'vitest'
import { simulate } from './simulator.js'
import { GATE_DEFS, PALETTE_GROUPS } from './gates.js'
import {
  MAX_QUBITS,
  MIN_QUBITS,
  autoArrange,
  columnCount,
  emptyCircuit,
  findFreeColumn,
  gateSpan,
  gateWires,
  isColumnFree,
  makeGate,
  maxColumn,
  moveGate,
  newId,
  optimizeCircuit,
  placeNewGate,
  duplicateGate,
  pasteGate,
  removeGate,
  rewireControl,
  setCondition,
  conditionClauses,
  conditionBits,
  setInit,
  setNumQubits,
  measureColumnFor,
  canBeConditional,
  updateGate,
} from './circuitModel.js'

/** Place a run of gates, each at the first free column from `col`. */
function build(numQubits, placements) {
  return placements.reduce(
    (circuit, [type, row, col = 0]) => placeNewGate(circuit, type, row, col),
    emptyCircuit(numQubits),
  )
}

const at = (circuit, index) => circuit.gates[index]

describe('emptyCircuit', () => {
  it('starts every wire in |0>', () => {
    const circuit = emptyCircuit(3)
    expect(circuit.numQubits).toBe(3)
    expect(circuit.gates).toEqual([])
    expect(circuit.inits).toEqual(['|0>', '|0>', '|0>'])
  })
})

describe('newId', () => {
  it('never repeats, even within the same millisecond', () => {
    // Ids key React lists and the `excludeId` collision check; a collision
    // would make one gate invisible to the other's placement search.
    const ids = new Set(Array.from({ length: 500 }, () => newId()))
    expect(ids.size).toBe(500)
  })
})

describe('makeGate', () => {
  it('anchors the primary target on the drop row and stacks controls above', () => {
    const cx = makeGate('CX', 3, 4)
    expect(cx.targets).toEqual([3])
    expect(cx.controls).toEqual([2])
  })

  it('keeps a multi-qubit gate contiguous rather than stretched across the register', () => {
    const toffoli = makeGate('CCX', 5, 6)
    expect(toffoli.controls).toEqual([3, 4])
    expect(toffoli.targets).toEqual([5])
  })

  it('clamps a gate dropped too near the top so it stays on the grid', () => {
    // A Toffoli needs three wires; dropping it on row 0 cannot put the target
    // there, so the whole block slides down instead of going negative.
    const toffoli = makeGate('CCX', 0, 3)
    expect([...toffoli.controls, ...toffoli.targets]).toEqual([0, 1, 2])
  })

  it('clamps a gate dropped past the bottom wire', () => {
    const cx = makeGate('CX', 9, 3)
    expect(Math.max(...cx.targets, ...cx.controls)).toBe(2)
  })

  it('gives parameterised gates a default angle', () => {
    expect(makeGate('RX', 0, 2).params).toEqual([Math.PI / 2])
    expect(makeGate('H', 0, 2).params).toBeUndefined()
  })
})

describe('span reservation', () => {
  it('counts the wires a two-qubit gate passes over, not just the ones it acts on', () => {
    // A CX from wire 0 to wire 3 draws a line through 1 and 2, so nothing else
    // may occupy that column — otherwise the rendered wire crosses a gate box.
    const span = gateSpan({ targets: [3], controls: [0] })
    expect(span).toEqual({ min: 0, max: 3 })
  })

  it('reports a column blocked when the spans overlap', () => {
    const circuit = { gates: [{ id: 'a', targets: [3], controls: [0], column: 0 }] }
    expect(isColumnFree(circuit, { min: 1, max: 1 }, 0)).toBe(false)
    expect(isColumnFree(circuit, { min: 4, max: 4 }, 0)).toBe(true)
    expect(isColumnFree(circuit, { min: 1, max: 1 }, 1)).toBe(true)
  })

  it('ignores the gate being moved when checking its own destination', () => {
    const circuit = { gates: [{ id: 'a', targets: [0], controls: [], column: 0 }] }
    expect(isColumnFree(circuit, { min: 0, max: 0 }, 0)).toBe(false)
    expect(isColumnFree(circuit, { min: 0, max: 0 }, 0, 'a')).toBe(true)
  })

  it('finds the first free column at or after the requested one', () => {
    const circuit = {
      gates: [
        { id: 'a', targets: [0], controls: [], column: 0 },
        { id: 'b', targets: [0], controls: [], column: 1 },
      ],
    }
    expect(findFreeColumn(circuit, { min: 0, max: 0 }, 0)).toBe(2)
    expect(findFreeColumn(circuit, { min: 1, max: 1 }, 0)).toBe(0)
  })
})

describe('placeNewGate', () => {
  it('pushes a colliding gate to the next column instead of overwriting', () => {
    const circuit = build(2, [['H', 0, 0], ['X', 0, 0]])

    expect(circuit.gates).toHaveLength(2)
    expect(at(circuit, 0).column).toBe(0)
    expect(at(circuit, 1).column).toBe(1)
  })

  it('lets gates on disjoint wires share a column', () => {
    const circuit = build(2, [['H', 0, 0], ['X', 1, 0]])
    expect(at(circuit, 0).column).toBe(0)
    expect(at(circuit, 1).column).toBe(0)
  })

  it('refuses a gate that needs more wires than the register has', () => {
    // A Toffoli on a 2-qubit circuit has nowhere legal to go; silently
    // clamping it would produce a gate with duplicate wires.
    const circuit = placeNewGate(emptyCircuit(2), 'CCX', 1, 0)
    expect(circuit.gates).toEqual([])
  })

  it('ignores an unknown gate type', () => {
    const circuit = placeNewGate(emptyCircuit(3), 'NOPE', 0, 0)
    expect(circuit.gates).toEqual([])
  })

  it('does not mutate the circuit it was given', () => {
    const before = emptyCircuit(2)
    placeNewGate(before, 'H', 0, 0)
    expect(before.gates).toEqual([])
  })
})

describe('moveGate', () => {
  it('shifts a multi-qubit gate as one shape, anchored on the wire that was grabbed', () => {
    // The user grabbed the control on wire 0 and dropped it on wire 2, so the
    // target on wire 1 must follow to wire 3 — not stay put and stretch.
    let circuit = emptyCircuit(4)
    circuit = placeNewGate(circuit, 'CX', 1, 0)
    expect(at(circuit, 0)).toMatchObject({ controls: [0], targets: [1] })

    circuit = moveGate(circuit, at(circuit, 0).id, 2, 0, 0)
    expect(at(circuit, 0)).toMatchObject({ controls: [2], targets: [3] })
  })

  it('defaults the anchor to the gate top when no grab wire is given', () => {
    let circuit = placeNewGate(emptyCircuit(4), 'CX', 1, 0)
    circuit = moveGate(circuit, at(circuit, 0).id, 2, 0)
    expect(at(circuit, 0)).toMatchObject({ controls: [2], targets: [3] })
  })

  it('clamps rather than dropping wires off the bottom of the grid', () => {
    let circuit = placeNewGate(emptyCircuit(3), 'CX', 1, 0)
    circuit = moveGate(circuit, at(circuit, 0).id, 2, 0, 0)

    const moved = at(circuit, 0)
    expect(Math.max(...moved.targets, ...moved.controls)).toBeLessThan(3)
    expect(moved).toMatchObject({ controls: [1], targets: [2] })
  })

  it('clamps rather than going negative at the top', () => {
    let circuit = placeNewGate(emptyCircuit(3), 'CX', 2, 0)
    circuit = moveGate(circuit, at(circuit, 0).id, 0, 0, 2)

    const moved = at(circuit, 0)
    expect(Math.min(...moved.targets, ...moved.controls)).toBe(0)
  })

  it('slides to a free column when the destination is taken', () => {
    let circuit = build(2, [['H', 0, 0], ['X', 1, 0]])
    const xId = at(circuit, 1).id

    circuit = moveGate(circuit, xId, 0, 0)
    expect(circuit.gates.find(g => g.id === xId).column).toBe(1)
  })

  it('leaves the circuit alone for an unknown id', () => {
    const circuit = build(2, [['H', 0, 0]])
    expect(moveGate(circuit, 'missing', 1, 1)).toBe(circuit)
  })
})

describe('updateGate / removeGate', () => {
  it('patches only the named gate', () => {
    let circuit = build(2, [['RX', 0, 0], ['RX', 1, 0]])
    circuit = updateGate(circuit, at(circuit, 0).id, { params: [1.5] })

    expect(at(circuit, 0).params).toEqual([1.5])
    expect(at(circuit, 1).params).toEqual([Math.PI / 2])
  })

  it('removes by id', () => {
    let circuit = build(2, [['H', 0, 0], ['X', 1, 0]])
    circuit = removeGate(circuit, at(circuit, 0).id)

    expect(circuit.gates).toHaveLength(1)
    expect(at(circuit, 0).type).toBe('X')
  })
})

describe('setNumQubits', () => {
  it('drops gates that no longer fit when the register shrinks', () => {
    // Keeping them would leave a gate pointing at a wire that is not rendered,
    // which the simulator would then index out of range.
    let circuit = build(4, [['H', 0, 0], ['H', 3, 0]])
    circuit = setNumQubits(circuit, 2)

    expect(circuit.gates).toHaveLength(1)
    expect(at(circuit, 0).targets).toEqual([0])
  })

  it('fills inits for new wires and keeps the existing ones', () => {
    let circuit = setInit(emptyCircuit(2), 1, '|+>')
    circuit = setNumQubits(circuit, 4)

    expect(circuit.inits).toEqual(['|0>', '|+>', '|0>', '|0>'])
  })

  it('clamps to the shared register limits', () => {
    expect(setNumQubits(emptyCircuit(3), 99).numQubits).toBe(MAX_QUBITS)
    expect(setNumQubits(emptyCircuit(3), 0).numQubits).toBe(MIN_QUBITS)
  })
})

describe('columnCount', () => {
  it('keeps a trailing empty column so there is always somewhere to drop', () => {
    const circuit = build(2, Array.from({ length: 10 }, () => ['H', 0, 0]))
    expect(maxColumn(circuit)).toBe(9)
    expect(columnCount(circuit)).toBe(11)
  })

  it('never falls below the minimum grid width', () => {
    expect(columnCount(emptyCircuit(2))).toBe(8)
  })
})

describe('autoArrange', () => {
  it('packs gates left without reordering them on a wire', () => {
    let circuit = emptyCircuit(2)
    circuit = placeNewGate(circuit, 'H', 0, 0)
    circuit = placeNewGate(circuit, 'X', 0, 5)
    circuit = placeNewGate(circuit, 'Z', 0, 9)

    const arranged = autoArrange(circuit)
    expect(arranged.gates.map(g => [g.type, g.column])).toEqual([
      ['H', 0], ['X', 1], ['Z', 2],
    ])
  })

  it('respects span reservation, leaving no gate under a two-qubit wire', () => {
    let circuit = emptyCircuit(3)
    circuit = placeNewGate(circuit, 'H', 1, 4)          // middle wire, late
    circuit = placeNewGate(circuit, 'CX', 2, 0)         // spans wires 1-2

    const arranged = autoArrange(circuit)
    const byType = Object.fromEntries(arranged.gates.map(g => [g.type, g]))
    expect(byType.CX.column).not.toBe(byType.H.column)
  })

  it('preserves the unitary it packs', () => {
    // The real contract: packing is a layout change, not a physics change.
    let circuit = emptyCircuit(2)
    circuit = placeNewGate(circuit, 'H', 0, 0)
    circuit = placeNewGate(circuit, 'CX', 1, 3)
    circuit = placeNewGate(circuit, 'T', 1, 7)

    expect(simulate(autoArrange(circuit)).probs).toEqual(simulate(circuit).probs)
  })
})

describe('optimizeCircuit', () => {
  it('cancels a self-inverse pair on the same wire', () => {
    const circuit = build(1, [['H', 0, 0], ['H', 0, 0]])
    const { circuit: optimized, removed } = optimizeCircuit(circuit)

    expect(removed).toBe(2)
    expect(optimized.gates).toEqual([])
  })

  it('leaves a pair alone when another gate sits between them', () => {
    const circuit = build(1, [['H', 0, 0], ['X', 0, 0], ['H', 0, 0]])
    const { circuit: optimized, removed } = optimizeCircuit(circuit)

    expect(removed).toBe(0)
    expect(optimized.gates).toHaveLength(3)
  })

  it('leaves gates on different wires alone', () => {
    const circuit = build(2, [['H', 0, 0], ['H', 1, 0]])
    expect(optimizeCircuit(circuit).removed).toBe(0)
  })

  it('merges consecutive same-axis rotations into one', () => {
    let circuit = build(1, [['RX', 0, 0], ['RX', 0, 0]])
    circuit = updateGate(circuit, at(circuit, 0).id, { params: [0.3] })
    circuit = updateGate(circuit, at(circuit, 1).id, { params: [0.4] })

    const { circuit: optimized, removed } = optimizeCircuit(circuit)
    expect(removed).toBe(1)
    expect(optimized.gates).toHaveLength(1)
    expect(optimized.gates[0].params[0]).toBeCloseTo(0.7, 12)
  })

  it('drops a rotation pair that sums to nothing', () => {
    let circuit = build(1, [['RZ', 0, 0], ['RZ', 0, 0]])
    circuit = updateGate(circuit, at(circuit, 0).id, { params: [1.1] })
    circuit = updateGate(circuit, at(circuit, 1).id, { params: [-1.1] })

    expect(optimizeCircuit(circuit).circuit.gates).toEqual([])
  })

  it('does not merge rotations about different axes', () => {
    const circuit = build(1, [['RX', 0, 0], ['RY', 0, 0]])
    expect(optimizeCircuit(circuit).removed).toBe(0)
  })

  it('cancels a repeated CX only when both wires line up', () => {
    let circuit = emptyCircuit(3)
    circuit = placeNewGate(circuit, 'CX', 1, 0)
    circuit = placeNewGate(circuit, 'CX', 1, 1)
    expect(optimizeCircuit(circuit).circuit.gates).toEqual([])

    let staggered = emptyCircuit(3)
    staggered = placeNewGate(staggered, 'CX', 1, 0)
    staggered = placeNewGate(staggered, 'CX', 2, 1)
    expect(optimizeCircuit(staggered).removed).toBe(0)
  })

  it('preserves the output distribution of a circuit it rewrites', () => {
    // The property that matters more than any individual rule: optimising must
    // not change what the learner sees in the probability panel.
    let circuit = emptyCircuit(3)
    circuit = placeNewGate(circuit, 'H', 0, 0)
    circuit = placeNewGate(circuit, 'X', 1, 0)
    circuit = placeNewGate(circuit, 'X', 1, 1)          // cancels the previous X
    circuit = placeNewGate(circuit, 'CX', 2, 2)
    circuit = placeNewGate(circuit, 'S', 0, 4)
    circuit = placeNewGate(circuit, 'S', 0, 5)

    const before = simulate(circuit).probs
    const { circuit: optimized } = optimizeCircuit(circuit)
    const after = simulate(optimized).probs

    expect(optimized.gates.length).toBeLessThan(circuit.gates.length)
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort())
    for (const label of Object.keys(before)) {
      expect(after[label]).toBeCloseTo(before[label], 12)
    }
  })

  it('terminates on a circuit with nothing to cancel', () => {
    let circuit = emptyCircuit(3)
    for (let i = 0; i < 30; i++) circuit = placeNewGate(circuit, 'T', i % 3, 0)

    const { removed } = optimizeCircuit(circuit)
    expect(removed).toBe(0)
  })
})

// ── Classical conditions ─────────────────────────────────────────────────────

/** Circuit with an explicit gate list, columns as given. */
function withGates(numQubits, gates) {
  return { ...emptyCircuit(numQubits), gates: gates.map(g => ({ controls: [], ...g, id: g.id || newId() })) }
}

describe('setCondition', () => {
  it('attaches and clears a condition', () => {
    let c = placeNewGate(emptyCircuit(2), 'X', 0, 0)
    const id = c.gates[0].id

    c = setCondition(c, id, { bit: 1, value: 0 })
    expect(c.gates[0].condition).toEqual({ bits: [{ bit: 1, value: 0 }] })

    c = setCondition(c, id, null)
    expect(c.gates[0].condition).toBeNull()
  })

  it('drops a bit outside the register rather than retargeting it', () => {
    // Clamping bit 9 down to bit 1 would condition the gate on a classical bit
    // the user never named, which is worse than having no condition at all.
    let c = placeNewGate(emptyCircuit(2), 'X', 0, 0)
    c = setCondition(c, c.gates[0].id, { bit: 9, value: 1 })

    expect(c.gates[0].condition).toBeNull()
  })

  it('sorts and de-duplicates clauses, last value winning', () => {
    let c = placeNewGate(emptyCircuit(4), 'X', 0, 0)
    c = setCondition(c, c.gates[0].id, [
      { bit: 3, value: 1 }, { bit: 1, value: 0 }, { bit: 3, value: 0 },
    ])

    expect(c.gates[0].condition).toEqual({ bits: [{ bit: 1, value: 0 }, { bit: 3, value: 0 }] })
  })

  it('reads the legacy single-bit shape', () => {
    const legacy = { condition: { bit: 2, value: 1 } }

    expect(conditionClauses(legacy)).toEqual([{ bit: 2, value: 1 }])
    expect(conditionBits(legacy)).toEqual([2])
  })

  it('refuses to condition a measurement or a barrier', () => {
    for (const type of ['MEASURE', 'BARRIER']) {
      let c = placeNewGate(emptyCircuit(2), type, 0, 0)
      c = setCondition(c, c.gates[0].id, { bit: 0, value: 1 })
      expect(c.gates[0].condition).toBeUndefined()
      expect(canBeConditional(c.gates[0])).toBe(false)
    }
  })
})

describe('measureColumnFor', () => {
  const c = withGates(2, [
    { type: 'MEASURE', targets: [0], column: 1 },
    { type: 'MEASURE', targets: [0], column: 5 },
  ])

  it('finds the latest write before a column', () => {
    expect(measureColumnFor(c, 0, 4)).toBe(1)
    expect(measureColumnFor(c, 0)).toBe(5)
  })

  it('reports -1 when nothing has written the bit yet', () => {
    expect(measureColumnFor(c, 0, 1)).toBe(-1)
    expect(measureColumnFor(c, 1)).toBe(-1)
  })
})

describe('shrinking the register', () => {
  it('drops a condition that falls off the end but keeps the gate', () => {
    const c = withGates(3, [{ type: 'X', targets: [0], column: 0, condition: { bit: 2, value: 1 } }])
    const next = setNumQubits(c, 2)

    expect(next.gates).toHaveLength(1)
    expect(next.gates[0].condition).toBeNull()
  })
})

describe('autoArrange with classical dependencies', () => {
  it('never packs a conditional gate ahead of the Measure that feeds it', () => {
    // q1 is idle until the conditional X, so a purely quantum left-pack would
    // slide that X into column 0 — before c0 exists.
    const c = withGates(2, [
      { type: 'H', targets: [0], column: 0 },
      { type: 'MEASURE', targets: [0], column: 1 },
      { type: 'X', targets: [1], column: 2, condition: { bit: 0, value: 1 } },
    ])
    const packed = autoArrange(c)
    const measure = packed.gates.find(g => g.type === 'MEASURE')
    const conditional = packed.gates.find(g => g.condition)

    expect(conditional.column).toBeGreaterThan(measure.column)
  })

  it('still left-packs an unconditional gate on an idle wire', () => {
    const c = withGates(2, [
      { type: 'H', targets: [0], column: 0 },
      { type: 'MEASURE', targets: [0], column: 1 },
      { type: 'X', targets: [1], column: 2 },
    ])

    expect(autoArrange(c).gates.find(g => g.type === 'X').column).toBe(0)
  })
})

describe('the optimiser leaves conditional gates alone', () => {
  it('does not cancel a conditional gate against an unconditional twin', () => {
    const c = withGates(1, [
      { type: 'X', targets: [0], column: 0 },
      { type: 'X', targets: [0], column: 1, condition: { bit: 0, value: 1 } },
    ])
    const { circuit: out, removed } = optimizeCircuit(c)

    expect(removed).toBe(0)
    expect(out.gates).toHaveLength(2)
  })

  it('does not cancel two identically conditioned gates either', () => {
    // A Measure between them could rewrite the bit, so "same condition" is not
    // enough to prove both fire.
    const c = withGates(1, [
      { type: 'X', targets: [0], column: 0, condition: { bit: 0, value: 1 } },
      { type: 'X', targets: [0], column: 1, condition: { bit: 0, value: 1 } },
    ])

    expect(optimizeCircuit(c).removed).toBe(0)
  })

  it('still cancels the unconditional pair around them', () => {
    const c = withGates(1, [
      { type: 'H', targets: [0], column: 0 },
      { type: 'H', targets: [0], column: 1 },
    ])

    expect(optimizeCircuit(c).removed).toBe(2)
  })
})

// ── Catalogue integrity ──────────────────────────────────────────────────────
//
// Sdg and Tdg once had matrices, codegen support and an entry in the
// optimiser's inverse table, but no GATE_DEFS entry — so placeNewGate refused
// them, persistence filtered them out on load, and the optimiser branch that
// named them was unreachable. Nothing failed loudly. These pin the invariant.

describe('gate catalogue', () => {
  const TYPES = Object.keys(GATE_DEFS)

  it.each(TYPES)('%s can be placed on a wide enough register', (type) => {
    const c = placeNewGate(emptyCircuit(MAX_QUBITS), type, 0, 0)

    expect(c.gates).toHaveLength(1)
    expect(c.gates[0].type).toBe(type)
  })

  it('offers every non-hidden catalogue gate somewhere in the palette', () => {
    const inPalette = new Set(PALETTE_GROUPS.flatMap(g => g.gates))
    // BARRIER is deliberately withheld — it no-ops in a statevector sim.
    const missing = TYPES.filter(t => t !== 'BARRIER' && !inPalette.has(t))

    expect(missing).toEqual([])
  })

  it('lists only real gates in the palette', () => {
    const unknown = PALETTE_GROUPS.flatMap(g => g.gates).filter(t => !GATE_DEFS[t])

    expect(unknown).toEqual([])
  })

  it('names only placeable gates in the optimiser inverse table', () => {
    // PAIR_INVERSE is internal, so exercise it through the behaviour instead:
    // S then Sdg on one wire must cancel to nothing.
    const c = withGates(1, [
      { type: 'S', targets: [0], column: 0 },
      { type: 'Sdg', targets: [0], column: 1 },
    ])

    expect(optimizeCircuit(c).removed).toBe(2)
  })
})

// ── Re-pointing a control ────────────────────────────────────────────────────
//
// makeGate builds every multi-qubit gate as a contiguous block, so a drag alone
// could only ever produce adjacent wires — a CX from q0 to q2 was reachable
// only through the inspector. These cover the drag path that fixes that.

describe('rewireControl', () => {
  /** CX with control q1, target q2, sitting at column 0 of a 4-wire circuit. */
  function cx() {
    const c = placeNewGate(emptyCircuit(4), 'CX', 2, 0)
    return { circuit: c, id: c.gates[0].id }
  }

  it('starts adjacent, as makeGate builds it', () => {
    const { circuit } = cx()

    expect(circuit.gates[0]).toMatchObject({ controls: [1], targets: [2] })
  })

  it('points the control at a non-adjacent wire', () => {
    const { circuit, id } = cx()
    const next = rewireControl(circuit, id, 0, 0, 0)

    expect(next.gates[0]).toMatchObject({ controls: [0], targets: [2] })
  })

  it('leaves the target where it was', () => {
    const { circuit, id } = cx()

    expect(rewireControl(circuit, id, 0, 3, 0).gates[0].targets).toEqual([2])
  })

  it('refuses to put a control on its own target', () => {
    const { circuit, id } = cx()

    expect(rewireControl(circuit, id, 0, 2, 0)).toBe(circuit)
  })

  it('refuses to stack two controls on one wire', () => {
    const c = placeNewGate(emptyCircuit(4), 'CCX', 2, 0)
    const g = c.gates[0]

    expect(g.controls).toHaveLength(2)
    expect(rewireControl(c, g.id, 0, g.controls[1], 0)).toBe(c)
  })

  it('refuses a wire outside the register', () => {
    const { circuit, id } = cx()

    expect(rewireControl(circuit, id, 0, -1, 0)).toBe(circuit)
    expect(rewireControl(circuit, id, 0, 4, 0)).toBe(circuit)
  })

  it('ignores an index that names no control', () => {
    const { circuit, id } = cx()

    expect(rewireControl(circuit, id, 3, 0, 0)).toBe(circuit)
  })

  it('moves the gate to the dropped column, avoiding a collision', () => {
    let c = placeNewGate(emptyCircuit(4), 'CX', 2, 0)
    const id = c.gates[0].id
    c = placeNewGate(c, 'H', 0, 3)          // occupies q0 at column 3

    const next = rewireControl(c, id, 0, 0, 3)
    const moved = next.gates.find(g => g.id === id)

    // q0 at column 3 is taken, so the gate lands at the next free column.
    expect(moved.controls).toEqual([0])
    expect(moved.column).toBeGreaterThan(3)
  })

  it('keeps the circuit computing the same thing as the inspector path', () => {
    // Re-pointing by drag and re-pointing by dropdown must agree.
    const { circuit, id } = cx()
    const dragged = rewireControl(circuit, id, 0, 0, 0)
    const viaInspector = updateGate(circuit, id, { controls: [0] })

    expect(simulate(dragged).probs).toEqual(simulate(viaInspector).probs)
  })

  it('actually entangles the non-adjacent pair', () => {
    // q0 in |+>, CX(q0 -> q2): the two ends must end up correlated, which is
    // the whole point of allowing the gap.
    let c = placeNewGate(emptyCircuit(3), 'CX', 2, 0)
    c = rewireControl(c, c.gates[0].id, 0, 0, 0)
    c = setInit(c, 0, '|+>')
    const probs = simulate(c).probs

    expect(Object.keys(probs).sort()).toEqual(['000', '101'])
  })
})

// ── Barriers ─────────────────────────────────────────────────────────────────
//
// A barrier marks a stage boundary for the whole register. It used to hold a
// single wire, which drew as a node sitting on one line and read as a stray
// gate; holding every wire is what makes the reservation, the packing and the
// drawing agree.

describe('barriers', () => {
  it('spans the whole register when placed', () => {
    const c = placeNewGate(emptyCircuit(4), 'BARRIER', 2, 0)

    expect(c.gates[0].targets).toEqual([0, 1, 2, 3])
  })

  it('re-spans when the register grows or shrinks', () => {
    let c = placeNewGate(emptyCircuit(3), 'BARRIER', 0, 0)

    c = setNumQubits(c, 5)
    expect(c.gates[0].targets).toEqual([0, 1, 2, 3, 4])

    c = setNumQubits(c, 2)
    expect(c.gates).toHaveLength(1)          // survives the shrink
    expect(c.gates[0].targets).toEqual([0, 1])
  })

  it('moves only in time — a drag cannot put it on one wire', () => {
    let c = placeNewGate(emptyCircuit(3), 'BARRIER', 0, 2)
    const id = c.gates[0].id

    c = moveGate(c, id, 2, 5, 0)
    expect(c.gates[0].targets).toEqual([0, 1, 2])
    expect(c.gates[0].column).toBe(5)
  })

  it('stops auto-arrange packing gates across it', () => {
    // Without a full span the H would slide left past the barrier, which is
    // exactly what a barrier exists to prevent.
    const c = withGates(2, [
      { type: 'X', targets: [0], column: 0 },
      { type: 'BARRIER', targets: [0, 1], column: 1 },
      { type: 'H', targets: [1], column: 2 },
    ])
    const packed = autoArrange(c)
    const barrier = packed.gates.find(g => g.type === 'BARRIER')
    const h = packed.gates.find(g => g.type === 'H')

    expect(h.column).toBeGreaterThan(barrier.column)
  })

  it('still changes nothing about the state', () => {
    const c = withGates(2, [
      { type: 'H', targets: [0], column: 0 },
      { type: 'BARRIER', targets: [0, 1], column: 1 },
    ])

    expect(simulate(c).probs).toEqual(simulate(withGates(2, [{ type: 'H', targets: [0], column: 0 }])).probs)
  })
})

// ── Duplicate and paste ──────────────────────────────────────────────────────

describe('duplicateGate', () => {
  it('copies wiring, angle and condition onto a free column', () => {
    let c = withGates(4, [
      { type: 'MEASURE', targets: [3], column: 0 },
      {
        type: 'CP', targets: [2], controls: [0], params: [Math.PI / 3], column: 1,
        condition: { bits: [{ bit: 3, value: 1 }] },
      },
    ])
    const source = c.gates[1]
    const { circuit: next, id } = duplicateGate(c, source.id)
    const copy = next.gates.find(g => g.id === id)

    expect(copy).toMatchObject({ type: 'CP', targets: [2], controls: [0] })
    expect(copy.params[0]).toBeCloseTo(Math.PI / 3, 12)
    expect(copy.condition).toEqual({ bits: [{ bit: 3, value: 1 }] })
    expect(copy.column).toBeGreaterThan(source.column)
  })

  it('detaches the copy so editing one leaves the other alone', () => {
    let c = placeNewGate(emptyCircuit(2), 'RX', 0, 0)
    const original = c.gates[0].id
    const { circuit: withCopy, id } = duplicateGate(c, original)

    c = updateGate(withCopy, id, { params: [0] })

    expect(c.gates.find(g => g.id === original).params[0]).toBeCloseTo(Math.PI / 2, 12)
    expect(c.gates.find(g => g.id === id).params[0]).toBe(0)
  })

  it('is a no-op for an id that is not there', () => {
    const c = emptyCircuit(2)

    expect(duplicateGate(c, 'nope')).toEqual({ circuit: c, id: null })
  })
})

describe('pasteGate', () => {
  const cxOn = (circuit) => circuit.gates[0]

  it('lands the primary target on the requested wire', () => {
    const source = cxOn(placeNewGate(emptyCircuit(4), 'CX', 1, 0))
    const { circuit, id } = pasteGate(emptyCircuit(4), source, 3, 0)
    const placed = circuit.gates.find(g => g.id === id)

    expect(placed.targets).toEqual([3])
    expect(placed.controls).toEqual([2])
  })

  it('clamps a shape that would fall off the grid', () => {
    const source = cxOn(placeNewGate(emptyCircuit(4), 'CX', 1, 0))
    const { circuit, id } = pasteGate(emptyCircuit(4), source, 0, 0)
    const placed = circuit.gates.find(g => g.id === id)

    expect(Math.min(...gateWires(placed))).toBe(0)
    expect(Math.max(...gateWires(placed))).toBe(1)
  })

  it('refuses a gate wider than the register', () => {
    const source = placeNewGate(emptyCircuit(3), 'CCX', 2, 0).gates[0]
    const target = emptyCircuit(2)

    expect(pasteGate(target, source, 0, 0)).toEqual({ circuit: target, id: null })
  })

  it('drops a condition naming a bit this register does not have', () => {
    // Classical bits do not shift with the wires, so silently re-pointing one
    // would condition the gate on a bit the user never chose.
    const source = {
      id: 'x', type: 'X', targets: [0], controls: [], column: 0,
      condition: { bits: [{ bit: 5, value: 1 }] },
    }
    const { circuit, id } = pasteGate(emptyCircuit(2), source, 1, 0)

    expect(circuit.gates.find(g => g.id === id).condition).toBeNull()
  })

  it('gives the pasted gate a fresh id', () => {
    const source = cxOn(placeNewGate(emptyCircuit(3), 'CX', 1, 0))
    const { circuit, id } = pasteGate(emptyCircuit(3), source, 2, 0)

    expect(id).not.toBe(source.id)
    expect(circuit.gates).toHaveLength(1)
  })

  it('re-spans a pasted barrier to the destination register', () => {
    const source = placeNewGate(emptyCircuit(2), 'BARRIER', 0, 0).gates[0]
    const { circuit, id } = pasteGate(emptyCircuit(5), source, 0, 0)

    expect(circuit.gates.find(g => g.id === id).targets).toEqual([0, 1, 2, 3, 4])
  })

  it('never lands on top of an existing gate', () => {
    let c = placeNewGate(emptyCircuit(3), 'H', 0, 0)
    const source = c.gates[0]
    const { circuit, id } = pasteGate(c, source, 0, 0)

    expect(circuit.gates.find(g => g.id === id).column).toBeGreaterThan(0)
  })
})
