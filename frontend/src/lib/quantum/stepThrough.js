// Step-through: read a circuit one column at a time.
//
// A step is an occupied column, not a column index: a gap between two gates
// changes nothing, and stepping through an unchanged state reads as a broken
// button. Step -1 is the register before any gate runs, so the first press
// of Next shows what the first column did to the initial state.

import { simulate } from './simulator.js'

export const BEFORE_FIRST = -1

// Occupied columns in order, led by BEFORE_FIRST.
export function stepColumns(circuit) {
  const cols = [...new Set((circuit.gates || []).map(g => g.column))].sort((a, b) => a - b)
  return [BEFORE_FIRST, ...cols]
}

// The circuit as it stands after column `col` has run.
export function circuitUpTo(circuit, col) {
  return { ...circuit, gates: circuit.gates.filter(g => g.column <= col) }
}

// A cursor at or past the last column is the whole circuit, so it collapses
// to null and every caller has one spelling for "not stepping".
export function normalizeStep(circuit, step) {
  if (step == null) return null
  const cols = stepColumns(circuit)
  const last = cols[cols.length - 1]
  if (cols.length < 2 || step >= last) return null
  // A column emptied by an edit: fall back to the nearest step before it.
  let at = BEFORE_FIRST
  for (const c of cols) if (c <= step) at = c
  return at
}

// Move the cursor by `delta` steps. Moving past the end returns null (the
// whole circuit); moving back from null lands on the step before the last.
export function shiftStep(circuit, step, delta) {
  const cols = stepColumns(circuit)
  if (cols.length < 2) return null
  const idx = step == null ? cols.length - 1 : Math.max(0, cols.indexOf(normalizeStep(circuit, step) ?? cols[cols.length - 1]))
  const next = Math.max(0, Math.min(cols.length - 1, idx + delta))
  return next === cols.length - 1 ? null : cols[next]
}

// "Step 2 of 5", counting columns that hold gates; 0 is the initial state.
export function stepPosition(circuit, step) {
  const cols = stepColumns(circuit)
  const total = cols.length - 1
  const at = step == null ? total : cols.indexOf(step)
  return { index: Math.max(0, at), total }
}

// mulberry32. Measurement draws come from this rather than Math.random so the
// stepped run and the full run share one history: a Measure at step 2 must
// not collapse one way in the prefix and the other way in the whole circuit.
export function seededRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One run of the whole circuit and of its prefix, drawn from the same seed.
export function simulateStepped(circuit, step, seed) {
  const full = simulate(circuit, { rng: seededRng(seed) })
  if (step == null) return { full, view: full, viewCircuit: circuit }
  const viewCircuit = circuitUpTo(circuit, step)
  return { full, view: simulate(viewCircuit, { rng: seededRng(seed) }), viewCircuit }
}
