/**
 * The research chapter's arithmetic: Quantum Machine Learning.
 *
 * The VQA chapter already established the shared loop: prepare, measure,
 * optimize, repeat. A QML pipeline runs that loop with one extra step in
 * front of it, encoding classical data into a quantum state, and this
 * chapter's job is to say what is true of that extra step and of the loop
 * once it is reading a classification loss instead of an energy or a cut
 * count. Nothing here re-derives the VQA loop; VqaLoopTable and
 * PlateauDepth already did that work.
 *
 * Four things are computed, each against the project's own statevector
 * engine through registerMath.js, and each pinned exactly or in closed form
 * in qmlSurvey.test.js.
 *
 *  - `fourierMagnitudes` measures how many times an input is re-encoded into
 *    a circuit sets the richest function of that input the circuit can
 *    represent, following Schuld, Sweke and Meyer's 2020 result that a
 *    single-qubit encoding gate contributes frequencies -1, 0, +1 to the
 *    output and that repeating the encoding L times bounds the accessible
 *    frequencies at L. This is provable, not just observed, and the test
 *    checks it as an exact bound rather than a trend.
 *  - `gramMatrix` builds an actual kernel matrix, quantum and classical, on
 *    a small toy dataset with the same simulator every other chapter's
 *    figures use, rather than narrating what a kernel is.
 *  - `kernelAlignment` scores each of those two kernels against the toy
 *    dataset's own labels, the standard proxy for how much a kernel's
 *    geometry has to do with generalizing on this particular problem.
 *  - `qmlPlateauPoint` extends the same gradient-variance measurement the
 *    VQE and VQA chapters use to a circuit that re-uploads data at every
 *    layer, so the cost of the expressivity `fourierMagnitudes` measures can
 *    be read off directly, on the same axis.
 *
 * The provable, robust separation between a quantum and a classical kernel
 * that this chapter's kernel figure deliberately does not find lives in
 * lib/research/provableQML.js, wired to the Provable QML research studio.
 * That construction uses a specially built discrete-log dataset designed to
 * be hard for a classical learner; this chapter's toy dataset is ordinary,
 * on purpose, because the honest fact about quantum kernels on ordinary data
 * is that nothing here guarantees they beat a classical one.
 */

import { circuitOf, run } from './registerMath.js'
import { fidelity, mulberry32 } from './vqaSurvey.js'
import { globalZ, localZ } from './vqe.js'

export { mulberry32 }

/* ── Encoding: how many times data is re-uploaded sets the richest function ── */

/**
 * One qubit, `layers` repeats of: encode x, then two trainable rotations.
 *
 * The encoding gate is always RY(x). What varies between layers is only the
 * trainable angles either side of it, which is what "data re-uploading"
 * means: the same classical number x is fed back into the circuit at every
 * layer, interleaved with parameters an optimizer controls.
 */
export function reuploadSteps(x, weights, layers) {
  const steps = []
  let p = 0
  for (let l = 0; l < layers; l += 1) {
    steps.push(['RY', 0, [], x])
    steps.push(['RZ', 0, [], weights[p++]])
    steps.push(['RY', 0, [], weights[p++]])
  }
  return steps
}

/** <Z> of the one-qubit re-upload circuit, as a function of the encoded input x. */
export function reuploadExpZ(x, weights, layers) {
  return run(circuitOf(1, reuploadSteps(x, weights, layers))).reducedStates[0].z
}

/**
 * The magnitude of each integer Fourier coefficient of `reuploadExpZ`, over
 * one period x in [0, 2*pi).
 *
 * A trigonometric polynomial's coefficients are recovered exactly by this
 * discrete Fourier sum whenever the sampling rate exceeds twice the highest
 * frequency present, which `N` is chosen to guarantee here. `reuploadExpZ`
 * with `layers` repeats of a single RY(x) encoding is, for any fixed
 * weights, exactly such a polynomial with no frequency above `layers`: the
 * generator of RY has eigenvalues +-1/2, and composing `layers` copies of it
 * can only ever produce a sum of `layers` terms each +-1, an integer no
 * larger than `layers` in size. The trainable rotations between encodings
 * reshuffle how much weight lands on each frequency; they cannot add a new
 * one.
 */
export function fourierMagnitudes(weights, layers, maxFreq, N = 64) {
  const samples = Array.from({ length: N }, (_, k) => reuploadExpZ((2 * Math.PI * k) / N, weights, layers))
  const mags = []
  for (let m = 0; m <= maxFreq; m += 1) {
    let re = 0
    let im = 0
    for (let k = 0; k < N; k += 1) {
      const angle = (2 * Math.PI * m * k) / N
      re += samples[k] * Math.cos(angle)
      im += samples[k] * Math.sin(angle)
    }
    mags.push({ freq: m, mag: Math.hypot(re, im) / N })
  }
  return mags
}

/** A fixed, arithmetic-progression set of trainable weights, generous enough for up to 16 layers. */
export function fixedWeights(count) {
  return Array.from({ length: count }, (_, i) => 0.31 + 0.417 * i)
}

export const ENCODING_LAYER_STEPS = [1, 2, 3, 4, 6, 8]

/* ── Kernels: a real Gram matrix, quantum and classical, on ordinary data ── */

/**
 * A small toy dataset: two classes of eight points each, offset by roughly
 * half a period so a single-frequency feature map already separates them.
 * Deliberately not adversarial. The provable-advantage construction lives
 * with the Provable QML studio and is not reproduced here.
 */
export function toyDataset() {
  const classA = [0.15, 0.30, 0.45, 0.60, 0.20, 0.50, 0.35, 0.55]
  const classB = [2.60, 2.75, 2.90, 3.05, 2.65, 2.95, 2.80, 3.00]
  const xs = [...classA, ...classB]
  const labels = [...classA.map(() => 1), ...classB.map(() => -1)]
  return { xs, labels }
}

/** Two qubits, a small IQP-style feature map: encode, entangle, encode again. */
export function featureMapSteps(x) {
  return [
    ['RY', 0, [], x],
    ['RY', 1, [], x],
    ['CZ', 1, [0]],
    ['RY', 0, [], x],
    ['RY', 1, [], x],
  ]
}

/** The quantum feature-map state for one input. */
export function featureState(x) {
  return run(circuitOf(2, featureMapSteps(x))).statevector
}

/** |<phi(x)|phi(x')>|^2 for the quantum feature map above. */
export function quantumKernel(x, xp) {
  return fidelity(featureState(x), featureState(xp))
}

/** An ordinary RBF kernel on the raw scalar input, for comparison. */
export function classicalKernel(x, xp, gamma = 1) {
  return Math.exp(-gamma * (x - xp) ** 2)
}

/** The Gram matrix of a kernel function over the toy dataset's inputs. */
export function gramMatrix(kernelFn, xs) {
  return xs.map((xi) => xs.map((xj) => kernelFn(xi, xj)))
}

/** Mean kernel value within same-label pairs, and across different-label pairs (diagonal excluded). */
export function classSeparation(K, labels) {
  let withinSum = 0
  let withinCount = 0
  let betweenSum = 0
  let betweenCount = 0
  for (let i = 0; i < labels.length; i += 1) {
    for (let j = 0; j < labels.length; j += 1) {
      if (i === j) continue
      if (labels[i] === labels[j]) { withinSum += K[i][j]; withinCount += 1 } else { betweenSum += K[i][j]; betweenCount += 1 }
    }
  }
  return { within: withinSum / withinCount, between: betweenSum / betweenCount }
}

/**
 * Kernel-target alignment: how much a kernel's geometry already agrees with
 * the labels, the standard cheap proxy used in the literature for whether a
 * kernel is likely to generalize on a given problem before any training
 * happens at all. 1 is perfect agreement, 0 is none.
 */
export function kernelAlignment(K, labels) {
  const n = labels.length
  let num = 0
  let knorm = 0
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      num += K[i][j] * labels[i] * labels[j]
      knorm += K[i][j] * K[i][j]
    }
  }
  return num / (Math.sqrt(knorm) * n)
}

/* ── Trainability of a re-uploading circuit ─────────────────────────── */

/** `n` qubits, `layers` repeats of: encode a fixed per-qubit feature, then trainable rotations, then a ring of CZ. */
export function qmlReuploadAnsatz(n, layers, x, params) {
  const steps = []
  let p = 0
  for (let l = 0; l < layers; l += 1) {
    for (let q = 0; q < n; q += 1) steps.push(['RY', q, [], x[q]])
    for (let q = 0; q < n; q += 1) steps.push(['RY', q, [], params[p++]])
    for (let q = 0; q < n; q += 1) steps.push(['RZ', q, [], params[p++]])
    for (let q = 0; q < n - 1; q += 1) steps.push(['CZ', q + 1, [q]])
  }
  return steps
}

/** How many trainable angles that ansatz has. */
export const qmlParamCount = (n, layers) => 2 * n * layers

/** A fixed per-qubit feature vector, distinct values so no two qubits see the same input. */
export function fixedFeature(n) {
  return Array.from({ length: n }, (_, q) => 0.2 + 0.35 * q)
}

/**
 * The same gradient-variance measurement the VQE and VQA chapters use
 * (draw random parameters, take one exact parameter-shift derivative,
 * report the spread across draws), run here on a circuit that re-uploads
 * data at every layer instead of a plain hardware-efficient ansatz. `layers`
 * plays the same role `fourierMagnitudes` sweeps: more re-uploading layers
 * make the circuit represent richer functions of the input, and this
 * measures what that costs in gradient variance, for a single-qubit
 * (local) readout against a whole-register (global) one.
 */
export function qmlPlateauPoint(n, layers, { samples = 24, seed = 4242 } = {}) {
  const rng = mulberry32(seed + n * 1000 + layers)
  const x = fixedFeature(n)
  const count = qmlParamCount(n, layers)
  const globals = []
  const locals = []
  for (let s = 0; s < samples; s += 1) {
    const params = Array.from({ length: count }, () => rng() * 2 * Math.PI)
    const k = Math.floor(rng() * count)
    const plus = params.slice()
    const minus = params.slice()
    plus[k] += Math.PI / 2
    minus[k] -= Math.PI / 2
    const rp = run(circuitOf(n, qmlReuploadAnsatz(n, layers, x, plus)))
    const rm = run(circuitOf(n, qmlReuploadAnsatz(n, layers, x, minus)))
    globals.push((globalZ(rp, n) - globalZ(rm, n)) / 2)
    locals.push((localZ(rp) - localZ(rm)) / 2)
  }
  return { n, layers, samples, globalVar: variance(globals), localVar: variance(locals) }
}

function variance(values) {
  if (!values.length) return 0
  const mean = values.reduce((t, v) => t + v, 0) / values.length
  return values.reduce((t, v) => t + (v - mean) ** 2, 0) / values.length
}

export const QML_PLATEAU_WIDTH = 4
export const QML_PLATEAU_LAYER_STEPS = [1, 2, 4, 6, 8, 12, 16]

/* ── The claims a reader might repeat, and whether they hold ─────────── */

export const QML_CLAIMS = [
  {
    id: 'more-uploads-free',
    claim: 'Re-uploading data more times always makes a QML model better.',
    holds: false,
    why: 'The frequency-spectrum figure shows more re-uploading layers let a circuit represent richer functions of the input, exactly as more terms in a Fourier series let it fit a more complicated curve. The trainability figure shows that same richness driving the gradient toward zero, the identical trade the VQA chapter\'s ansatz-expressibility and barren-plateau figures already found for a generic ansatz, now shown for the encoding itself.',
  },
  {
    id: 'kernel-always-wins',
    claim: 'A quantum kernel is automatically better than a classical one because it uses a bigger feature space.',
    holds: false,
    why: 'This chapter\'s own Gram matrices, computed on an ordinary toy dataset with no adversarial structure, show a quantum feature map separating the two classes about as well as a plain classical RBF kernel does, and the kernel-alignment figure scores them comparably. A provable, robust separation exists, but it needs a dataset built for it: the Provable QML studio\'s discrete-log construction, not an arbitrary quantum feature map on arbitrary data.',
  },
  {
    id: 'qml-reuses-loop',
    claim: 'Variational QML is a separate architecture from VQE and QAOA.',
    holds: false,
    why: 'It runs the identical loop the VQA chapter names: a parameterized circuit prepares a state, a measurement turns it into a number, a classical optimizer updates the parameters. The only new piece in front of that loop is the encoding step that turns a classical input into the state the loop starts from.',
  },
  {
    id: 'alignment-guarantees-generalization',
    claim: 'A kernel with high alignment to the training labels is guaranteed to generalize to new data.',
    holds: false,
    why: 'Alignment is computed from the training labels alone, so a kernel can score well on the data it was measured against and still generalize poorly on data it was not, particularly once the model is expressive enough to fit noise in the training labels. Alignment is a cheap proxy worth checking before training, not a generalization guarantee.',
  },
  {
    id: 'exponential-space-advantage',
    claim: 'An exponentially large Hilbert space automatically gives quantum models an exponential representational advantage.',
    holds: false,
    why: 'A kernel or a model living in an exponentially large space can still be evaluated efficiently only through simple quantities, inner products and expectation values, that a classical algorithm may also be able to approximate efficiently for a specific feature map. Whether a given quantum feature map resists classical simulation has to be argued case by case; it is not a free consequence of the space being large.',
  },
]

export const QML_FACTS = [
  { k: 'The pipeline', v: 'Encode a classical input, run the VQA loop, read out a prediction' },
  { k: 'What encoding buys', v: 'Each re-upload of the input adds one more accessible frequency to the model\'s output' },
  { k: 'What it costs', v: 'The same expressivity that adds frequencies also drives gradient variance toward zero' },
  { k: 'Quantum kernels', v: 'Inner products between encoded states; not automatically better than a classical kernel on ordinary data' },
  { k: 'The provable case', v: 'Exists, on a dataset built for it, not on an arbitrary problem' },
  { k: 'Status', v: 'A family of heuristics, same as VQE and QAOA, with the added, unresolved question of whether classical ML ever needs the help' },
]
