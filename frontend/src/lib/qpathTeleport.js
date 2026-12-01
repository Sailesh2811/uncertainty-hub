// The numbers behind Q-Path chapter 13, teleportation, on lib/qpathMany.js
// with three qubits: qubit 0 is the arrow Alice wants to send, qubits 1 and
// 2 are the agreeing pair, Alice holding 1 and Bob holding 2.
//
// Real amplitudes are exact here: the sent arrow is a real state, the pair
// is real, and the two fixes Bob may need (X and Z) keep a real state real.
// The protocol: CNOT from 0 to 1, H on 0, measure 0 and 1 (two ordinary
// bits), then Bob applies X if the second bit is 1 and Z if the first is.

import { sameArrow } from './qpathQubit'
import { applyGateN, arrowOf, cnotN, measureOneN, productN, runProgramN } from './qpathMany'

const H0 = { kind: 'H', on: 0 }
const CNOT_01 = { kind: 'CNOT', control: 0, target: 1 }
const CNOT_12 = { kind: 'CNOT', control: 1, target: 2 }
const H1 = { kind: 'H', on: 1 }

/** The start: the arrow at `phi` on qubit 0, qubits 1 and 2 at |0>. */
export function startState(phi) {
  return productN([phi, 0, 0])
}

/** The agreeing pair made between qubits 1 and 2 (H on 1, CNOT 1 to 2). */
export function makePair(state) {
  return runProgramN(state, [H1, CNOT_12]).at(-1)
}

/** Alice's two gates: CNOT from the arrow onto her half of the pair, then H on the arrow. */
export function entangleMessage(state) {
  return runProgramN(state, [CNOT_01, H0]).at(-1)
}

/** The whole state just before Alice measures, from the arrow at phi. */
export function beforeMeasure(phi) {
  return entangleMessage(makePair(startState(phi)))
}

/** Bob's fix for a pair of bits: X when the second bit is 1, Z when the first is. */
export function fixFor(bits) {
  const gates = []
  if (bits[1] === 1) gates.push({ kind: 'X', on: 2 })
  if (bits[0] === 1) gates.push({ kind: 'Z', on: 2 })
  return gates
}

export function applyFix(state, bits) {
  return runProgramN(state, fixFor(bits)).at(-1)
}

/**
 * One teleport of the arrow at `phi`: Alice's two bits, Bob's arrow before
 * and after the fix, and whether the fixed arrow is the one sent.
 */
export function teleportOnce(phi, random = Math.random) {
  const pre = beforeMeasure(phi)
  const m0 = measureOneN(pre, 0, random)
  const m1 = measureOneN(m0.after, 1, random)
  const bits = [m0.outcome, m1.outcome]
  const bobRaw = arrowOf(m1.after, 2)
  const fixed = applyFix(m1.after, bits)
  const bobFixed = arrowOf(fixed, 2)
  return { bits, bobRaw, bobFixed, matches: bobFixed !== null && sameArrow(bobFixed, phi), afterMeasure: m1.after, afterFix: fixed }
}

/** Bob's raw arrow for each of the four bit pairs, without any randomness. */
export function branchFor(phi, bits) {
  const pre = beforeMeasure(phi)
  const n = 3
  const kept = pre.map((x, i) => (((i >> (n - 1)) & 1) === bits[0] && ((i >> (n - 2)) & 1) === bits[1] ? x : 0))
  const norm = Math.sqrt(kept.reduce((s, x) => s + x * x, 0)) || 1
  const state = kept.map((x) => x / norm)
  return { state, bobRaw: arrowOf(state, 2), bobFixed: arrowOf(applyFix(state, bits), 2) }
}

export const BITS = [[0, 0], [0, 1], [1, 0], [1, 1]]

export { applyGateN, cnotN }
