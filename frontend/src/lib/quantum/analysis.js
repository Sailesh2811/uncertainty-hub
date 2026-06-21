// Pure analysis helpers derived from a Circuit (+ its simulation result).
// Kept side-effect free so the UI stays deterministic and these are testable.

import { GATE_DEFS, STATIC_MATRICES, rotationMatrix } from './gates.js'
import { gateWires } from './circuitModel.js'

// ── Circuit statistics ───────────────────────────────────────────────────────

// True critical-path depth: longest chain of dependent gates on any wire,
// independent of the current (possibly sparse) column layout.
export function circuitDepth(circuit) {
  const ordered = [...circuit.gates].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column
    return Math.min(...gateWires(a)) - Math.min(...gateWires(b))
  })
  const layerOnWire = new Array(circuit.numQubits).fill(0)
  let depth = 0
  for (const g of ordered) {
    const wires = gateWires(g)
    const lo = Math.min(...wires)
    const hi = Math.max(...wires)
    let base = 0
    for (let w = lo; w <= hi; w++) base = Math.max(base, layerOnWire[w])
    const layer = base + 1
    for (let w = lo; w <= hi; w++) layerOnWire[w] = layer
    depth = Math.max(depth, layer)
  }
  return depth
}

// Bloch-vector length < 1 ⇒ the qubit's reduced state is mixed, which for a
// pure global state means it's entangled with the rest of the register.
const MIXED_THRESHOLD = 0.999
export function entangledQubitCount(sim) {
  if (!sim?.reducedStates) return 0
  return sim.reducedStates.reduce((n, v) => {
    const r = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
    return n + (r < MIXED_THRESHOLD ? 1 : 0)
  }, 0)
}

export function circuitStats(circuit, sim) {
  const gates = circuit.gates
  const measurements = gates.filter(g => g.type === 'MEASURE').length
  const operations = gates.filter(g => g.type !== 'MEASURE' && g.type !== 'BARRIER').length
  return {
    qubits: circuit.numQubits,
    gates: operations,
    depth: circuitDepth(circuit),
    measurements,
    entangled: entangledQubitCount(sim),
  }
}

// ── Validation ───────────────────────────────────────────────────────────────
// Returns [{ level: 'error' | 'warning' | 'info', message }]

export function validateCircuit(circuit, _sim) {
  const issues = []
  const gates = circuit.gates

  if (gates.length === 0) {
    issues.push({ level: 'info', message: 'Empty circuit — drag a gate onto a wire to begin.' })
    return issues
  }

  // Parameterized gates must have a configured angle.
  for (const g of gates) {
    const def = GATE_DEFS[g.type]
    if (def?.param && (g.params == null || g.params[0] == null || Number.isNaN(g.params[0]))) {
      issues.push({ level: 'error', message: `${def.label} on q${g.targets[0]} has no rotation angle set.` })
    }
  }

  // Control / target sanity (model normally prevents this, but guard anyway).
  for (const g of gates) {
    const def = GATE_DEFS[g.type]
    const overlap = (g.controls || []).some(ctrl => g.targets.includes(ctrl))
    if (overlap) {
      issues.push({ level: 'error', message: `${def.label} uses the same qubit as both control and target.` })
    }
    if (gateWires(g).some(w => w < 0 || w >= circuit.numQubits)) {
      issues.push({ level: 'error', message: `${def.label} references a qubit outside the register.` })
    }
  }

  // Identity rotations are valid but usually a mistake while learning.
  for (const g of gates) {
    const def = GATE_DEFS[g.type]
    if (def?.param && g.params?.[0] === 0) {
      issues.push({ level: 'warning', message: `${def.label} on q${g.targets[0]} has θ = 0 — it acts as identity.` })
    }
  }

  // No measurement ⇒ you can't sample outcomes on hardware.
  if (!gates.some(g => g.type === 'MEASURE')) {
    issues.push({ level: 'warning', message: 'No measurement operation — add a Measure gate to read outcomes.' })
  }

  return issues
}

// ── Statevector formatting ───────────────────────────────────────────────────
// Turns sim.amplitudes ({ label: {real, imag} }) into a sorted, readable list.

const AMP_THRESHOLD = 1e-9
export function statevectorEntries(amplitudes = {}, { includeZero = false } = {}) {
  return Object.entries(amplitudes)
    .map(([label, { real, imag }]) => {
      const prob = real * real + imag * imag
      const magnitude = Math.sqrt(prob)
      const phaseDeg = (Math.atan2(imag, real) * 180) / Math.PI
      return { label, real, imag, prob, magnitude, phaseDeg }
    })
    .filter(e => includeZero || e.prob > AMP_THRESHOLD)
    .sort((a, b) => a.label.localeCompare(b.label))
}

// ── Complex / matrix display ─────────────────────────────────────────────────

export function fmtComplex(re, im, digits = 3) {
  const r = Math.abs(re) < 1e-9 ? 0 : re
  const i = Math.abs(im) < 1e-9 ? 0 : im
  if (i === 0) return r.toFixed(digits).replace(/\.?0+$/, '') || '0'
  const rs = r === 0 ? '' : r.toFixed(digits).replace(/\.?0+$/, '')
  const sign = i < 0 ? '−' : (rs ? '+' : '')
  const im2 = Math.abs(i).toFixed(digits).replace(/\.?0+$/, '')
  return `${rs}${sign}${im2}i`
}

// 2×2 matrix (as strings) for the single-qubit operation a gate applies, or
// null for gates without a clean 2×2 form (SWAP, CCX, MEASURE).
export function gateDisplayMatrix(gate) {
  const def = GATE_DEFS[gate.type]
  if (!def) return null
  let m
  if (def.param) {
    m = rotationMatrix(gate.type, gate.params?.[0] ?? 0)
  } else if (gate.type === 'CX') m = STATIC_MATRICES.X
  else if (gate.type === 'CY') m = STATIC_MATRICES.Y
  else if (gate.type === 'CZ') m = STATIC_MATRICES.Z
  else m = STATIC_MATRICES[gate.type]
  if (!m) return null
  return m.map(row => row.map(cell => fmtComplex(cell.re, cell.im)))
}
