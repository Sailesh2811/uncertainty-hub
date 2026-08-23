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
import {
  MAX_QUBITS,
  MIN_QUBITS,
  autoArrange,
  columnCount,
  emptyCircuit,
  findFreeColumn,
  gateSpan,
  isColumnFree,
  makeGate,
  maxColumn,
  moveGate,
  newId,
  optimizeCircuit,
  placeNewGate,
  removeGate,
  setInit,
  setNumQubits,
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
