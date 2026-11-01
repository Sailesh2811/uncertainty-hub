/**
 * Probability for Quantum: the teaching module behind the fifth lesson of
 * QTM 01, Mathematical Methods for Quantum Technologies.
 *
 * Small and self-contained on purpose. A distribution over two bits is an
 * array of four numbers in the order 00, 01, 10, 11, where the left bit is
 * called a and the right bit b. Sampling uses seededRng from
 * lib/quantum/densityMatrix.js, so a chapter figure, the lab and the tests
 * draw the same shots from the same seed.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * ProbabilityChapter.test.jsx / ProbabilityLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

export const LABELS2 = ['00', '01', '10', '11']

const EPS = 1e-9

// ── distributions ───────────────────────────────────────────────────────────

export const sum = (xs) => xs.reduce((s, x) => s + x, 0)

/** True when every entry is in [0, 1] and they add to 1. */
export function isDistribution(p, tol = 1e-9) {
  return p.every((x) => x >= -tol && x <= 1 + tol) && Math.abs(sum(p) - 1) <= tol
}

/** Scale non-negative weights so they add to 1. All zero gives uniform. */
export function normalise(weights) {
  const w = weights.map((x) => Math.max(0, x))
  const s = sum(w)
  if (s <= EPS) return w.map(() => 1 / w.length)
  return w.map((x) => x / s)
}

/** The presets the figures and the lab share, over 00, 01, 10, 11. */
export const PRESETS = {
  uniform: { label: 'Uniform', p: [0.25, 0.25, 0.25, 0.25] },
  // Two independent biased bits: p(a = 1) = 0.4, p(b = 1) = 0.3.
  biased: { label: 'Biased', p: [0.42, 0.18, 0.28, 0.12] },
  // The outcome distribution of a Bell pair measured in Z on both qubits.
  bell: { label: 'Bell-like', p: [0.5, 0, 0, 0.5] },
}

// ── mean and variance ───────────────────────────────────────────────────────

/** Σ x p(x). */
export function mean(values, probs) {
  return sum(values.map((x, i) => x * probs[i]))
}

/** Σ (x − mean)² p(x). */
export function variance(values, probs) {
  const m = mean(values, probs)
  return sum(values.map((x, i) => (x - m) ** 2 * probs[i]))
}

/** Mean of an outcome that is +1 with probability pPlus and −1 otherwise. */
export const pmMean = (pPlus) => pPlus - (1 - pPlus)

/** Its variance: 1 − mean², since the square of ±1 is always 1. */
export const pmVariance = (pPlus) => 1 - pmMean(pPlus) ** 2

// ── sampling ────────────────────────────────────────────────────────────────

/** Index of the outcome a uniform number u in [0, 1) lands on. */
export function pick(probs, u) {
  let acc = 0
  for (let i = 0; i < probs.length; i += 1) {
    acc += probs[i]
    if (u < acc) return i
  }
  // Rounding can leave acc a hair under 1: give u to the last non-zero entry.
  for (let i = probs.length - 1; i >= 0; i -= 1) if (probs[i] > 0) return i
  return probs.length - 1
}

/** Counts of each outcome in n shots, drawn with the generator rng. */
export function sampleCounts(probs, n, rng) {
  const counts = probs.map(() => 0)
  for (let s = 0; s < n; s += 1) counts[pick(probs, rng())] += 1
  return counts
}

/** Counts from a fresh generator seeded with `seed`. */
export const sampleSeeded = (probs, n, seed) => sampleCounts(probs, n, seededRng(seed))

export const frequencies = (counts) => {
  const n = sum(counts)
  return counts.map((c) => (n ? c / n : 0))
}

/**
 * The running frequency of outcome `index` after each n in `checkpoints`,
 * from one stream of shots, so the later frequencies extend the earlier ones.
 */
export function runningFrequency(probs, index, checkpoints, seed) {
  const rng = seededRng(seed)
  const last = Math.max(...checkpoints)
  const want = new Set(checkpoints)
  const out = []
  let hits = 0
  for (let n = 1; n <= last; n += 1) {
    if (pick(probs, rng()) === index) hits += 1
    if (want.has(n)) out.push({ n, f: hits / n })
  }
  return out
}

// ── the error bar on a frequency ────────────────────────────────────────────

/** Standard error of a frequency: √(p(1 − p)/N). */
export const standardError = (p, n) => Math.sqrt((p * (1 - p)) / n)

/** Shots needed for a standard error of at most `err`. */
export const shotsFor = (p, err) => Math.ceil((p * (1 - p)) / err ** 2 - 1e-9)

/** The rough 95% band: about two standard errors either side. */
export function band95(p, n) {
  const e = 2 * standardError(p, n)
  return [p - e, p + e]
}

/** How many standard errors a measured frequency sits from p. */
export const zScore = (f, p, n) => (f - p) / standardError(p, n)

// ── joint, marginal, conditional ────────────────────────────────────────────

/** p(a) and p(b), each as [p(0), p(1)], from a joint [p00, p01, p10, p11]. */
export function marginals(joint) {
  const [p00, p01, p10, p11] = joint
  return { a: [p00 + p01, p10 + p11], b: [p00 + p10, p01 + p11] }
}

/** The joint two independent bits with these marginals would have. */
export function productOf(joint) {
  const { a, b } = marginals(joint)
  return [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]]
}

/** Largest |p(a, b) − p(a)p(b)| over the four cells: 0 means independent. */
export function independenceGap(joint) {
  const prod = productOf(joint)
  return Math.max(...joint.map((x, i) => Math.abs(x - prod[i])))
}

export const isIndependent = (joint, tol = 1e-9) => independenceGap(joint) <= tol

/** p(a | b) = p(a, b)/p(b). Null when p(b) = 0. */
export function conditionalAGivenB(joint, a, b) {
  const pb = marginals(joint).b[b]
  if (pb <= EPS) return null
  return joint[2 * a + b] / pb
}

/** p(b | a) = p(a, b)/p(a). Null when p(a) = 0. */
export function conditionalBGivenA(joint, b, a) {
  const pa = marginals(joint).a[a]
  if (pa <= EPS) return null
  return joint[2 * a + b] / pa
}

/**
 * Bayes' rule for a readout. The qubit is in 1 with probability `prior`.
 * A qubit in 1 reads 1 with probability `hit`; a qubit in 0 reads 1 with
 * probability `falseOne`. Returns the pieces and p(in 1 | read 1).
 */
export function readoutPosterior({ prior, hit, falseOne }) {
  const joint1 = prior * hit
  const joint0 = (1 - prior) * falseOne
  const read1 = joint1 + joint0
  return { joint1, joint0, read1, posterior: read1 > EPS ? joint1 / read1 : null }
}

/** The readout the chapter's worked example uses. */
export const READOUT = { hit: 0.9, falseOne: 0.02 }

// ── amplitudes against probabilities ────────────────────────────────────────

/**
 * Two paths to the same outcome with amplitude magnitudes m1, m2 and relative
 * phase phi (radians). Quantum: |m1 + m2 e^{iφ}|². Classical: m1² + m2².
 */
export function twoPaths(m1, m2, phi) {
  const re = m1 + m2 * Math.cos(phi)
  const im = m2 * Math.sin(phi)
  const quantum = re * re + im * im
  const classical = m1 * m1 + m2 * m2
  return { re, im, quantum, classical, cross: quantum - classical }
}

export const deg = (d) => (d * Math.PI) / 180
