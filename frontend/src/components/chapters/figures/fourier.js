/**
 * The Quantum Fourier Transform, written down once for chapter 10.
 *
 * The circuit itself is not written here. `lib/quantum/qft.js` already owns it
 * and the lesson lab already runs it, so this module converts that same gate
 * list into the compact form registerMath.circuitOf takes and adds nothing.
 * Two spellings of one circuit is exactly the drift the shared modules in this
 * folder exist to prevent, and the chapter test asserts the conversion agrees
 * with the analytic transform on every input.
 *
 * What is here is the arithmetic the figures need and the circuit does not
 * supply.
 *
 * The analytic transform, which is the definition the chapter opens with:
 *
 *     QFT|x> = (1 / sqrt(N)) * sum over k of e^(2*pi*i*x*k/N) |k>
 *
 * Every output amplitude has the same magnitude. All of the information is in
 * the phases, and they wind around exactly x times across the register. That
 * is the one sentence the whole chapter is trying to make felt, so the figures
 * read phases rather than probabilities almost everywhere.
 *
 * The product form, which is what makes the circuit possible:
 *
 *     QFT|x> = tensor over j of ( |0> + e^(2*pi*i*x/2^j) |1> ) / sqrt(2)
 *
 * A sum over 2^n terms that factors into n independent one qubit states. No
 * entanglement is produced at all, which is why n Hadamards and some phase
 * rotations are enough and why the cost is quadratic rather than exponential.
 *
 * Bit order is the engine's, as everywhere in the intermediate track: qubit q
 * is bit q of the index. `qft.js` processes the most significant qubit first
 * and swaps at the end, so the register reads as an ordinary binary integer.
 */

import { qftOps, prepareBasisState, qftGateCount } from '../../../lib/quantum/qft.js'

export { qftGateCount }

/** Radians from the "π/2" style angle strings qft.js writes. */
export function radiansOf(angle) {
  if (typeof angle === 'number') return angle
  const negative = angle.trim().startsWith('-')
  const body = angle.replace('-', '').trim()
  const denom = body.includes('/') ? Number(body.split('/')[1]) : 1
  const value = Math.PI / denom
  return negative ? -value : value
}

/**
 * One of qft.js's operations, in the compact form circuitOf takes.
 *
 * The conversion is the only place the two formats meet. Keeping it in one
 * function means a figure never has to know that the lab and the chapter
 * describe gates differently.
 */
function toStep(op) {
  if (op.gate === 'H') return ['H', op.target]
  if (op.gate === 'X') return ['X', op.target]
  if (op.gate === 'SWAP') return ['SWAP', op.targets]
  if (op.gate === 'CP') return ['CP', [op.target], [op.control], radiansOf(op.angle)]
  throw new Error(`fourier.js cannot express ${op.gate}`)
}

/** The QFT circuit on n qubits, as steps. */
export const qftSteps = (n) => qftOps(n).map(toStep)

/** Preparing the basis state |x> on n qubits, as steps. */
export const prepareSteps = (x, n) => prepareBasisState(x, n).map(toStep)

/** The whole thing: prepare |x>, then transform it. */
export const qftOfBasis = (x, n) => [...prepareSteps(x, n), ...qftSteps(n)]

/**
 * The QFT gate list with a readable label on each entry, for the stepper.
 *
 * Kept alongside the steps rather than derived from them because the label is
 * what the reader is being taught to recognise: R2 is the quarter turn, R3 the
 * eighth, and which qubit controls which is the entire content of the circuit.
 */
export function qftProgram(n) {
  return qftOps(n).map((op, i) => ({
    i,
    step: toStep(op),
    kind: op.gate,
    label: op.label,
    target: op.gate === 'SWAP' ? op.targets[0] : op.target,
    partner: op.gate === 'SWAP' ? op.targets[1] : op.control,
    angle: op.gate === 'CP' ? radiansOf(op.angle) : null,
  }))
}

/* ── The transform, computed rather than simulated ───────────────────────── */

/** The analytic QFT of the basis state |x>, as {re, im} amplitudes. */
export function analyticQft(x, n) {
  const size = 2 ** n
  const scale = 1 / Math.sqrt(size)
  return Array.from({ length: size }, (_, k) => {
    const theta = (2 * Math.PI * x * k) / size
    return { re: scale * Math.cos(theta), im: scale * Math.sin(theta) }
  })
}

/**
 * The analytic QFT of an arbitrary amplitude vector.
 *
 * Part 08 needs this: a periodic input is not a basis state, and its transform
 * is the whole reason the QFT is worth building. Written as the plain O(N^2)
 * sum, because N is at most 32 in any figure here and a fast one would be a
 * second thing to get right.
 */
export function transform(amps) {
  const size = amps.length
  const scale = 1 / Math.sqrt(size)
  return Array.from({ length: size }, (_, k) => {
    let re = 0
    let im = 0
    for (let j = 0; j < size; j += 1) {
      const theta = (2 * Math.PI * j * k) / size
      const cos = Math.cos(theta)
      const sin = Math.sin(theta)
      re += amps[j].re * cos - amps[j].im * sin
      im += amps[j].re * sin + amps[j].im * cos
    }
    return { re: scale * re, im: scale * im }
  })
}

/** Phase of an amplitude in degrees, 0 to 360, and 0 when there is nothing there. */
export function phaseDegrees(amp, tol = 1e-9) {
  if (amp.re * amp.re + amp.im * amp.im < tol) return 0
  const deg = (Math.atan2(amp.im, amp.re) * 180) / Math.PI
  return deg < 0 ? deg + 360 : deg
}

export const magnitude = (amp) => Math.hypot(amp.re, amp.im)
export const probability = (amp) => amp.re * amp.re + amp.im * amp.im

/**
 * The phase the product form puts on qubit j, in turns rather than radians.
 *
 * Qubit j carries the binary fraction x / 2^(j+1) read as a rotation, which is
 * the identity part 04 is about. Turns rather than radians because the figure
 * is about how far round the dial has gone, and "0.375 of a turn" is readable
 * where "2.356 radians" is not.
 */
export const turnsOnQubit = (x, j) => (x / 2 ** (j + 1)) % 1

/**
 * The binary expansion of x / 2^(j+1), as the digit string the chapter writes.
 *
 * For x = 5 on 3 qubits this gives "0.101" for the finest qubit and "0.1" for
 * the coarsest, which is exactly the sequence of rotations the circuit builds
 * up one controlled gate at a time.
 */
export function binaryFraction(x, n, j) {
  let digits = ''
  for (let bit = j; bit >= 0; bit -= 1) digits += (x >> bit) & 1
  return `0.${digits}`
}

/* ── Periodic states, which is what the transform is actually used on ────── */

/**
 * An equal superposition of every index congruent to `offset` modulo `period`.
 *
 * This is the state period finding leaves behind, and running it through the
 * transform is the only demonstration in the chapter of the QFT doing
 * something a reader would want. `offset` matters: shifting the comb changes
 * every phase and no probability, which is why the peaks are read as heights
 * and the shift is invisible.
 */
export function periodicState(size, period, offset = 0) {
  const hits = []
  for (let j = offset % period; j < size; j += period) hits.push(j)
  const scale = hits.length ? 1 / Math.sqrt(hits.length) : 0
  const amps = Array.from({ length: size }, () => ({ re: 0, im: 0 }))
  for (const j of hits) amps[j] = { re: scale, im: 0 }
  return amps
}

/** Where the transform of a periodic state puts its peaks. */
export function peakIndices(size, period) {
  const spacing = size / period
  if (!Number.isInteger(spacing)) return null
  return Array.from({ length: period }, (_, m) => m * spacing)
}

/* ── The approximate transform ───────────────────────────────────────────── */

/**
 * The QFT with every rotation finer than `cutoff` dropped.
 *
 * R_k turns by pi / 2^(k-1), so R_10 is a rotation of about a third of a
 * degree. On hardware that is far below the noise floor, and dropping it costs
 * less than running it. The count falls from n^2/2 to about n log n, which is
 * what makes the transform practical at the register sizes Shor needs.
 */
export function approximateSteps(n, cutoff) {
  return qftProgram(n)
    .filter((op) => op.kind !== 'CP' || rotationOrder(op) <= cutoff)
    .map((op) => op.step)
}

/** The k of an R_k rotation, recovered from its angle. */
export const rotationOrder = (op) =>
  op.angle == null ? 0 : Math.round(Math.log2(Math.PI / Math.abs(op.angle))) + 1

/** How many gates the approximate transform keeps at a given cutoff. */
export function approximateCount(n, cutoff) {
  const program = qftProgram(n)
  const kept = program.filter((op) => op.kind !== 'CP' || rotationOrder(op) <= cutoff)
  return { kept: kept.length, dropped: program.length - kept.length, total: program.length }
}

/**
 * Overlap between two amplitude vectors, as |<a|b>|^2.
 *
 * The figure needs a single number for "how close is the approximate transform
 * to the real one", and fidelity is the one the rest of the course already
 * uses.
 */
export function fidelity(a, b) {
  let re = 0
  let im = 0
  for (let i = 0; i < a.length; i += 1) {
    re += a[i].re * b[i].re + a[i].im * b[i].im
    im += a[i].re * b[i].im - a[i].im * b[i].re
  }
  return re * re + im * im
}

/* ── What it would cost classically ──────────────────────────────────────── */

/** The classical FFT cost on N points, in the units the chapter compares. */
export const fftCost = (n) => 2 ** n * n

/** The QFT gate count, which is the number the comparison is drawn against. */
export const qftCost = (n) => qftGateCount(n).total

/**
 * Shots needed to read the transformed amplitudes off the register to a given
 * precision, which is the number that closes part 07.
 *
 * Estimating one probability to within eps takes about 1/eps^2 shots, and
 * there are N of them, so the whole vector costs about N/eps^2. The point is
 * not the constant: it is that N is exponential in the register size, so
 * reading the answer out costs everything the transform saved.
 */
export const shotsToRead = (n, epsilon = 0.01) => 2 ** n / (epsilon * epsilon)
