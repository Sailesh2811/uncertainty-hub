// The numbers behind Q-Path chapters 4 and 5: two qubits with real
// amplitudes, kept apart from the widgets so a test can hold them.
//
// A two-qubit state is four real numbers, one per pattern, in the order
// PATTERNS gives: index 2 * (first bit) + (second bit), so the pattern string
// reads first qubit then second, left to right, the way a beginner reads two
// switches. The chance of a pattern is its number squared and the four
// squares add to one. Real amplitudes are exact for everything these
// chapters do (X, Z, H, a turn, CNOT and measurement all keep a real state
// real); the recap of chapter 1 says what that leaves out.

import { normalize } from './qpathQubit'

export const PATTERNS = ['00', '01', '10', '11']
const RAD = Math.PI / 180
const R2 = Math.SQRT1_2

/** The state of two separate arrows: every amplitude is a product. */
export function product(phi1, phi2) {
  const a1 = Math.cos(phi1 * RAD)
  const b1 = Math.sin(phi1 * RAD)
  const a2 = Math.cos(phi2 * RAD)
  const b2 = Math.sin(phi2 * RAD)
  return [a1 * a2, a1 * b2, b1 * a2, b1 * b2]
}

export const ZERO_ZERO = Object.freeze([1, 0, 0, 0])

/** The four chances, the squares. */
export function probs(state) {
  return state.map((x) => x * x)
}

/** Chance of reading `bit` on qubit `which` (0 first, 1 second). */
export function probOf(state, which, bit) {
  let p = 0
  for (let i = 0; i < 4; i++) if (bitOf(i, which) === bit) p += state[i] * state[i]
  return p
}

export function bitOf(index, which) {
  return which === 0 ? index >> 1 : index & 1
}

function matrix(gate) {
  switch (gate.kind) {
    case 'X':
      return [[0, 1], [1, 0]]
    case 'Z':
      return [[1, 0], [0, -1]]
    case 'H':
      return [[R2, R2], [R2, -R2]]
    case 'RY': {
      const c = Math.cos((gate.theta ?? 0) * RAD)
      const s = Math.sin((gate.theta ?? 0) * RAD)
      return [[c, -s], [s, c]]
    }
    default:
      throw new Error(`Unknown gate ${gate.kind}`)
  }
}

/** A one-qubit gate on qubit `which`, the other qubit untouched. */
export function applyOn(state, which, gate) {
  const m = matrix(gate)
  const out = state.slice()
  const stride = which === 0 ? 2 : 1
  const firsts = which === 0 ? [0, 1] : [0, 2]
  for (const i of firsts) {
    const j = i + stride
    out[i] = m[0][0] * state[i] + m[0][1] * state[j]
    out[j] = m[1][0] * state[i] + m[1][1] * state[j]
  }
  return out
}

/** CNOT: flip the other qubit when the control reads 1. */
export function cnot(state, control = 0) {
  const out = state.slice()
  const a = control === 0 ? 2 : 1 // the index with control 1 and target 0
  const b = 3 // control 1 and target 1
  out[a] = state[b]
  out[b] = state[a]
  return out
}

/**
 * A gate on two qubits is { kind, on } for X, Z, H, RY on one qubit, or
 * { kind: 'CNOT', control, target }. One rule, so a program is a list.
 */
export function applyGate2(state, gate) {
  if (gate.kind === 'CNOT') return cnot(state, gate.control ?? 0)
  return applyOn(state, gate.on ?? 0, gate)
}

export function runProgram2(start, gates) {
  const path = [start.slice()]
  for (const g of gates) path.push(applyGate2(path[path.length - 1], g))
  return path
}

/** Measure both: a pattern, and the state afterwards (that pattern alone). */
export function measureAll(state, random = Math.random) {
  const p = probs(state)
  let r = random()
  let index = 3
  for (let i = 0; i < 4; i++) {
    if (r < p[i]) {
      index = i
      break
    }
    r -= p[i]
  }
  const after = [0, 0, 0, 0]
  after[index] = 1
  return { index, pattern: PATTERNS[index], after }
}

/** Measure one qubit only: its answer, and the state of both afterwards. */
export function measureOne(state, which, random = Math.random) {
  const p0 = probOf(state, which, 0)
  const outcome = random() < p0 ? 0 : 1
  const kept = state.map((x, i) => (bitOf(i, which) === outcome ? x : 0))
  const norm = Math.sqrt(kept.reduce((s, x) => s + x * x, 0)) || 1
  return { outcome, after: kept.map((x) => x / norm) }
}

/** Count the patterns from `shots` fresh copies. */
export function sampleAll(state, shots, random = Math.random) {
  const counts = { '00': 0, '01': 0, '10': 0, '11': 0 }
  for (let i = 0; i < shots; i++) counts[measureAll(state, random).pattern]++
  return counts
}

/** The state 00 and 11 in equal measure: H on the first qubit, then CNOT. */
export const BELL = Object.freeze(runProgram2(ZERO_ZERO, [{ kind: 'H', on: 0 }, { kind: 'CNOT' }]).at(-1))

/**
 * Can this state be two separate arrows? A product has a00 * a11 equal to
 * a01 * a10; nothing else does. This is the fact chapter 5 is built on.
 */
export function isProduct(state, tolerance = 1e-6) {
  return Math.abs(state[0] * state[3] - state[1] * state[2]) <= tolerance
}

/** The two arrows a product state is made of, or null. */
export function factor(state) {
  if (!isProduct(state)) return null
  const p1 = probOf(state, 0, 1)
  const p2 = probOf(state, 1, 1)
  const phi1 = Math.atan2(Math.sqrt(p1), Math.sqrt(1 - p1)) / RAD
  const phi2 = Math.atan2(Math.sqrt(p2), Math.sqrt(1 - p2)) / RAD
  // The signs: pick the representative whose products match the state.
  for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
    const cand = product(normalize(s1 * phi1), normalize(s2 * phi2))
    const ok = cand.every((x, i) => Math.abs(x - state[i]) < 1e-6) || cand.every((x, i) => Math.abs(x + state[i]) < 1e-6)
    if (ok) return [normalize(s1 * phi1), normalize(s2 * phi2)]
  }
  return [normalize(phi1), normalize(phi2)]
}

/** Two states name the same thing (a global sign is nothing). */
export function sameState(a, b, tolerance = 1e-6) {
  const same = a.every((x, i) => Math.abs(x - b[i]) <= tolerance)
  const flipped = a.every((x, i) => Math.abs(x + b[i]) <= tolerance)
  return same || flipped
}
