// The three-qubit bit-flip code, simulated rather than tabulated.
//
// The lab this replaces tracked three classical bits and a lookup table, so the
// logical state could only ever be 0 or 1. That removes the entire reason
// quantum error correction is hard: the interesting claim is that a *superposition*
// survives — the syndrome reveals where the error was without revealing, or
// disturbing, the amplitudes it is protecting.
//
// Register: q0–q2 carry the encoded logical qubit, q3 and q4 are syndrome
// ancillas. Both parity checks are extracted onto the ancillas with CNOTs and
// measured there, so the data qubits are never measured.

import { runLocalSimulation, toCircuit } from './lessonCircuit.js'
import { simulate } from './simulator.js'

export const DATA_QUBITS = [0, 1, 2]
const ANCILLA_A = 3
const ANCILLA_B = 4
const TOTAL = 5

/** Prepare cos(θ/2)|0⟩ + sin(θ/2)|1⟩ on q0, then spread it across three qubits. */
export function encodeOps(theta) {
  return [
    { gate: 'RY', target: 0, angle: theta, label: 'Ry(θ)' },
    { gate: 'CNOT', control: 0, target: 1 },
    { gate: 'CNOT', control: 0, target: 2 },
  ]
}

/** An X or Z error on one data qubit, or nothing at all. */
export function errorOps(errorQubit, errorType) {
  if (errorQubit === null || errorType === 'none') return []
  return [{ gate: errorType === 'phase' ? 'Z' : 'X', target: errorQubit, label: errorType === 'phase' ? 'Z' : 'X' }]
}

/**
 * Z0Z1 onto one ancilla, Z1Z2 onto the other. Four CNOTs, no measurement of the
 * data — that is the whole trick, and it is why the encoded superposition
 * survives the diagnosis.
 */
export function syndromeOps() {
  return [
    { gate: 'CNOT', control: 0, target: ANCILLA_A },
    { gate: 'CNOT', control: 1, target: ANCILLA_A },
    { gate: 'CNOT', control: 1, target: ANCILLA_B },
    { gate: 'CNOT', control: 2, target: ANCILLA_B },
    { gate: 'MEASURE', target: ANCILLA_A },
    { gate: 'MEASURE', target: ANCILLA_B },
  ]
}

/** Which data qubit a syndrome pair accuses. Null means "no error seen". */
export function locate(s1, s2) {
  if (s1 === 1 && s2 === 0) return 0
  if (s1 === 1 && s2 === 1) return 1
  if (s1 === 0 && s2 === 1) return 2
  return null
}

/** The full circuit, for display. */
export function fullCircuit(theta, errorQubit, errorType) {
  return [...encodeOps(theta), ...errorOps(errorQubit, errorType), ...syndromeOps()]
}

/**
 * Run encode → error → syndrome, then apply the correction the syndrome names
 * and decode. Returns the syndrome, the qubit it accused, and the fidelity of
 * the recovered logical state against the one that went in.
 *
 * Fidelity is computed against the encoded target state rather than a decoded
 * single qubit, which keeps the whole three-qubit amplitude structure in play.
 */
export function runCode(theta, errorQubit, errorType, rng = Math.random) {
  const run = simulate(toCircuit(fullCircuit(theta, errorQubit, errorType), { minQubits: TOTAL }), { rng })
  const outcomes = new Map(run.measurements.map(m => [m.qubit, m.outcome]))
  const s1 = outcomes.get(ANCILLA_A) ?? 0
  const s2 = outcomes.get(ANCILLA_B) ?? 0
  const accused = locate(s1, s2)

  // Apply the correction, then compare against a clean encode.
  const corrected = simulate(
    toCircuit([
      ...fullCircuit(theta, errorQubit, errorType),
      ...(accused === null ? [] : [{ gate: 'X', target: accused }]),
    ], { minQubits: TOTAL }),
    { rng: () => (s1 ? 0.999 : 0.001) },
  )

  const ideal = simulate(toCircuit(encodeOps(theta), { minQubits: TOTAL }))

  // Overlap over the data register only; the ancillas have collapsed to
  // |s1 s2> and carry no logical information.
  let re = 0
  let im = 0
  for (let i = 0; i < corrected.statevector.length; i += 1) {
    const ancillaBits = ((i >> ANCILLA_A) & 1) | (((i >> ANCILLA_B) & 1) << 1)
    if (ancillaBits !== (s1 | (s2 << 1))) continue
    const a = ideal.statevector[i & 0b111]
    const b = corrected.statevector[i]
    re += a.re * b.re + a.im * b.im
    im += a.re * b.im - a.im * b.re
  }

  return { s1, s2, accused, fidelity: re * re + im * im }
}

/** Per-qubit measurement odds, so the lab can show that the data is still superposed. */
export function dataProbabilities(theta, errorQubit, errorType) {
  const result = runLocalSimulation(
    [...encodeOps(theta), ...errorOps(errorQubit, errorType)],
    { shots: 1, minQubits: 3 },
  )
  return result?.result?.probabilities || {}
}
