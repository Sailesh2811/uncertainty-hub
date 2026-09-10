/**
 * Chapter 12's arithmetic: amplitude amplification, from three directions.
 *
 * The chapter makes the same claim in three languages and asks the reader to
 * check that they agree, so this module has to speak all three:
 *
 *  - As amplitudes. A list of N numbers, one per candidate, with the oracle
 *    flipping one sign and the diffusion reflecting every entry about the
 *    mean. For one marked item that is lib/quantum/grover.js, which the lesson
 *    lab at the foot of the page already runs. The chapter imports it rather
 *    than restating it, so the figures and the lab cannot drift apart.
 *  - As geometry. Two reflections in a plane, composing into a rotation by a
 *    fixed angle. That is `angleOf` and `successAfter`, and it is where the
 *    square root and the over-rotation both come from.
 *  - As a circuit. Real gates on a real register, run through the project's own
 *    statevector engine by way of registerMath.js. That is `groverStages`.
 *
 * The test checks the three against each other rather than against hand-copied
 * constants, which is the only reason a reader should believe the pictures.
 *
 * One wrinkle, stated once and then ignorable. The usual gate construction of
 * the diffusion step, H X (multi-controlled Z) X H, does not implement
 * D = 2|s><s| - I. It implements -D. The oracle is exact, so the circuit state
 * after k iterations is (-1)^k times the amplitude picture's state. No
 * measurement and no later gate can see a global sign, so nothing physical
 * changes, and `fixGlobalSign` removes it before any figure draws a signed bar.
 * Without that, a reader stepping the circuit figure at k = 1 would see every
 * bar upside down against Fig. 3 and reasonably conclude one of them is wrong.
 */

import { groverTimeline, optimalIterations, successCurve } from '../../../lib/quantum/grover.js'

export { groverTimeline, optimalIterations, successCurve }

/* ── The geometry ───────────────────────────────────────── */

/**
 * Half the rotation angle: sin(theta) = root(M/N).
 *
 * The starting superposition sits theta away from the "no solution" axis, and
 * one full iteration turns it by 2 theta. So after k iterations the state is at
 * (2k + 1) theta, which is the only formula this chapter really needs.
 */
export function angleOf(n, marked = 1) {
  const N = 2 ** n
  return Math.asin(Math.sqrt(marked / N))
}

/** Probability that a measurement after k iterations returns a marked item. */
export function successAfter(n, k, marked = 1) {
  return Math.sin((2 * k + 1) * angleOf(n, marked)) ** 2
}

/**
 * The iteration count that gets closest to a right angle.
 *
 * Solving (2k + 1) theta = pi/2 gives a real number, and only whole iterations
 * exist, so the best whole count is that number rounded. lib/quantum/grover.js
 * quotes the familiar floor((pi/4) root N) instead; the two agree over every
 * size this course can simulate, which the test pins, and this form also
 * handles several marked items.
 */
export function bestIterations(n, marked = 1) {
  const k = Math.PI / (4 * angleOf(n, marked)) - 0.5
  return Math.max(0, Math.round(k))
}

/** Success at the best whole iteration count, which is rarely exactly 1. */
export const bestSuccess = (n, marked = 1) =>
  successAfter(n, bestIterations(n, marked), marked)

/** Sizes where the rotation lands exactly on the answer, so success is certain. */
export const isExact = (n, marked = 1, tol = 1e-9) =>
  Math.abs(bestSuccess(n, marked) - 1) < tol

/* ── The amplitudes ─────────────────────────────────────── */

/** The mean of a list, which is the line the diffusion step reflects about. */
export const meanOf = (xs) => xs.reduce((t, x) => t + x, 0) / xs.length

/**
 * The amplitude picture for any set of marked items.
 *
 * lib/quantum/grover.js covers one marked item and is used verbatim for that
 * case. Part 08 needs several, so the two steps are written out here as well,
 * in the same order and with the same names.
 */
export function amplitudeSteps(n, targets, iterations) {
  const N = 2 ** n
  const marks = new Set(targets)
  let amps = Array.from({ length: N }, () => 1 / Math.sqrt(N))
  const out = [{ kind: 'superposition', iteration: 0, amplitudes: amps, mean: amps[0] }]

  for (let k = 1; k <= iterations; k += 1) {
    amps = amps.map((a, i) => (marks.has(i) ? -a : a))
    out.push({ kind: 'oracle', iteration: k, amplitudes: amps, mean: meanOf(amps) })

    const mean = meanOf(amps)
    amps = amps.map((a) => 2 * mean - a)
    out.push({ kind: 'diffusion', iteration: k, amplitudes: amps, mean })
  }
  return out
}

/** Total probability sitting on the marked items in one step of the above. */
export const markedProbability = (amplitudes, targets) =>
  targets.reduce((t, i) => t + amplitudes[i] ** 2, 0)

/* ── The circuit ────────────────────────────────────────── */

/**
 * The oracle, as gates: a multi-controlled Z with X gates around whichever
 * wires the marked string has a 0 on.
 *
 * This is the honest construction. It flips the sign of exactly one basis state
 * and nothing else, and it makes plain that a real oracle is built from the
 * problem rather than looked up in a table.
 *
 * Bit order is the engine's: qubit q is bit q of the index, so bit q of the
 * target integer says whether wire q needs an X around the controlled Z.
 */
function markGates(n, target) {
  const flips = []
  for (let q = 0; q < n; q += 1) if (!((target >> q) & 1)) flips.push(['X', q])
  const controls = Array.from({ length: n - 1 }, (_, q) => q)
  return [...flips, ['CZ', n - 1, controls], ...flips]
}

/** The diffusion step, as gates: the same controlled Z, wrapped in H and X. */
function diffuseGates(n) {
  const hs = Array.from({ length: n }, (_, q) => ['H', q])
  const xs = Array.from({ length: n }, (_, q) => ['X', q])
  const controls = Array.from({ length: n - 1 }, (_, q) => q)
  return [...hs, ...xs, ['CZ', n - 1, controls], ...xs, ...hs]
}

/** The stages of the circuit, each with a name and its own gate list. */
export function groverStages(n, target, iterations) {
  const stages = [{
    kind: 'superposition',
    iteration: 0,
    label: 'Hadamards',
    steps: Array.from({ length: n }, (_, q) => ['H', q]),
  }]
  for (let k = 1; k <= iterations; k += 1) {
    stages.push({ kind: 'oracle', iteration: k, label: `Oracle ${k}`, steps: markGates(n, target) })
    stages.push({ kind: 'diffusion', iteration: k, label: `Diffusion ${k}`, steps: diffuseGates(n) })
  }
  return stages
}

/** Every gate of the whole run, flattened. */
export const groverProgram = (n, target, iterations) =>
  groverStages(n, target, iterations).flatMap((s) => s.steps)

/** The gates up to and including stage `index`. */
export const stepsThrough = (stages, index) =>
  stages.slice(0, index + 1).flatMap((s) => s.steps)

/**
 * Remove the global sign the diffusion construction introduces.
 *
 * Grover keeps the register real and keeps most of the amplitude positive, so
 * "make the amplitudes sum to something positive" recovers the picture Fig. 3
 * draws. It is a global phase, so this is a change of description, not of state.
 */
export function fixGlobalSign(statevector) {
  const total = statevector.reduce((t, a) => t + a.re, 0)
  const s = total < 0 ? -1 : 1
  return statevector.map((a) => ({ re: s * a.re, im: s * a.im }))
}

/** Gates in one iteration, counted the way the figure shows them. */
export function gatesPerIteration(n, target = 2 ** n - 1) {
  const oracle = markGates(n, target).length
  const diffusion = diffuseGates(n).length
  return { oracle, diffusion, total: oracle + diffusion }
}

/* ── The cost, classically and quantumly ────────────────── */

/** Worst case classical queries: every candidate but the last can come back no. */
export const classicalWorst = (N, marked = 1) => N - marked + 1

/** Average classical queries when a marked item is equally likely anywhere. */
export const classicalAverage = (N, marked = 1) => (N + 1) / (marked + 1)

/**
 * A count written the way a person would say it.
 *
 * The scaling figure runs to 2^128, which no reader can compare to 2^64 when
 * both are printed in full, and which loses precision as a plain integer long
 * before that. Anything past a million is quoted as a power of two.
 */
export function humanCount(x) {
  if (!Number.isFinite(x)) return 'more than a computer can count'
  if (x < 1e6) return Math.round(x).toLocaleString('en-US')
  return `about 2^${Math.log2(x).toFixed(0)}`
}

/**
 * One row of the scaling table, in bits rather than in counts.
 *
 * A search space of 2^bits costs about 2^(bits-1) classical queries and about
 * (pi/4) 2^(bits/2) quantum ones. Working in the exponent is what lets the
 * figure quote key search at 128 bits without every entry becoming Infinity.
 */
export function scalingRow(bits, marked = 1) {
  const classicalBits = bits - Math.log2(marked + 1)
  const quantumBits = (bits - Math.log2(marked)) / 2
  return {
    bits,
    classicalBits,
    quantumBits,
    classical: 2 ** classicalBits,
    quantum: (Math.PI / 4) * 2 ** quantumBits,
  }
}
