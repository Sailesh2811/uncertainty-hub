// The numbers behind Q-Path units 3 to 5 and the tracks: n qubits with real
// amplitudes, n up to 4 (16 bars), kept apart from the widgets so a test
// can hold them.
//
// A state is 2^n real numbers, one per pattern, in the order patternsN(n)
// gives: the pattern string reads the first qubit first, and its index is
// parseInt(pattern, 2), exactly as lib/qpathTwoQubits.js does for n = 2
// (the test holds the two equal). Real amplitudes are exact for everything
// these chapters do: H, X, Z, a turn (RY), CNOT, a sign flip (an oracle),
// the reflection about the mean (Grover's diffusion) and measurement all
// keep a real state real.

import { bitPatterns, normalize } from './qpathQubit'

const RAD = Math.PI / 180
const R2 = Math.SQRT1_2

export const MAX_QUBITS = 4

/** Every pattern of n qubits, first qubit first: '000', '001', ... */
export function patternsN(n) {
  return bitPatterns(n)
}

export function qubitsOf(state) {
  return Math.round(Math.log2(state.length))
}

/** The state with every qubit at |0>. */
export function zerosN(n) {
  const s = new Array(2 ** n).fill(0)
  s[0] = 1
  return s
}

/** The state that is one pattern for certain. */
export function basisN(n, pattern) {
  const s = new Array(2 ** n).fill(0)
  s[parseInt(pattern, 2)] = 1
  return s
}

/** Every pattern equally likely with a plus sign: H on every qubit of |0...0>. */
export function uniformN(n) {
  const a = 1 / Math.sqrt(2 ** n)
  return new Array(2 ** n).fill(a)
}

/** The bit of qubit `which` (0 is the first, leftmost) in pattern index i. */
export function bitOfN(index, which, n) {
  return (index >> (n - 1 - which)) & 1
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

/** A one-qubit gate { kind, on, theta? } on qubit `on`, the others untouched. */
export function applyGateN(state, gate) {
  const n = qubitsOf(state)
  const which = gate.on ?? 0
  const m = matrix(gate)
  const stride = 1 << (n - 1 - which)
  const out = state.slice()
  for (let i = 0; i < state.length; i++) {
    if (i & stride) continue
    const j = i | stride
    out[i] = m[0][0] * state[i] + m[0][1] * state[j]
    out[j] = m[1][0] * state[i] + m[1][1] * state[j]
  }
  return out
}

/** CNOT: flip `target` in every pattern where `control` reads 1. */
export function cnotN(state, control, target) {
  const n = qubitsOf(state)
  const c = 1 << (n - 1 - control)
  const t = 1 << (n - 1 - target)
  const out = state.slice()
  for (let i = 0; i < state.length; i++) {
    if (i & c && !(i & t)) {
      out[i] = state[i | t]
      out[i | t] = state[i]
    }
  }
  return out
}

/**
 * A gate on n qubits is { kind, on } for X, Z, H, RY on one qubit, or
 * { kind: 'CNOT', control, target }. One rule, so a program is a list.
 */
export function applyGateM(state, gate) {
  if (gate.kind === 'CNOT') return cnotN(state, gate.control ?? 0, gate.target ?? (gate.control ?? 0) + 1)
  return applyGateN(state, gate)
}

/** Every state a program visits, the start first and the final state last. */
export function runProgramN(start, gates) {
  const path = [start.slice()]
  for (const g of gates) path.push(applyGateM(path[path.length - 1], g))
  return path
}

/** The chances, the squares. */
export function probsN(state) {
  return state.map((x) => x * x)
}

/** The chances keyed by pattern string. */
export function probsByPattern(state) {
  const n = qubitsOf(state)
  const out = {}
  patternsN(n).forEach((p, i) => {
    out[p] = state[i] * state[i]
  })
  return out
}

/** Chance of reading `bit` on qubit `which`. */
export function probOfN(state, which, bit) {
  const n = qubitsOf(state)
  let p = 0
  for (let i = 0; i < state.length; i++) if (bitOfN(i, which, n) === bit) p += state[i] * state[i]
  return p
}

/** Measure every qubit: a pattern, and the state afterwards (that pattern alone). */
export function measureAllN(state, random = Math.random) {
  const n = qubitsOf(state)
  const p = probsN(state)
  let r = random()
  let index = state.length - 1
  for (let i = 0; i < p.length; i++) {
    if (r < p[i]) {
      index = i
      break
    }
    r -= p[i]
  }
  const after = new Array(state.length).fill(0)
  after[index] = 1
  return { index, pattern: patternsN(n)[index], after }
}

/** Measure one qubit only: its answer, and the state of all of them afterwards. */
export function measureOneN(state, which, random = Math.random) {
  const n = qubitsOf(state)
  const p0 = probOfN(state, which, 0)
  const outcome = random() < p0 ? 0 : 1
  const kept = state.map((x, i) => (bitOfN(i, which, n) === outcome ? x : 0))
  const norm = Math.sqrt(kept.reduce((s, x) => s + x * x, 0)) || 1
  return { outcome, after: kept.map((x) => x / norm) }
}

/** Count the patterns from `shots` fresh copies, keyed by pattern string. */
export function sampleN(state, shots, random = Math.random) {
  const n = qubitsOf(state)
  const counts = {}
  for (const p of patternsN(n)) counts[p] = 0
  for (let i = 0; i < shots; i++) counts[measureAllN(state, random).pattern]++
  return counts
}

/**
 * The oracle of unit 4: flip the sign of the bars named in `patterns`. A
 * sign is invisible to a measurement, which is the point of the step that
 * introduces it; it only counts once bars are added together.
 */
export function signFlip(state, patterns) {
  const flip = new Set(patterns.map((p) => (typeof p === 'number' ? p : parseInt(p, 2))))
  return state.map((x, i) => (flip.has(i) ? -x : x))
}

/** Reflect every bar about the average of all of them (Grover's diffusion). */
export function diffusion(state) {
  const mean = state.reduce((s, x) => s + x, 0) / state.length
  return state.map((x) => 2 * mean - x)
}

/** The average of the bars, drawn as a line by the diffusion figure. */
export function meanOf(state) {
  return state.reduce((s, x) => s + x, 0) / state.length
}

/** One Grover round: mark, then reflect. */
export function groverRound(state, marked) {
  return diffusion(signFlip(state, marked))
}

/** The chance of the marked pattern after k rounds on n qubits from the even spread. */
export function groverChance(n, marked, rounds) {
  let s = uniformN(n)
  for (let k = 0; k < rounds; k++) s = groverRound(s, [marked])
  return probsN(s)[typeof marked === 'number' ? marked : parseInt(marked, 2)]
}

/** The number of rounds that peaks: about pi/4 times the square root of the list. */
export function bestRounds(n) {
  return Math.max(1, Math.round((Math.PI / 4) * Math.sqrt(2 ** n) - 0.5))
}

/** The classical majority of a list of bits. */
export function majorityVote(bits) {
  const ones = bits.reduce((s, b) => s + b, 0)
  return ones * 2 > bits.length ? 1 : 0
}

/** Two states name the same thing (a global sign is nothing). */
export function sameStateN(a, b, tolerance = 1e-6) {
  if (a.length !== b.length) return false
  const same = a.every((x, i) => Math.abs(x - b[i]) <= tolerance)
  const flipped = a.every((x, i) => Math.abs(x + b[i]) <= tolerance)
  return same || flipped
}

/** The state of n separate arrows, one angle (degrees) each. */
export function productN(angles) {
  let s = [1]
  for (const a of angles) {
    const c = Math.cos(normalize(a) * RAD)
    const d = Math.sin(normalize(a) * RAD)
    const next = []
    for (const x of s) next.push(x * c, x * d)
    s = next
  }
  return s
}

/**
 * The arrow one qubit is left as when the state is a product on it: the
 * angle in (-90, 90] whose shadows match, or null when the qubit is
 * entangled with the rest.
 */
export function arrowOf(state, which, tolerance = 1e-6) {
  const n = qubitsOf(state)
  const stride = 1 << (n - 1 - which)
  let angle = null
  for (let i = 0; i < state.length; i++) {
    if (i & stride) continue
    const a = state[i]
    const b = state[i | stride]
    if (Math.hypot(a, b) < tolerance) continue
    const phi = normalize(Math.atan2(b, a) / RAD)
    if (angle === null) angle = phi
    else {
      const d = Math.abs(phi - angle)
      if (d > 1e-4 && Math.abs(d - 180) > 1e-4) return null
    }
  }
  return angle
}
