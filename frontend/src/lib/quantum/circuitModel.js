// Canonical circuit model + pure layout engine (span reservation, collision,
// auto-arrange). Everything (render / sim / export) derives from this object.
//
//   Circuit = { numQubits, gates: GateInstance[], inits: string[] }
//   GateInstance = { id, type, targets:number[], controls:number[], params?, column }

import { GATE_DEFS, INIT_ORDER } from './gates.js'

// Single source of truth for register size — the dense statevector simulator
// is O(2^n), and every layer (UI stepper, model, persistence) must agree or a
// circuit built at one limit can silently violate another when loaded.
export const MIN_QUBITS = 1
export const MAX_QUBITS = 8

let _idCounter = 0
export function newId() {
  _idCounter += 1
  return `g${Date.now().toString(36)}_${_idCounter}`
}

export function emptyCircuit(numQubits = 3) {
  return {
    numQubits,
    gates: [],
    inits: Array.from({ length: numQubits }, () => INIT_ORDER[0]),
  }
}

// All wires a gate touches (targets + controls).
export function gateWires(gate) {
  return [...(gate.targets || []), ...(gate.controls || [])]
}

// Continuous vertical span [min,max] the gate reserves (incl. pass-through).
export function gateSpan(gate) {
  const wires = gateWires(gate)
  return { min: Math.min(...wires), max: Math.max(...wires) }
}

// Is every cell of [span] x col free (ignoring gate `excludeId`)?
export function isColumnFree(circuit, span, col, excludeId = null) {
  return !circuit.gates.some(g => {
    if (g.id === excludeId) return false
    if (g.column !== col) return false
    const s = gateSpan(g)
    // Overlap of [span.min,span.max] and [s.min,s.max]
    return span.min <= s.max && s.min <= span.max
  })
}

// Smallest column >= fromCol whose span is free.
export function findFreeColumn(circuit, span, fromCol, excludeId = null) {
  let col = Math.max(0, fromCol)
  while (!isColumnFree(circuit, span, col, excludeId)) col += 1
  return col
}

export function maxColumn(circuit) {
  return circuit.gates.reduce((m, g) => Math.max(m, g.column), -1)
}

// Number of grid columns to render (trailing empty column for dropping).
export function columnCount(circuit, minCols = 8) {
  return Math.max(minCols, maxColumn(circuit) + 2)
}

// Build a default gate instance of `type` near the drop `row`. Multi-qubit gates
// occupy a COMPACT, CONTIGUOUS block of wires anchored so the primary target
// sits on `row` (clamped to stay on-grid). Convention: controls on the wires
// above the target(s). This keeps gates local to where the user drops them
// instead of stretching across the whole register.
export function makeGate(type, row, numQubits) {
  const def = GATE_DEFS[type]
  const gate = { id: newId(), type, targets: [], controls: [], column: 0 }
  if (def.param) gate.params = [Math.PI / 2]

  const total = def.controls + def.targets

  // Top of the contiguous block so the LAST wire (primary target) lands on `row`.
  let top = row - (total - 1)
  top = Math.max(0, Math.min(top, numQubits - total))

  const wires = Array.from({ length: total }, (_, i) => top + i)
  gate.controls = wires.slice(0, def.controls)     // controls first (top)
  gate.targets = wires.slice(def.controls)          // target(s) at the bottom
  return gate
}

// ── Mutations (return new circuit; never mutate in place) ────────────────────

export function placeNewGate(circuit, type, row, col) {
  const def = GATE_DEFS[type]
  if (!def) return circuit
  if (def.controls + def.targets > circuit.numQubits) return circuit // not enough wires

  const gate = makeGate(type, row, circuit.numQubits)
  const span = gateSpan(gate)
  gate.column = findFreeColumn(circuit, span, col)
  return { ...circuit, gates: [...circuit.gates, gate] }
}

// Move a gate so the grabbed wire (`grabRow`, the node the user actually picked
// up) lands on `row`. Falls back to the top wire when no grab wire is given.
// The whole multi-qubit shape shifts together and is clamped to stay on-grid.
export function moveGate(circuit, id, row, col, grabRow = null) {
  const gate = circuit.gates.find(g => g.id === id)
  if (!gate) return circuit

  const anchor = grabRow != null ? grabRow : Math.min(...gateWires(gate))
  const delta = row - anchor
  let targets = gate.targets.map(t => t + delta)
  let controls = (gate.controls || []).map(c => c + delta)

  // Keep within bounds; if shifting pushes off-grid, clamp the whole gate.
  const all = [...targets, ...controls]
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  if (lo < 0) {
    targets = targets.map(t => t - lo)
    controls = controls.map(c => c - lo)
  } else if (hi > circuit.numQubits - 1) {
    const over = hi - (circuit.numQubits - 1)
    targets = targets.map(t => t - over)
    controls = controls.map(c => c - over)
  }

  const moved = { ...gate, targets, controls }
  const span = gateSpan(moved)
  moved.column = findFreeColumn(circuit, span, col, id)
  return { ...circuit, gates: circuit.gates.map(g => (g.id === id ? moved : g)) }
}

export function updateGate(circuit, id, patch) {
  return {
    ...circuit,
    gates: circuit.gates.map(g => (g.id === id ? { ...g, ...patch } : g)),
  }
}

export function removeGate(circuit, id) {
  return { ...circuit, gates: circuit.gates.filter(g => g.id !== id) }
}

export function setNumQubits(circuit, n) {
  const next = Math.max(MIN_QUBITS, Math.min(MAX_QUBITS, n))
  // Drop gates that no longer fit; grow/shrink inits.
  const gates = circuit.gates.filter(g => gateWires(g).every(w => w < next))
  const inits = Array.from({ length: next }, (_, i) => circuit.inits[i] || INIT_ORDER[0])
  return { ...circuit, numQubits: next, gates, inits }
}

export function setInit(circuit, row, preset) {
  const inits = [...circuit.inits]
  inits[row] = preset
  return { ...circuit, inits }
}

// ── Optimization: cancel inverse pairs + merge adjacent rotations ────────────

const SELF_INVERSE = new Set(['H', 'X', 'Y', 'Z', 'CX', 'CY', 'CZ', 'SWAP', 'CCX'])
const PAIR_INVERSE = { S: 'Sdg', Sdg: 'S', T: 'Tdg', Tdg: 'T' }
const ROTATIONS = new Set(['RX', 'RY', 'RZ'])
const TWO_PI = Math.PI * 2

const isSingle = g => (g.targets || []).length === 1 && (g.controls || []).length === 0
const sameWireSet = (a, b) => {
  const wa = gateWires(a).slice().sort((x, y) => x - y).join(',')
  const wb = gateWires(b).slice().sort((x, y) => x - y).join(',')
  return wa === wb
}
// Same operation acting on the same control/target roles (for 2-qubit cancel).
const sameOp = (a, b) =>
  a.type === b.type &&
  (a.targets || []).join(',') === (b.targets || []).join(',') &&
  (a.controls || []).join(',') === (b.controls || []).join(',')

function nextOnWire(gates, from, wire) {
  for (let j = from + 1; j < gates.length; j++) {
    if (gateWires(gates[j]).includes(wire)) return j
  }
  return -1
}

/**
 * Simplify a circuit by removing trivially cancelling adjacent gates and
 * merging consecutive same-axis rotations. Never reorders operations on a
 * wire, so the unitary is preserved. Returns { circuit, removed }.
 */
export function optimizeCircuit(circuit) {
  let gates = [...circuit.gates].map(g => ({ ...g }))
  let removed = 0
  let changed = true
  let guard = 0

  while (changed && guard++ < 500) {
    changed = false
    gates.sort((a, b) => (a.column !== b.column ? a.column - b.column
      : Math.min(...gateWires(a)) - Math.min(...gateWires(b))))

    for (let i = 0; i < gates.length && !changed; i++) {
      const g = gates[i]

      // Single-qubit simplifications (the next gate on this wire).
      if (isSingle(g)) {
        const w = g.targets[0]
        const j = nextOnWire(gates, i, w)
        if (j !== -1 && isSingle(gates[j]) && gates[j].targets[0] === w) {
          const h = gates[j]
          if (SELF_INVERSE.has(g.type) && h.type === g.type) {
            gates.splice(j, 1); gates.splice(i, 1); removed += 2; changed = true; break
          }
          if (PAIR_INVERSE[g.type] === h.type) {
            gates.splice(j, 1); gates.splice(i, 1); removed += 2; changed = true; break
          }
          if (ROTATIONS.has(g.type) && h.type === g.type) {
            const sum = (g.params[0] + h.params[0]) % TWO_PI
            if (Math.abs(sum) < 1e-9 || Math.abs(Math.abs(sum) - TWO_PI) < 1e-9) {
              gates.splice(j, 1); gates.splice(i, 1); removed += 2
            } else {
              g.params = [sum]; gates.splice(j, 1); removed += 1
            }
            changed = true; break
          }
        }
        continue
      }

      // Multi-qubit self-inverse cancel: same gate is the immediate successor
      // on every wire it touches.
      if (SELF_INVERSE.has(g.type)) {
        const wires = gateWires(g)
        const succ = wires.map(w => nextOnWire(gates, i, w))
        const j = succ[0]
        if (j !== -1 && succ.every(s => s === j) && sameOp(g, gates[j]) && sameWireSet(g, gates[j])) {
          gates.splice(j, 1); gates.splice(i, 1); removed += 2; changed = true; break
        }
      }
    }
  }

  return { circuit: autoArrange({ ...circuit, gates }), removed }
}

// ── Auto-arrange: greedy left-packing, preserving per-qubit gate order ───────
export function autoArrange(circuit) {
  // Process gates in current (column, min-row) order so per-wire order is kept.
  const ordered = [...circuit.gates].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column
    return Math.min(...gateWires(a)) - Math.min(...gateWires(b))
  })

  const placed = []
  const lastColOnWire = new Array(circuit.numQubits).fill(-1)

  for (const gate of ordered) {
    const wires = gateWires(gate)
    const span = { min: Math.min(...wires), max: Math.max(...wires) }
    // Earliest column: after the last gate on every wire it touches.
    let earliest = 0
    for (let w = span.min; w <= span.max; w++) {
      earliest = Math.max(earliest, lastColOnWire[w] + 1)
    }
    // Respect span-reservation against already-placed gates.
    let col = earliest
    while (placed.some(g => {
      if (g.column !== col) return false
      const s = { min: Math.min(...gateWires(g)), max: Math.max(...gateWires(g)) }
      return span.min <= s.max && s.min <= span.max
    })) col += 1

    const next = { ...gate, column: col }
    placed.push(next)
    for (let w = span.min; w <= span.max; w++) lastColOnWire[w] = col
  }

  return { ...circuit, gates: placed }
}
