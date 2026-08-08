// Pure client-side state-vector simulator.
// A Circuit -> { statevector, probs, reducedStates }.
// Convention: little-endian (Qiskit). Qubit q == bit q of the state index.

import { STATIC_MATRICES, rotationMatrix, phaseMatrix, INIT_PRESETS } from './gates.js'

const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re })
const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im })

// Build the initial statevector as the tensor product of per-qubit init states.
function buildInitialState(numQubits, inits) {
  const dim = 1 << numQubits
  const state = new Array(dim)
  for (let i = 0; i < dim; i++) {
    let amp = { re: 1, im: 0 }
    for (let q = 0; q < numQubits; q++) {
      const bit = (i >> q) & 1
      const preset = INIT_PRESETS[inits?.[q]] || INIT_PRESETS['|0>']
      amp = cMul(amp, preset[bit])
    }
    state[i] = amp
  }
  return state
}

// Apply a 2x2 matrix to `target`, gated on all `controls` being 1.
function applyControlled(state, numQubits, matrix, target, controls = []) {
  const dim = state.length
  const tBit = 1 << target
  const controlMask = controls.reduce((m, c) => m | (1 << c), 0)

  for (let i = 0; i < dim; i++) {
    // Only process each pair once (target bit = 0 side)
    if (i & tBit) continue
    if ((i & controlMask) !== controlMask) continue

    const j = i | tBit
    const a0 = state[i]
    const a1 = state[j]
    state[i] = cAdd(cMul(matrix[0][0], a0), cMul(matrix[0][1], a1))
    state[j] = cAdd(cMul(matrix[1][0], a0), cMul(matrix[1][1], a1))
  }
}

function applySwap(state, a, b) {
  const dim = state.length
  const aBit = 1 << a
  const bBit = 1 << b
  for (let i = 0; i < dim; i++) {
    const hasA = (i & aBit) !== 0
    const hasB = (i & bBit) !== 0
    if (hasA && !hasB) {
      const j = (i & ~aBit) | bBit
      const tmp = state[i]
      state[i] = state[j]
      state[j] = tmp
    }
  }
}

function gateMatrix(gate) {
  if (gate.type === 'RX' || gate.type === 'RY' || gate.type === 'RZ') {
    return rotationMatrix(gate.type, gate.params?.[0] ?? Math.PI / 2)
  }
  if (gate.type === 'CP') return phaseMatrix(gate.params?.[0] ?? Math.PI / 2)
  if (gate.type === 'CX') return STATIC_MATRICES.X
  if (gate.type === 'CY') return STATIC_MATRICES.Y
  if (gate.type === 'CZ') return STATIC_MATRICES.Z
  if (gate.type === 'CCX') return STATIC_MATRICES.X
  return STATIC_MATRICES[gate.type] || STATIC_MATRICES.I
}

function applyGate(state, numQubits, gate) {
  switch (gate.type) {
    case 'BARRIER':
    case 'I':
      return
    case 'SWAP':
      applySwap(state, gate.targets[0], gate.targets[1])
      return
    default:
      applyControlled(state, numQubits, gateMatrix(gate), gate.targets[0], gate.controls || [])
  }
}

// Sample a computational-basis outcome for `qubit`, then project the state
// onto that outcome and renormalize — a real collapse, not a cosmetic marker.
function measureQubit(state, numQubits, qubit, rng) {
  const qBit = 1 << qubit
  let p1 = 0
  for (let i = 0; i < state.length; i++) {
    if (i & qBit) p1 += state[i].re * state[i].re + state[i].im * state[i].im
  }
  const outcome = rng() < p1 ? 1 : 0
  const probability = outcome ? p1 : 1 - p1
  const norm = probability > 1e-12 ? 1 / Math.sqrt(probability) : 0
  for (let i = 0; i < state.length; i++) {
    const bit = (i & qBit) ? 1 : 0
    state[i] = bit === outcome
      ? { re: state[i].re * norm, im: state[i].im * norm }
      : { re: 0, im: 0 }
  }
  return { outcome, probability }
}

// Per-qubit reduced Bloch vector via partial trace.
function reducedBloch(state, numQubits, q) {
  const qBit = 1 << q
  let rho00 = 0
  let rho11 = 0
  let rho01re = 0
  let rho01im = 0

  for (let i = 0; i < state.length; i++) {
    if (i & qBit) continue
    const j = i | qBit
    const a0 = state[i]
    const a1 = state[j]
    rho00 += a0.re * a0.re + a0.im * a0.im
    rho11 += a1.re * a1.re + a1.im * a1.im
    // rho01 = a0 * conj(a1)
    rho01re += a0.re * a1.re + a0.im * a1.im
    rho01im += a0.im * a1.re - a0.re * a1.im
  }

  return { x: 2 * rho01re, y: -2 * rho01im, z: rho00 - rho11 }
}

function labelOf(i, numQubits) {
  let s = ''
  for (let q = numQubits - 1; q >= 0; q--) s += (i >> q) & 1
  return s
}

/**
 * Run the simulation. `circuit` = { numQubits, gates: [...], inits: [...] }.
 * Gates are applied in (column, then min-row) order. A Measure gate samples
 * a real outcome (via `rng`, default Math.random) and collapses the state —
 * pass a fixed `rng` to reproduce a specific shot.
 */
export function simulate(circuit, { rng = Math.random } = {}) {
  const { numQubits, gates = [], inits } = circuit
  const state = buildInitialState(numQubits, inits)

  const ordered = [...gates].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column
    return Math.min(...spanRows(a)) - Math.min(...spanRows(b))
  })

  const measurements = []
  for (const gate of ordered) {
    if (gate.type === 'MEASURE') {
      const qubit = gate.targets[0]
      const { outcome, probability } = measureQubit(state, numQubits, qubit, rng)
      measurements.push({ id: gate.id, qubit, column: gate.column, outcome, probability })
      continue
    }
    applyGate(state, numQubits, gate)
  }

  // Probabilities
  const probs = {}
  for (let i = 0; i < state.length; i++) {
    const p = state[i].re * state[i].re + state[i].im * state[i].im
    if (p > 1e-12) probs[labelOf(i, numQubits)] = p
  }

  // Reduced single-qubit states
  const reducedStates = []
  for (let q = 0; q < numQubits; q++) reducedStates.push(reducedBloch(state, numQubits, q))

  // Statevector as labelled amplitudes
  const amplitudes = {}
  for (let i = 0; i < state.length; i++) {
    amplitudes[labelOf(i, numQubits)] = { real: state[i].re, imag: state[i].im }
  }

  return { statevector: state, amplitudes, probs, reducedStates, measurements }
}

function spanRows(gate) {
  return [...(gate.targets || []), ...(gate.controls || [])]
}
