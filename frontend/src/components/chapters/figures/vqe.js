/**
 * Chapter 13's arithmetic: the variational quantum eigensolver.
 *
 * The chapter has to say four different things about the same one-qubit
 * problem, and a reader is entitled to check that they agree, so this module
 * speaks all four:
 *
 *  - As an energy curve. E(theta) for the ansatz Ry(theta)|0> on the
 *    Hamiltonian H = Z + 0.6 X. That is lib/quantum/vqe.js, which the lesson
 *    lab at the foot of the last page already runs, so the chapter imports it
 *    rather than restating it and the two cannot drift apart.
 *  - As a spectrum. The same energy read as a weighted average of the two
 *    eigenvalues of H, with the weights being the overlaps of the trial state
 *    with the eigenvectors. This is where the variational principle stops
 *    being a quoted inequality and becomes arithmetic a reader can do.
 *  - As measurements. Each Pauli term measured in its own basis, on the
 *    project's own statevector engine through registerMath.js, with finite
 *    shots and the sampling error that follows from them.
 *  - As an optimisation. Parameter-shift gradients, finite differences, and a
 *    descent that walks the curve one step at a time.
 *
 * The test checks these against each other rather than against hand-copied
 * constants. That is the only reason a reader should believe any of the
 * pictures.
 *
 * One thing stated once and then ignorable. A "trial state" here is always a
 * pure state, so an overlap is a squared inner product and nothing in this
 * module needs a density matrix. The barren-plateau sampler at the end is the
 * only part that leaves one qubit, and it uses the shared engine for exactly
 * that reason.
 */

import { A, B, GROUND, energy, gradient, expectation, ansatzOps, termOps } from '../../../lib/quantum/vqe.js'
import { circuitOf, run } from './registerMath.js'

export { A, B, GROUND, energy, gradient, expectation, ansatzOps, termOps }

/* ── The Hamiltonian ────────────────────────────────────── */

/**
 * H written the way a device has to receive it: a weighted sum of Pauli terms.
 *
 * `basis` is the gate that has to be applied before the readout so that the
 * term lands on the measurement axis, and it is the whole reason a Hamiltonian
 * costs more than one circuit. Z needs nothing. X needs a Hadamard.
 */
export const TERMS = [
  {
    pauli: 'Z',
    coeff: A,
    rotation: null,
    note: 'Already on the readout axis. Measure the ansatz as it stands.',
  },
  {
    pauli: 'X',
    coeff: B,
    rotation: 'H',
    note: 'A Hadamard turns the X axis onto the readout axis first.',
  },
]

/** The two eigenvalues of H = A Z + B X, lowest first. */
export const EIGENVALUES = [GROUND, -GROUND]

/**
 * The angle whose trial state is the exact ground state.
 *
 * E(theta) = A cos(theta) + B sin(theta) = R cos(theta - phi), with
 * R = hypot(A, B) and phi = atan2(B, A). A cosine is smallest half a turn away
 * from its peak, so the minimum sits at phi + pi.
 */
export const GROUND_ANGLE = Math.atan2(B, A) + Math.PI

/* ── The variational principle, as arithmetic ───────────── */

/**
 * How much of the trial state is the ground state, from 0 to 1.
 *
 * Both the trial state and the ground state are Ry rotations of |0>, and two
 * such states separated by an angle d overlap as cos(d/2) squared. The rest of
 * the state is the excited eigenvector, because a one-qubit Hamiltonian has
 * exactly two eigenvectors and they are orthogonal.
 */
export function groundOverlap(theta) {
  return Math.cos((theta - GROUND_ANGLE) / 2) ** 2
}

/** The overlap with each eigenvector, in the order of EIGENVALUES. */
export function overlaps(theta) {
  const p = groundOverlap(theta)
  return [p, 1 - p]
}

/**
 * The energy read as a weighted average of eigenvalues.
 *
 * This is the same number `energy` returns, computed a completely different
 * way, and the test pins the two together. It is worth having both: the
 * weighted average is what makes the variational principle obvious, because an
 * average of numbers none of which is below E0 cannot itself be below E0.
 */
export function energyFromOverlaps(theta) {
  const [p0, p1] = overlaps(theta)
  return p0 * EIGENVALUES[0] + p1 * EIGENVALUES[1]
}

/** How far above the true ground energy a given trial state sits. */
export const gapAbove = (theta) => energy(theta) - GROUND

/* ── The ansatz, and one that cannot reach ──────────────── */

/**
 * Two one-parameter ansatze, and the second one is the point.
 *
 * Ry(theta)|0> sweeps the whole real circle of the Bloch sphere, so it passes
 * through the ground state of H = Z + 0.6 X exactly.
 *
 * Rx(theta)|0> sweeps a different circle. Every state on it has <X> = 0, so
 * the X term of H contributes nothing at any angle and the best energy this
 * family can report is -A. That is a legal ansatz, a legal optimisation, and a
 * wrong answer, and no amount of optimising fixes it. The gap between the two
 * numbers is what "the ansatz has to be able to reach the answer" means.
 */
export const ANSATZE = [
  {
    id: 'ry',
    gate: 'RY',
    label: 'Ry(theta)',
    best: GROUND,
    bestAngle: GROUND_ANGLE,
    reaches: true,
    note: 'Sweeps the circle through |0>, |+>, |1> and |->, so it passes through the ground state.',
  },
  {
    id: 'rx',
    gate: 'RX',
    label: 'Rx(theta)',
    best: -A,
    bestAngle: Math.PI,
    reaches: false,
    note: 'Sweeps a circle on which <X> is zero at every angle, so the X term of H never contributes.',
  },
]

export const ansatzById = (id) => ANSATZE.find((a) => a.id === id) ?? ANSATZE[0]

/**
 * The circuit for one term of one ansatz: prepare, rotate the basis, read out.
 *
 * Written as steps for registerMath's `circuitOf`, so these figures run the
 * same statevector engine as the sandbox. The measurement itself is left off:
 * `run` ignores measurement anyway, and an expectation value is read from the
 * probabilities rather than from a collapsed outcome.
 */
export function termSteps(ansatzId, theta, pauli) {
  const steps = [[ansatzById(ansatzId).gate, 0, [], theta]]
  const term = TERMS.find((t) => t.pauli === pauli)
  if (term?.rotation) steps.push([term.rotation, 0, []])
  return steps
}

/** <P> for one term, as P(0) minus P(1) once the term is on the readout axis. */
export function expectationOf(ansatzId, theta, pauli) {
  const result = run(circuitOf(1, termSteps(ansatzId, theta, pauli)))
  const [a0, a1] = result.statevector
  return (a0.re * a0.re + a0.im * a0.im) - (a1.re * a1.re + a1.im * a1.im)
}

/** The energy of an ansatz at an angle, assembled from its Pauli terms. */
export function energyOf(ansatzId, theta) {
  return TERMS.reduce((total, term) => total + term.coeff * expectationOf(ansatzId, theta, term.pauli), 0)
}

/** Each term's measured value and its contribution to the energy. */
export function termBreakdown(theta, ansatzId = 'ry') {
  return TERMS.map((term) => {
    const value = expectationOf(ansatzId, theta, term.pauli)
    return { ...term, value, contribution: term.coeff * value }
  })
}

/* ── Shots, and the error they leave behind ─────────────── */

/** A small seeded generator, so every figure and every test draws the same run. */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The exact standard error on one term after `shots` repetitions.
 *
 * A Pauli measurement returns +1 or -1, so its variance is 1 - <P> squared and
 * the error on the mean falls as one over root shots. That square root is the
 * single most important number in this chapter's cost argument: ten times the
 * accuracy costs a hundred times the shots.
 */
export function termError(theta, pauli, shots, ansatzId = 'ry') {
  const value = expectationOf(ansatzId, theta, pauli)
  return Math.sqrt(Math.max(0, 1 - value * value) / shots)
}

/** The standard error on the whole energy, with `shots` spent on each term. */
export function energyError(theta, shots, ansatzId = 'ry') {
  const variance = TERMS.reduce(
    (total, term) => total + term.coeff ** 2 * Math.max(0, 1 - expectationOf(ansatzId, theta, term.pauli) ** 2) / shots,
    0,
  )
  return Math.sqrt(variance)
}

/**
 * Shots per term needed to bring the energy error down to `target`.
 *
 * Inverting the expression above. It is quoted in the chapter for chemical
 * accuracy, 1.6 millihartree, which is the number quantum chemistry actually
 * asks for and the reason the shot count runs into the hundreds of thousands.
 */
export function shotsForError(theta, target, ansatzId = 'ry') {
  const variance = TERMS.reduce(
    (total, term) => total + term.coeff ** 2 * Math.max(0, 1 - expectationOf(ansatzId, theta, term.pauli) ** 2),
    0,
  )
  return Math.ceil(variance / (target * target))
}

/**
 * One estimate of a term from a finite number of shots.
 *
 * Every shot is a coin with P(+1) = (1 + <P>) / 2, and the estimate is the
 * average of the outcomes. Counted one shot at a time up to a few thousand,
 * because that is what the figure is showing; past that the count is drawn
 * from a normal approximation, which is accurate to well under a shot and
 * keeps a slider responsive at a million.
 */
export function sampleTerm(theta, pauli, shots, rng, ansatzId = 'ry') {
  const value = expectationOf(ansatzId, theta, pauli)
  const pPlus = (1 + value) / 2
  if (shots <= 5000) {
    let plus = 0
    for (let i = 0; i < shots; i += 1) if (rng() < pPlus) plus += 1
    return (2 * plus - shots) / shots
  }
  // Box-Muller, on the mean rather than on the count.
  const u = Math.max(rng(), 1e-12)
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
  const sigma = Math.sqrt(Math.max(0, 1 - value * value) / shots)
  return Math.max(-1, Math.min(1, value + z * sigma))
}

/** One noisy energy estimate: every term sampled separately, then summed. */
export function sampleEnergy(theta, shots, rng, ansatzId = 'ry') {
  return TERMS.reduce((total, term) => total + term.coeff * sampleTerm(theta, term.pauli, shots, rng, ansatzId), 0)
}

/** `runs` independent estimates of the energy at one angle. */
export function sampleRuns(theta, shots, runs, seed = 7, ansatzId = 'ry') {
  const rng = mulberry32(seed)
  return Array.from({ length: runs }, () => sampleEnergy(theta, shots, rng, ansatzId))
}

/* ── Gradients ──────────────────────────────────────────── */

/**
 * The parameter-shift rule: an exact derivative from two more energies.
 *
 * For a single rotation gate, dE/dtheta is exactly half the difference between
 * the energy a quarter turn ahead and the energy a quarter turn behind. Not an
 * approximation and not a small step: the two circuits are as far from theta as
 * anything in the sweep, which is why shot noise hurts it far less than it
 * hurts a finite difference.
 */
export function parameterShift(theta) {
  return (energy(theta + Math.PI / 2) - energy(theta - Math.PI / 2)) / 2
}

/** The ordinary finite difference, for comparison. */
export function finiteDifference(theta, h) {
  return (energy(theta + h) - energy(theta - h)) / (2 * h)
}

/** The same two estimators, each fed by a finite number of shots. */
export function noisyGradients(theta, shots, h, rng) {
  const shift = (sampleEnergy(theta + Math.PI / 2, shots, rng) - sampleEnergy(theta - Math.PI / 2, shots, rng)) / 2
  const diff = (sampleEnergy(theta + h, shots, rng) - sampleEnergy(theta - h, shots, rng)) / (2 * h)
  return { shift, diff, exact: gradient(theta) }
}

/**
 * Gradient descent on the one angle, returned as a trajectory.
 *
 * Each entry records the angle, the energy there, the slope used to leave it,
 * and how many circuits the step cost. The circuit count is the honest unit of
 * work in VQE: two terms to read the energy, and two energies per gradient, so
 * four circuits per step plus the two that report where you landed.
 */
export function descend(start, { rate = 0.35, steps = 24, shots = 0, seed = 3 } = {}) {
  const rng = mulberry32(seed)
  const path = []
  let theta = start
  for (let i = 0; i <= steps; i += 1) {
    const slope = shots
      ? (sampleEnergy(theta + Math.PI / 2, shots, rng) - sampleEnergy(theta - Math.PI / 2, shots, rng)) / 2
      : parameterShift(theta)
    path.push({
      step: i,
      theta,
      energy: energy(theta),
      slope,
      circuits: i * TERMS.length * 3,
    })
    theta -= rate * slope
  }
  return path
}

/* ── Barren plateaus ────────────────────────────────────── */

/**
 * A hardware-efficient ansatz: Ry and Rz on every wire, then a ring of CZs.
 *
 * This is the shape people actually run when the Hamiltonian gives no hint
 * about what the circuit should look like, and it is also the shape the barren
 * plateau result is about. Nothing here is tuned to make the point: it is the
 * textbook layer, repeated.
 */
export function hardwareEfficient(n, layers, params) {
  const steps = []
  let p = 0
  for (let l = 0; l < layers; l += 1) {
    for (let q = 0; q < n; q += 1) steps.push(['RY', q, [], params[p++]])
    for (let q = 0; q < n; q += 1) steps.push(['RZ', q, [], params[p++]])
    for (let q = 0; q < n - 1; q += 1) steps.push(['CZ', q + 1, [q]])
  }
  return steps
}

/** How many angles that ansatz has. */
export const parameterCount = (n, layers) => 2 * n * layers

/** <Z on every qubit>, the global observable, read off a statevector. */
export function globalZ(result, n) {
  let total = 0
  for (let i = 0; i < result.statevector.length; i += 1) {
    const amp = result.statevector[i]
    const prob = amp.re * amp.re + amp.im * amp.im
    let parity = 0
    for (let q = 0; q < n; q += 1) parity ^= (i >> q) & 1
    total += (parity ? -1 : 1) * prob
  }
  return total
}

/** <Z on qubit 0>, the local observable, read off the same run. */
export const localZ = (result) => result.reducedStates[0].z

/**
 * Sample the gradient of a random circuit, and report how much it varies.
 *
 * For each sample: draw every angle uniformly, pick one of them, and take an
 * exact parameter-shift derivative with respect to it. The spread of those
 * derivatives across samples is the quantity the barren plateau result is
 * about, and it is measured here rather than asserted.
 *
 * Two observables, because the difference between them is the practical
 * lesson. The global one is a product over every qubit and its gradient
 * shrinks fast with n. The local one touches a single qubit and holds up much
 * better, which is why real ansatz design tries to keep observables local and
 * circuits shallow.
 */
export function plateauPoint(n, { layers = n, samples = 24, seed = 12345 } = {}) {
  const rng = mulberry32(seed + n)
  const count = parameterCount(n, layers)
  const globals = []
  const locals = []
  for (let s = 0; s < samples; s += 1) {
    const params = Array.from({ length: count }, () => rng() * 2 * Math.PI)
    const k = Math.floor(rng() * count)
    const plus = params.slice()
    const minus = params.slice()
    plus[k] += Math.PI / 2
    minus[k] -= Math.PI / 2
    const rp = run(circuitOf(n, hardwareEfficient(n, layers, plus)))
    const rm = run(circuitOf(n, hardwareEfficient(n, layers, minus)))
    globals.push((globalZ(rp, n) - globalZ(rm, n)) / 2)
    locals.push((localZ(rp) - localZ(rm)) / 2)
  }
  return {
    n,
    layers,
    samples,
    globalVar: variance(globals),
    localVar: variance(locals),
    globalMax: Math.max(...globals.map(Math.abs)),
  }
}

/** Population variance of a list. */
export function variance(values) {
  if (!values.length) return 0
  const mean = values.reduce((t, v) => t + v, 0) / values.length
  return values.reduce((t, v) => t + (v - mean) ** 2, 0) / values.length
}

/** The plateau curve over a range of register sizes. */
export function plateauCurve(sizes, options) {
  return sizes.map((n) => plateauPoint(n, options))
}

/* ── The claims table ───────────────────────────────────── */

/**
 * Sentences a reader might repeat after a short account of VQE, and whether
 * they hold. The last part of the chapter is built from this list.
 */
export const CLAIMS = [
  {
    id: 'exact',
    claim: 'VQE computes the ground state energy exactly.',
    holds: false,
    why: 'It returns the lowest energy its ansatz can reach, which is an upper bound on the true ground energy and equal to it only if the ansatz can express the ground state. Rx(theta)|0> on this chapter\'s Hamiltonian stops at -1.000 while the true answer is -1.166, and the optimiser reports success.',
  },
  {
    id: 'speedup',
    claim: 'VQE gives a proven speedup over classical chemistry methods.',
    holds: false,
    why: 'There is no proof. VQE is a heuristic. Its case is that it fits on hardware that exists, not that anyone has shown it beats the best classical methods on a problem those methods cannot already do.',
  },
  {
    id: 'measure-h',
    claim: 'The device measures the energy.',
    holds: false,
    why: 'The device measures one Pauli term per circuit, in the basis that term needs. The energy is a weighted sum of those numbers, added up on the classical side. A molecule with hundreds of terms costs hundreds of circuits for a single energy.',
  },
  {
    id: 'bound',
    claim: 'Any answer VQE reports is at or above the true ground energy.',
    holds: true,
    why: 'The energy of any state is a weighted average of eigenvalues, and no average of numbers can fall below the smallest of them. The estimate from finite shots can land below by luck, but the quantity being estimated cannot.',
  },
  {
    id: 'noise',
    claim: 'VQE is immune to hardware noise because the optimiser corrects for it.',
    holds: false,
    why: 'The optimiser minimises whatever it is shown. Noise moves the landscape rather than adding scatter around it, so the minimum found is the minimum of the noisy energy, which can sit below the true ground energy and still be wrong.',
  },
  {
    id: 'shallow',
    claim: 'Shallow circuits are a design choice worth keeping.',
    holds: true,
    why: 'Depth costs coherence, and deep random ansatze also flatten the landscape until gradients are too small to estimate. Both pressures point the same way, which is why real ansatz design starts from the physics of the problem rather than from a generic layer stack.',
  },
  {
    id: 'gradient',
    claim: 'Gradients have to be estimated with small finite differences.',
    holds: false,
    why: 'The parameter-shift rule gives an exact derivative from two energies a quarter turn either side. Both are ordinary circuit evaluations, and because the shift is large the answer survives shot noise far better than a small difference does.',
  },
]
