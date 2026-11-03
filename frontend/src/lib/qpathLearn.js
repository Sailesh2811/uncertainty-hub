// The numbers behind the Q-Path machine-learning track, kept apart from the
// widgets so a test can hold them.
//
// Everything here is degrees and real amplitudes, on the half circle of
// lib/qpathQubit.js and the pattern bars of lib/qpathTwoQubits.js and
// lib/qpathMany.js. A number becomes an arrow by angle encoding (SCALE
// degrees per unit), a model is that arrow turned by a dial theta, its
// output is the chance of 0, a loss is the mean squared gap to the targets,
// a slope is a central difference, and descent is a step against the slope.
// A similarity (a kernel) is the squared overlap of two states: for one
// qubit cos squared of the angle between the arrows, for two qubits the
// square of the sum of the products of the bars.

import { normalize, probZero } from './qpathQubit'
import { applyOn, cnot, product } from './qpathTwoQubits'
import { productN } from './qpathMany'
import {
  haarVariance,
  measureWithShots,
  mulberry32,
  normalSignChance,
  randomCircuit,
  sampleGradients,
  sliceCoeffs,
  summarise,
} from './quantum/plateau'
import {
  DATASETS,
  DEFAULT_MAP,
  accuracy,
  asVector,
  decide,
  kernelMatrix,
  quantumKernel,
  rbfKernel,
  sampleKernel,
  split,
  trainLSSVM,
  TAU,
} from './quantum/quantumKernel'

export { mulberry32 }

/* ── Encoding ───────────────────────────────────────────── */

/** Degrees of turn per unit of the number. */
export const SCALE = 9

/** The arrow a number becomes: SCALE degrees per unit, folded on to the half circle. */
export function encode(x, scale = SCALE) {
  return normalize(scale * x)
}

/** The chance of 0 after encoding x at `scale` degrees per unit (no dial). */
export function probZeroAt(x, scale = SCALE) {
  return probZero(scale * x)
}

/** Two numbers as two separate arrows: every bar is a product. */
export function encodeSeparate(x, y) {
  return product(SCALE * x, SCALE * y)
}

/**
 * Two numbers linked: a turn on each, a CNOT, then the second turn again.
 * The CNOT lets the second qubit's turn depend on the first, which is what
 * makes the two bars not a product any more.
 */
export function encodeLinked(x, y) {
  let s = applyOn(product(0, 0), 0, { kind: 'RY', theta: SCALE * x })
  s = applyOn(s, 1, { kind: 'RY', theta: SCALE * y })
  s = cnot(s, 0)
  s = applyOn(s, 1, { kind: 'RY', theta: SCALE * y })
  return s
}

/** Three numbers as three separate arrows: eight bars. */
export function encode3(xs) {
  return productN(xs.map((x) => SCALE * x))
}

/**
 * Does `scale` degrees per unit keep every number of class A at a chance of
 * 0 of at least `high` and every number of class B at no more than `low`?
 * The chapter 1 picker: for {1..4} against {6..9}, 8 to 10 pass.
 */
export function scaleSeparates(scale, a, b, high = 0.55, low = 0.45) {
  return a.every((x) => probZeroAt(x, scale) >= high) && b.every((x) => probZeroAt(x, scale) <= low)
}

/* ── The model that learns ──────────────────────────────── */

/** The output of the one-dial model: encode x, turn by theta, chance of 0. */
export function output(x, theta) {
  return probZero(SCALE * x + theta)
}

/**
 * The training data of chapter 2: a point is { x, cls, target }, where the
 * target is the chance of 0 the model should give (class 0 wants 1, class 1
 * wants 0).
 */
export const DATA = Object.freeze([
  { x: 5, cls: 0, target: 1 },
  { x: 6, cls: 0, target: 1 },
  { x: 7, cls: 0, target: 1 },
  { x: 8, cls: 1, target: 0 },
  { x: 9, cls: 1, target: 0 },
  { x: 10, cls: 1, target: 0 },
])

/** The best dial for DATA: the data is symmetric about 7.5, which encodes to 67.5, and the dial that puts that on the H mirror line is the minimum. */
export const BEST_THETA = -22.5

/** The loss: the mean squared gap between each output and its target. Lower is better. */
export function loss(points, theta) {
  let s = 0
  for (const p of points) {
    const gap = output(p.x, theta) - p.target
    s += gap * gap
  }
  return s / points.length
}

/** The slope of the loss at theta, by a central difference `h` degrees either side. */
export function slope(points, theta, h = 5) {
  return (loss(points, theta + h) - loss(points, theta - h)) / (2 * h)
}

/** One step of gradient descent: move the dial against the slope, `eta` degrees per unit of slope. */
export function descentStep(points, theta, eta = 1000) {
  return theta - eta * slope(points, theta)
}

/** Every dial a descent visits, the start first. */
export function descentPath(points, start, eta = 1000, steps = 15) {
  const path = [start]
  for (let i = 0; i < steps; i++) path.push(descentStep(points, path[path.length - 1], eta))
  return path
}

/* ── Similarity (a kernel) ──────────────────────────────── */

const RAD = Math.PI / 180

/** How alike two arrows are: the squared overlap, cos squared of the angle between them. */
export function similarity1(a, b) {
  const c = Math.cos((a - b) * RAD)
  return c * c
}

/** How alike two pattern states are: the square of the sum of the products of their bars. */
export function similarity2(a, b) {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s * s
}

/** The training set of chapter 3's vote: class A at 1, 2, 3 and class B at 7, 8, 9. */
export const VOTE_TRAIN = Object.freeze([
  { x: 1, label: 1 },
  { x: 2, label: 1 },
  { x: 3, label: 1 },
  { x: 7, label: -1 },
  { x: 8, label: -1 },
  { x: 9, label: -1 },
])

/**
 * The kernel vote: every training point votes with its label, weighted by
 * how alike its arrow is to the new point's arrow. Positive means class A.
 */
export function voteScore(x, train = VOTE_TRAIN) {
  let s = 0
  for (const t of train) s += t.label * similarity1(encode(x), encode(t.x))
  return s
}

/* ── The flat landscape (lib/quantum/plateau.js) ────────── */

/**
 * The wave one dial draws in chapter 4: the global score of a seeded random
 * 2-qubit, 1-layer circuit as its first dial turns, exactly A + B cos t +
 * C sin t (t in degrees). Seed 1 gives a wave of height 0.79 either side.
 */
export function dialWave(seed = 1, n = 2, layers = 1) {
  return sliceCoeffs(randomCircuit(n, layers, 'random', mulberry32(seed)), 0)
}

/** The score on a dial wave at `deg` degrees. */
export function waveAt({ A, B, C }, deg) {
  const t = deg * RAD
  return A + B * Math.cos(t) + C * Math.sin(t)
}

/**
 * The typical slope over random circuits: the spread (square root of the
 * variance) of the first dial's slope, for the global score (every qubit
 * asked) and the local one (qubit 0 asked), over `samples` circuits.
 */
export function typicalSlope(n, layers, samples = 120, rng = Math.random) {
  const s = summarise(sampleGradients(n, layers, 'random', samples, rng))
  return { global: Math.sqrt(s.global.variance), local: Math.sqrt(s.local.variance) }
}

/** The typical slope a deep circuit tends to, from the 2-design closed form. */
export const deepSlope = (n) => Math.sqrt(haarVariance(n))

/**
 * Measure `circuits` random deep circuits' slopes with `shots` shots each
 * and count how many come out with the right sign, against the chance the
 * closed form predicts.
 */
export function slopeUnderShots(n, shots, { layers = 16, circuits = 20, rng = Math.random } = {}) {
  const batch = sampleGradients(n, layers, 'random', circuits, rng)
  const right = Math.round(measureWithShots(batch, 0, shots, 1, rng) * circuits)
  return { right, wrong: circuits - right, expected: normalSignChance(deepSlope(n), shots) }
}

/* ── What is honestly faster (lib/quantum/quantumKernel.js) ─ */

/** Test accuracy of a least-squares SVM with kernel `kfn` on a 70/30 split. */
export function testAccuracy(points, kfn, lambda = 0.01) {
  const { train, test } = split(points, 0.3)
  const X = train.map(asVector)
  const alpha = trainLSSVM(kernelMatrix(X, X, kfn), train.map((p) => p.label), lambda)
  return accuracy(decide(kernelMatrix(test.map(asVector), X, kfn), alpha), test.map((p) => p.label))
}

/** The race of chapter 5: the classical RBF kernel against the quantum kernel on one dataset. */
export function race(key) {
  const points = DATASETS[key].build()
  return {
    rbf: testAccuracy(points, (a, b) => rbfKernel(a, b)),
    quantum: testAccuracy(points, (a, b) => quantumKernel(a, b)),
  }
}

/** The pair of ad hoc points whose kernel chapter 5 estimates with shots. */
export function kernelPair() {
  const pts = DATASETS.adhoc.build()
  return quantumKernel(asVector(pts[0]), asVector(pts[1]))
}

/** `count` estimates of a kernel value k, each from `shots` runs of the compute-uncompute circuit. */
export function kernelEstimates(k, shots, count = 12, rng = Math.random) {
  return Array.from({ length: count }, () => sampleKernel(k, shots, rng))
}

/**
 * Kernel values between random pairs of points on n qubits (the ZZ map the
 * project uses), the raw numbers behind lib/quantum/quantumKernel.js::
 * concentration, so a figure can draw each one.
 */
export function kernelValues(n, samples = 40, rng = Math.random) {
  const vals = []
  for (let s = 0; s < samples; s++) {
    const a = Array.from({ length: n }, () => rng() * TAU)
    const b = Array.from({ length: n }, () => rng() * TAU)
    vals.push(quantumKernel(a, b, DEFAULT_MAP))
  }
  const mean = vals.reduce((t, v) => t + v, 0) / vals.length
  return { values: vals, mean }
}

/** How many times the shots grow when n features become m, at four times per feature. */
export const shotGrowth = (n, m) => 4 ** (m - n)
