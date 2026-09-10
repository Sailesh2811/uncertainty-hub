// Target states to build, and how a circuit is scored against one.
//
// The sandbox is open-ended, which makes it easy to place gates and hard to
// know whether you understood anything. A challenge gives the composer a
// right answer without giving away how to reach it.
//
// Targets are written as explicit amplitudes rather than as reference circuits
// on purpose: a reference circuit *is* the solution, and shipping it in the
// data is one devtools glance from spoiling every challenge.

import { simulate } from './simulator.js'
import { circuitStats } from './analysis.js'

const R2 = Math.SQRT1_2
const R3 = 1 / Math.sqrt(3)
const HALF = 0.5

// A state counts as reached at this fidelity. Not 1: a rotation entered as
// 0.5π is exact, but a solution assembled from several rotations can land a
// few ulps out, and failing someone for floating-point noise teaches nothing.
export const PASS_FIDELITY = 0.999

/** target: label -> [real, imag]. Amplitudes must describe a normalised state. */
export const CHALLENGES = [
  {
    id: 'excite',
    name: 'Flip a qubit',
    level: 'Warm-up',
    numQubits: 1,
    par: 1,
    brief: 'Take |0⟩ to |1⟩.',
    target: { 1: [1, 0] },
  },
  {
    id: 'superpose',
    name: 'Equal superposition',
    level: 'Warm-up',
    numQubits: 1,
    par: 1,
    brief: 'Put one qubit in an equal superposition, with both amplitudes positive.',
    target: { 0: [R2, 0], 1: [R2, 0] },
  },
  {
    id: 'minus',
    name: 'The other superposition',
    level: 'Warm-up',
    numQubits: 1,
    par: 2,
    brief: 'Reach |−⟩ — equal weights, but the |1⟩ amplitude negative. '
      + 'Probabilities alone cannot tell it from |+⟩; the Q-sphere can.',
    target: { 0: [R2, 0], 1: [-R2, 0] },
  },
  {
    id: 'i-state',
    name: 'A quarter turn',
    level: 'Warm-up',
    numQubits: 1,
    par: 2,
    brief: 'Reach |i⟩ = (|0⟩ + i|1⟩)/√2 — the +y pole of the Bloch sphere.',
    target: { 0: [R2, 0], 1: [0, R2] },
  },
  {
    id: 'bell',
    name: 'Bell pair',
    level: 'Entanglement',
    numQubits: 2,
    par: 2,
    brief: 'Build (|00⟩ + |11⟩)/√2 — measuring one qubit decides the other.',
    target: { '00': [R2, 0], 11: [R2, 0] },
  },
  {
    id: 'psi-plus',
    name: 'Anti-correlated pair',
    level: 'Entanglement',
    numQubits: 2,
    par: 3,
    brief: 'Build (|01⟩ + |10⟩)/√2 — still maximally entangled, but the two '
      + 'qubits now always disagree.',
    target: { '01': [R2, 0], 10: [R2, 0] },
  },
  {
    id: 'ghz',
    name: 'GHZ state',
    level: 'Entanglement',
    numQubits: 3,
    par: 3,
    brief: 'Extend the Bell idea to three qubits: (|000⟩ + |111⟩)/√2.',
    target: { '000': [R2, 0], 111: [R2, 0] },
  },
  {
    id: 'uniform',
    name: 'Every state at once',
    level: 'Entanglement',
    numQubits: 3,
    par: 3,
    brief: 'All eight basis states with equal positive amplitude — the starting '
      + 'point of almost every quantum algorithm.',
    target: Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => [i.toString(2).padStart(3, '0'), [Math.sqrt(1 / 8), 0]]),
    ),
  },
  {
    id: 'w-state',
    name: 'W state',
    level: 'Hard',
    numQubits: 3,
    par: 5,
    brief: 'Build (|001⟩ + |010⟩ + |100⟩)/√3 — exactly one excitation, spread '
      + 'evenly. Unlike GHZ it stays entangled when a qubit is lost.',
    target: { '001': [R3, 0], '010': [R3, 0], '100': [R3, 0] },
  },
  {
    id: 'phase-kick',
    name: 'Phase kickback',
    level: 'Hard',
    numQubits: 2,
    par: 4,
    brief: 'Reach (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2 — equal probabilities with a '
      + 'single sign flipped. The probability chart cannot see the difference.',
    target: { '00': [HALF, 0], '01': [HALF, 0], 10: [HALF, 0], 11: [-HALF, 0] },
  },
]

// Labels above are written unquoted where JS allows it, which drops a leading
// zero ("01" is not a valid bare key but 10 is, and both must end up the same
// width). Pad once here so every target is keyed exactly as sim.amplitudes is.
for (const challenge of CHALLENGES) {
  challenge.target = Object.fromEntries(
    Object.entries(challenge.target)
      .map(([label, amp]) => [String(label).padStart(challenge.numQubits, '0'), amp]),
  )
}

/**
 * Score `circuit` against `challenge`.
 *
 * Fidelity is |⟨target|ψ⟩|², which ignores global phase — two circuits that
 * differ only by an overall factor are the same state, and failing one of them
 * would be wrong. Measurement is skipped: a collapsed run is one sample, not
 * the state being asked for, so the unitary part is what gets scored.
 */
export function scoreChallenge(circuit, challenge) {
  const stats = circuitStats(circuit, null)
  const base = {
    fidelity: 0,
    gates: stats.gates,
    par: challenge.par,
    passed: false,
    wrongWidth: circuit.numQubits !== challenge.numQubits,
    measured: stats.measurements > 0,
  }
  if (base.wrongWidth) return base

  const sim = simulate(circuit, { ignoreMeasurement: true })

  // ⟨target|ψ⟩ = Σ conj(target) · ψ
  let re = 0
  let im = 0
  for (const [label, [tr, ti]] of Object.entries(challenge.target)) {
    const a = sim.amplitudes[label]
    if (!a) continue
    re += tr * a.real + ti * a.imag
    im += tr * a.imag - ti * a.real
  }

  const fidelity = re * re + im * im
  return {
    ...base,
    fidelity,
    passed: fidelity >= PASS_FIDELITY,
    underPar: fidelity >= PASS_FIDELITY && stats.gates <= challenge.par,
  }
}

/** A readable ket for the target, for the brief. */
export function targetKet(challenge) {
  // Sorted, not insertion-ordered: an object puts integer-like keys first in
  // numeric order, so a target written { '00': …, 11: … } would otherwise read
  // "|11> + |00>".
  const terms = Object.entries(challenge.target).sort(([a], [b]) => a.localeCompare(b))
  if (terms.length > 4) return `an equal superposition of ${terms.length} basis states`
  return terms
    .map(([label, [tr, ti]], i) => {
      const sign = tr < 0 ? '− ' : (i === 0 ? '' : '+ ')
      const phase = ti !== 0 ? 'i' : ''
      return `${sign}${phase}|${label}⟩`
    })
    .join(' ')
}
