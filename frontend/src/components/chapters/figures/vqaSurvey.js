/**
 * The research chapter's arithmetic: Variational Quantum Algorithms as a
 * family, not a single algorithm.
 *
 * VQE and QAOA already have their own chapters, each with its own worked
 * Hamiltonian or graph. This chapter's job is different: it has to say what
 * is true of every algorithm in the family, at once, without re-deriving
 * either of them. Two things follow.
 *
 * First, the ansatz-design figure uses a completely generic two-qubit
 * circuit, built from no Hamiltonian and no graph, because the claim being
 * illustrated — that an entangling ansatz reaches further across Hilbert
 * space than a product one — is a fact about circuit structure, not about
 * any one problem. It goes through registerMath.js, the same statevector
 * engine every other chapter's figures use.
 *
 * Second, the classical-optimizer figure is not a quantum circuit at all. It
 * is a synthetic two-parameter cost surface, standing in for "whatever
 * expectation value a real ansatz would report", which lets two families of
 * classical optimizer be compared on their own terms: how many cost
 * evaluations each needs, and how each behaves once those evaluations carry
 * shot noise. The point is about the classical half of the loop, which does
 * not care what quantum circuit produced the number it is climbing.
 *
 * Barren plateaus are neither restated nor re-measured here: PlateauDepth.jsx
 * imports `plateauPoint` directly from ./vqe.js and reuses it exactly, at a
 * fixed width and a swept depth instead of a fixed depth and a swept width,
 * because depth is the axis this chapter's own ansatz-design part is about.
 */

import { circuitOf, run } from './registerMath.js'
import { mulberry32 } from './vqe.js'

export { mulberry32 }

/* ── One loop, three instances ─────────────────────────────────── */

/**
 * The same four questions, asked of three different VQAs. Nothing here is
 * computed: it is a taxonomy, and the point of drawing it as a table is that
 * the rows line up. Whichever column a reader came from, VQE's chapter or
 * QAOA's, the shape underneath was always this one.
 */
export const LOOP_INSTANCES = [
  {
    id: 'vqe',
    label: 'VQE',
    fullName: 'Variational Quantum Eigensolver',
    ansatz: 'Hardware-efficient or chemistry-inspired (UCC), one qubit per orbital or spin-orbital',
    cost: 'Expectation value of a molecular Hamiltonian, one circuit per Pauli term',
    objective: 'Minimize the energy: the variational principle guarantees it never undershoots the true ground state',
    output: 'A single number, the estimated ground-state energy, plus the angles that produced it',
  },
  {
    id: 'qaoa',
    label: 'QAOA',
    fullName: 'Quantum Approximate Optimization Algorithm',
    ansatz: 'p layers of a cost phase and a mixer, built directly from the graph, one qubit per node',
    cost: 'Expected cut value, read from one measurement since every term commutes',
    objective: 'Maximize the expected cut: there is no lower-bound guarantee the way VQE has one',
    output: 'A distribution over bitstrings; a real run keeps the best one sampled, not the average',
  },
  {
    id: 'qml',
    label: 'Variational classifier',
    fullName: 'A variational quantum machine learning model',
    ansatz: 'A data-encoding layer followed by trainable rotations, repeated for expressive power',
    cost: 'A classification loss (for example, cross-entropy) computed from measured labels against training data',
    objective: 'Minimize the loss over a training set, exactly as a classical neural network would',
    output: 'A trained set of angles that define a decision rule for new, unseen inputs',
  },
]

export const loopInstanceById = (id) => LOOP_INSTANCES.find((x) => x.id === id) ?? LOOP_INSTANCES[0]

export const LOOP_ROLES = [
  { key: 'ansatz', label: 'The ansatz' },
  { key: 'cost', label: 'How the cost is read' },
  { key: 'objective', label: 'The objective' },
  { key: 'output', label: 'What a run returns' },
]

/* ── Ansatz expressibility, on a bare two-qubit register ─────────── */

/** Two one-layer building blocks, repeated `layers` times. */
export const ANSATZ_FAMILIES = [
  {
    id: 'product',
    label: 'Product ansatz',
    entangled: false,
    note: 'RY and RZ on each qubit, no gate ever touches both. The two qubits can only ever end up in a product state.',
  },
  {
    id: 'entangled',
    label: 'Hardware-efficient ansatz',
    entangled: true,
    note: 'The same single-qubit rotations, plus one CZ per layer joining the two qubits.',
  },
]

export const ansatzFamilyById = (id) => ANSATZ_FAMILIES.find((f) => f.id === id) ?? ANSATZ_FAMILIES[0]

/** Parameters per layer: RY and RZ on each of the two qubits. */
export const paramsPerLayer = 4

/** Build the gate list for `layers` repetitions of the block, from a flat parameter list. */
export function ansatzSteps(familyId, layers, params) {
  const steps = []
  let p = 0
  for (let l = 0; l < layers; l += 1) {
    steps.push(['RY', 0, [], params[p++]])
    steps.push(['RZ', 0, [], params[p++]])
    steps.push(['RY', 1, [], params[p++]])
    steps.push(['RZ', 1, [], params[p++]])
    if (ansatzFamilyById(familyId).entangled) steps.push(['CZ', 1, [0]])
  }
  return steps
}

/** One random draw of the ansatz's output state. */
export function sampleAnsatzState(familyId, layers, rng) {
  const count = paramsPerLayer * layers
  const params = Array.from({ length: count }, () => rng() * 2 * Math.PI)
  return run(circuitOf(2, ansatzSteps(familyId, layers, params))).statevector
}

/** |<a|b>|^2 for two statevectors of equal length. */
export function fidelity(a, b) {
  let re = 0
  let im = 0
  for (let i = 0; i < a.length; i += 1) {
    re += a[i].re * b[i].re + a[i].im * b[i].im
    im += a[i].re * b[i].im - a[i].im * b[i].re
  }
  return re * re + im * im
}

/**
 * The exact mean of |<psi|phi>|^2 over two independent Haar-random pure
 * states in a d-dimensional Hilbert space is 1/d, with no simulation needed.
 * Two qubits: d = 4.
 */
export const HAAR_MEAN_FIDELITY = 1 / 4

/**
 * Draw `pairs` independent pairs of random-parameter output states from one
 * ansatz family and report their pairwise fidelities.
 *
 * A family that reaches further across the two-qubit Hilbert space produces
 * pairs that overlap less on average, so its mean should sit closer to the
 * Haar value above. A family confined to product states cannot: two
 * independent random product states overlap more than two independent
 * Haar-random states do, on average, because the product states are drawn
 * from a strictly smaller set.
 */
export function expressibilitySample(familyId, layers, pairs = 60, seed = 7) {
  const rng = mulberry32(seed)
  const fidelities = []
  for (let i = 0; i < pairs; i += 1) {
    const a = sampleAnsatzState(familyId, layers, rng)
    const b = sampleAnsatzState(familyId, layers, rng)
    fidelities.push(fidelity(a, b))
  }
  const mean = fidelities.reduce((total, v) => total + v, 0) / fidelities.length
  return { familyId, layers, pairs, fidelities, mean, haar: HAAR_MEAN_FIDELITY }
}

/* ── Two families of classical optimizer, on a synthetic cost surface ── */

/**
 * A stand-in for "whatever expectation value a real ansatz reports": a
 * two-parameter cost surface with a single interior minimum at (0, 0), value
 * 0, built from no Hamiltonian and no graph. `1 - cos` is used rather than a
 * quadratic bowl because it is what an expectation value of a rotation gate
 * actually looks like, and it is exactly the shape a real ansatz produces
 * along any one of its angles.
 */
export function surfaceCost(a, b) {
  return (1 - Math.cos(a)) + (1 - Math.cos(b))
}

/** The exact gradient of `surfaceCost`, used only by the gradient-based family. */
export function surfaceGradient(a, b) {
  return [Math.sin(a), Math.sin(b)]
}

/** One noisy evaluation: the exact cost plus zero-mean noise scaled by 1/sqrt(shots). */
export function noisyCost(a, b, shots, rng) {
  if (!shots) return surfaceCost(a, b)
  const u = Math.max(rng(), 1e-12)
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
  return surfaceCost(a, b) + z / Math.sqrt(shots)
}

/**
 * Gradient-based descent, using the exact gradient above.
 *
 * A real device would get this gradient from the parameter-shift rule
 * (chapter 13's own figure), which the VQE chapter already showed survives
 * shot noise far better than a finite difference. The exact gradient stands
 * in for that here so the comparison below is about the two *search
 * strategies*, not about how the gradient was obtained.
 */
export function gradientDescent(start, { rate = 0.4, steps = 24 } = {}) {
  const path = []
  let [a, b] = start
  for (let i = 0; i <= steps; i += 1) {
    path.push({ step: i, a, b, cost: surfaceCost(a, b), evaluations: i * 4 })
    const [ga, gb] = surfaceGradient(a, b)
    a -= rate * ga
    b -= rate * gb
  }
  return path
}

/**
 * A gradient-free pattern search, in the style of COBYLA or Nelder-Mead: at
 * each step, try a small move along +a, -a, +b, -b, keep whichever noisy
 * evaluation looks best, and shrink the step if none of the four improves on
 * staying put. No direction is ever computed; every decision is "which of
 * these five points looked lowest," which is what makes it robust to a
 * device that returns no gradient at all, and also what makes it cost four
 * evaluations of overhead per step for no direction information in return.
 */
export function patternSearch(start, { shots = 0, delta = 0.6, shrink = 0.8, steps = 24, seed = 3 } = {}) {
  const rng = mulberry32(seed)
  const path = []
  let [a, b] = start
  let d = delta
  let evaluations = 0
  for (let i = 0; i <= steps; i += 1) {
    path.push({ step: i, a, b, cost: surfaceCost(a, b), evaluations })
    const candidates = [
      [a, b],
      [a + d, b],
      [a - d, b],
      [a, b + d],
      [a, b - d],
    ]
    let bestIdx = 0
    let bestVal = Infinity
    for (let k = 0; k < candidates.length; k += 1) {
      const [ca, cb] = candidates[k]
      const val = noisyCost(ca, cb, shots, rng)
      evaluations += 1
      if (val < bestVal) { bestVal = val; bestIdx = k }
    }
    if (bestIdx === 0) {
      d *= shrink
    } else {
      [a, b] = candidates[bestIdx]
    }
  }
  return path
}

/* ── The claims a reader might repeat, and whether they hold ─────── */

export const CLAIMS = [
  {
    id: 'advantage',
    claim: 'VQAs are proven to outperform the best classical algorithms.',
    holds: false,
    why: 'No VQA carries a proof of quantum advantage on a problem of practical interest. VQE and QAOA are heuristics: they run on hardware that exists, and their case is compatibility with that hardware, not a demonstrated speedup over the best classical methods.',
  },
  {
    id: 'more-params',
    claim: 'A more expressive ansatz, with more parameters, is always a better choice.',
    holds: false,
    why: 'The expressibility figure in this chapter shows an entangling ansatz reaches further across Hilbert space, and the plateau figure shows that very reach is what drives its gradients toward zero as the circuit grows. Expressibility and trainability pull in opposite directions, not the same one.',
  },
  {
    id: 'shape',
    claim: 'VQE, QAOA, and a variational classifier are three unrelated algorithms.',
    holds: false,
    why: 'All three run the same loop: a parameterized circuit prepares a state, a measurement turns it into a number, a classical optimizer updates the parameters, and the cycle repeats. What differs is what plays the role of the cost function, not the shape of the loop itself.',
  },
  {
    id: 'gradient-free-cheap',
    claim: 'A gradient-free optimizer is the cheap option, since it needs no extra circuits for a gradient.',
    holds: false,
    why: 'The pattern-search figure spends four evaluations per step trying directions and keeps none of them as a reusable gradient, while a parameter-shift gradient spends two evaluations per parameter and returns an exact direction. Gradient-free search often costs more evaluations overall, not fewer; its appeal is robustness to a landscape a gradient cannot be trusted on, not economy.',
  },
  {
    id: 'plateau-fatal',
    claim: 'A barren plateau means a VQA can never be trained at scale.',
    holds: false,
    why: 'It means a generic, deep, hardware-efficient ansatz cannot be trained at scale with a global observable and random initialization. Local observables, shallower circuits, problem-inspired ansätze, and structured initializations each avoid part of the effect; none of them is a proof the effect is gone, which is exactly why this is listed among the field\'s open questions.',
  },
  {
    id: 'nisq-forever',
    claim: 'VQAs are a permanent fixture, useful on any hardware, forever.',
    holds: false,
    why: 'VQAs are built around the constraints of noisy, non-error-corrected devices: short circuits, and a loop that only ever needs one circuit to survive at a time. Whether the same architecture stays useful once fault-tolerant hardware exists is one of the field\'s genuinely open questions, not a settled fact either way.',
  },
]

export const FACTS = [
  { k: 'The shared loop', v: 'Prepare a parameterized state, measure a cost, optimize classically, repeat' },
  { k: 'What differs between VQAs', v: 'Only what plays the cost: an energy, a cut count, a classification loss' },
  { k: 'The ansatz', v: 'Fixes the reachable states outright; the optimizer can only search inside it' },
  { k: 'Expressive and trainable', v: 'Pull against each other, not together' },
  { k: 'The classical half', v: 'Ordinary optimization, run on ordinary hardware, at a cost measured in circuit evaluations' },
  { k: 'Status', v: 'A family of heuristics built for NISQ hardware, with no proven quantum advantage' },
]
