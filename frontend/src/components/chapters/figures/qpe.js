/**
 * Phase estimation, written down once for chapter 11.
 *
 * As with chapter 10, the circuit is not written here. `lib/quantum/
 * phaseEstimation.js` already owns it and the lesson lab at the foot of this
 * chapter already runs it, so this module converts that same gate list into
 * the compact form registerMath.circuitOf takes and adds nothing to it. The
 * chapter test asserts the conversion reproduces the analytic distribution, so
 * a figure may compute from whichever side is cheaper without the two drifting
 * apart.
 *
 * What is here is the arithmetic the figures need and the circuit does not
 * supply.
 *
 * The problem, which is the sentence the chapter opens with:
 *
 *     U|u> = e^(2*pi*i*phi) |u>,  and phi is the number you want.
 *
 * U is unitary, so every eigenvalue sits on the unit circle and is fixed by a
 * single real number phi between 0 and 1. Nothing else about the eigenvalue is
 * unknown. That is why the whole algorithm is about reading one fraction of a
 * turn.
 *
 * The mechanism, which is the sentence part 03 turns into a circuit:
 *
 *     controlled-U with the control in |+> leaves |u> alone and puts
 *     e^(2*pi*i*phi) on the |1> branch of the control.
 *
 * The eigenstate is never changed, which is what lets the same copy be used
 * for every one of the n counting qubits, and the phase that was invisible on
 * |u> becomes a relative phase on a qubit that can be interfered.
 *
 * The readout, which is why chapter 10 came first: after the kickbacks the
 * counting register holds exactly the QFT of the number 2^n * phi, so running
 * the transform backwards turns it into that number written in binary.
 *
 * Bit order is the engine's throughout: qubit q is bit q of the index, the
 * counting register is q0 to q(n-1), and the eigenstate qubit is qn. Read as a
 * binary integer the counting register puts q(n-1) at the front, which is the
 * order `labelOf` prints and the order the swaps at the end of the inverse
 * transform exist to produce.
 */

import { qpeOps, idealProbability, bestEstimate } from '../../../lib/quantum/phaseEstimation.js'
import { inverseQftOps } from '../../../lib/quantum/qft.js'
import { radiansOf } from './fourier.js'
import { circuitOf, run } from './registerMath.js'

export { idealProbability, bestEstimate }

/**
 * One of phaseEstimation.js's operations, in the compact form circuitOf takes.
 *
 * The two formats meet only here. `qpeOps` writes the kickback angles as
 * numbers and the inverse transform writes its angles as "-π/2" style strings,
 * so both spellings have to be accepted; `radiansOf` is chapter 10's and
 * already does that.
 */
function toStep(op) {
  if (op.gate === 'H') return ['H', op.target]
  if (op.gate === 'X') return ['X', op.target]
  if (op.gate === 'SWAP') return ['SWAP', op.targets]
  if (op.gate === 'CP') return ['CP', [op.target], [op.control], radiansOf(op.angle)]
  throw new Error(`qpe.js cannot express ${op.gate}`)
}

/** The whole estimation circuit on n counting qubits, as steps. */
export const qpeSteps = (phi, n) => qpeOps(phi, n, { measure: false }).map(toStep)

/**
 * The circuit with a readable label and a stage on each operation.
 *
 * The stage is what the stepper figure groups by. A reader watching the
 * circuit run needs to know which of the four things is happening, and the
 * gate name alone does not say: an H on a counting qubit is the opening
 * superposition, and an H six gates later is part of the inverse transform.
 */
export function qpeProgram(phi, n) {
  const ops = qpeOps(phi, n, { measure: false })
  const inverseCount = inverseQftOps(n).length
  const firstInverse = ops.length - inverseCount

  return ops.map((op, i) => {
    let stage = 'kick'
    if (i === 0) stage = 'prepare'
    else if (op.gate === 'H' && i <= n) stage = 'spread'
    if (i >= firstInverse) stage = 'decode'

    return {
      i,
      stage,
      step: toStep(op),
      kind: op.gate,
      label: op.label ?? op.gate,
      target: op.gate === 'SWAP' ? op.targets[0] : op.target,
      partner: op.gate === 'SWAP' ? op.targets[1] : op.control,
    }
  })
}

/* ── What the register holds ─────────────────────────────────────────────── */

/** Run the circuit, optionally stopping after `upto` operations. */
export function runQpe(phi, n, upto = Infinity) {
  const steps = qpeSteps(phi, n)
  return run(circuitOf(n + 1, steps.slice(0, upto === Infinity ? steps.length : upto)))
}

/**
 * Probability of each counting-register outcome, tracing out the eigenstate.
 *
 * The eigenstate qubit is qn, so basis index k and index k + 2^n are the same
 * counting outcome with the eigenstate qubit reading 0 and 1. Adding the two
 * probabilities is the marginal. It is worth being explicit that this is a sum
 * of probabilities rather than of amplitudes: the counting register is what is
 * measured, and the eigenstate qubit is simply not looked at.
 */
export function countingProbs(phi, n, upto = Infinity) {
  const result = runQpe(phi, n, upto)
  const size = 2 ** n
  return Array.from({ length: size }, (_, k) => {
    let p = 0
    for (const half of [0, size]) {
      const amp = result.statevector[k + half]
      p += amp.re * amp.re + amp.im * amp.im
    }
    return { k, p }
  })
}

/**
 * The phase each counting qubit is carrying, in turns, before the decode.
 *
 * Read off the simulator's own reduced states rather than computed from phi,
 * because the claim being made is about what the circuit did. Counting qubit j
 * should be sitting on the equator of its Bloch sphere at angle 2*pi*2^j*phi,
 * and the equator is where it has to be: the kickback changes the phase of a
 * qubit in |+> and never its probabilities.
 */
export function kickedPhases(phi, n) {
  const program = qpeProgram(phi, n)
  const afterKicks = program.filter((op) => op.stage !== 'decode').length
  const result = runQpe(phi, n, afterKicks)
  return Array.from({ length: n }, (_, q) => {
    const r = result.reducedStates[q]
    const turns = (Math.atan2(r.y, r.x) / (2 * Math.PI) + 1) % 1
    return { qubit: q, turns, radius: Math.hypot(r.x, r.y), z: r.z }
  })
}

/* ── The arithmetic the circuit does not supply ──────────────────────────── */

/** phi doubled j times and wrapped back into one turn: the angle U^(2^j) writes. */
export const kickTurns = (phi, j) => ((phi * 2 ** j) % 1 + 1) % 1

/** The first n binary digits of phi, as the string "0.1011". */
export function binaryDigits(phi, n) {
  let rest = ((phi % 1) + 1) % 1
  let out = '0.'
  for (let i = 0; i < n; i += 1) {
    rest *= 2
    const digit = rest >= 1 ? 1 : 0
    out += digit
    rest -= digit
  }
  return out
}

/** Is phi exactly k / 2^n for some whole k? Then the register can hold it. */
export const isExact = (phi, n, tol = 1e-9) =>
  Math.abs(phi * 2 ** n - Math.round(phi * 2 ** n)) < tol

/** Probability the register reads the nearest representable value. */
export function successProbability(phi, n) {
  const { k } = bestEstimate(phi, n)
  return idealProbability(phi, k, n)
}

/**
 * Probability of landing on either of the two values that bracket phi.
 *
 * This is the number the standard guarantee is about. It never falls below
 * 8/pi^2, which is a little over 81 percent, whatever phi is and however small
 * n is. Part 08 shows the worst case rather than asserting it.
 */
export function bracketProbability(phi, n) {
  const size = 2 ** n
  const below = Math.floor(phi * size) % size
  const above = (below + 1) % size
  if (isExact(phi, n)) return idealProbability(phi, Math.round(phi * size) % size, n)
  return idealProbability(phi, below, n) + idealProbability(phi, above, n)
}

/** The classic bounds, so a figure can draw them rather than quote them. */
export const NEAREST_BOUND = 4 / Math.PI ** 2
export const BRACKET_BOUND = 8 / Math.PI ** 2

/**
 * Counting qubits needed for n good bits with failure probability at most eps.
 *
 * The standard result: t = n + ceil(log2(2 + 1/(2*eps))). The extra qubits are
 * not extra precision. They are there to pull probability off the tails and
 * onto the peak, which is why the answer depends on eps and not on phi.
 */
export const qubitsFor = (bits, eps) =>
  bits + Math.ceil(Math.log2(2 + 1 / (2 * eps)))

/** How many applications of U the whole circuit performs. */
export const totalApplications = (n) => 2 ** n - 1

/** Gate count of the readout half, which is chapter 10's circuit. */
export const decodeGateCount = (n) => n + (n * (n - 1)) / 2 + Math.floor(n / 2)

/* ── Unitaries a reader already knows, and their phases ──────────────────── */

/**
 * Familiar single qubit gates as eigenvalue problems.
 *
 * Every one of these is diagonal in the computational basis, so |1> is an
 * eigenvector and its phase is the one the algorithm would return. That is not
 * a coincidence being smuggled in: it is why the lesson lab can build
 * controlled-U^(2^j) as a single controlled phase gate, and it is the reason
 * this chapter can show a real circuit at every step instead of a box marked
 * U.
 */
export const KNOWN_GATES = Object.freeze([
  { name: 'Z', phase: 1 / 2, angle: 'pi', bits: 1, note: 'Half a turn. One counting qubit reads it exactly.' },
  { name: 'S', phase: 1 / 4, angle: 'pi/2', bits: 2, note: 'A quarter turn. Two counting qubits read it exactly.' },
  { name: 'T', phase: 1 / 8, angle: 'pi/4', bits: 3, note: 'An eighth of a turn. Three counting qubits read it exactly.' },
  { name: 'P(2pi/3)', phase: 1 / 3, angle: '2pi/3', bits: null, note: 'A third of a turn, which no register can hold exactly.' },
  { name: 'I', phase: 0, angle: '0', bits: 1, note: 'No turn at all. Every register reads 0.' },
])
