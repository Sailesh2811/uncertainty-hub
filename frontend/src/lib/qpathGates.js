// Helpers the gate lab and the circuit diagram share: how a gate on n
// qubits is named, how a program with custom steps is run, and which parts
// a drawn circuit has. Kept out of the component files so each of those
// exports only components (fast refresh needs that).

import { applyGateM } from './qpathMany'

export const QUBIT_NAMES = ['First', 'Second', 'Third', 'Fourth']

export function qubitName(i, labels = null) {
  return labels?.[i] ?? QUBIT_NAMES[i] ?? `Qubit ${i + 1}`
}

/** The chip label of a gate on n qubits. */
export function gateLabelN(g, labels = null) {
  if (g.label) return g.label
  if (g.kind === 'CNOT') return `CNOT ${qubitName(g.control, labels).toLowerCase()} to ${qubitName(g.target, labels).toLowerCase()}`
  if (g.kind === 'RY') return `Turn ${g.theta > 0 ? '+' : ''}${g.theta}° on ${qubitName(g.on, labels).toLowerCase()}`
  return `${g.kind} on ${qubitName(g.on, labels).toLowerCase()}`
}

/** A gate is a one-qubit gate, a CNOT, or a custom step { label, apply(state) }. */
export function applyAny(state, g) {
  return typeof g.apply === 'function' ? g.apply(state) : applyGateM(state, g)
}

export function runAny(start, gates) {
  let s = start
  for (const g of gates) s = applyAny(s, g)
  return s
}

/** Every ordered pair of distinct qubits, for CNOT buttons. */
export function allPairs(n) {
  const pairs = []
  for (let c = 0; c < n; c++) for (let t = 0; t < n; t++) if (c !== t) pairs.push([c, t])
  return pairs
}

/** The parts a drawn circuit has: wires, gates, CNOTs and meters, in reading order. */
export function partsOf(n, gates, measure) {
  const parts = []
  for (let q = 0; q < n; q++) parts.push({ kind: 'wire', index: q })
  gates.forEach((g, i) => parts.push({ kind: g.kind === 'CNOT' ? 'cnot' : 'gate', index: i, gate: g }))
  const meters = measure === true ? Array.from({ length: n }, (_, q) => q) : Array.isArray(measure) ? measure : []
  meters.forEach((q) => parts.push({ kind: 'meter', index: q }))
  return parts
}
