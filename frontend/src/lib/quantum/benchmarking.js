// Benchmarking numerics for the benchmarking chapter (RB, XEB and quantum
// volume), its figures and BenchmarkLab. Pure JS, seeded.
//
// Built on two research modules, imported and never changed:
//  - lib/research/pulseControl.js: the 24 single-qubit Cliffords
//    (`cliffords()`, each a 2 x 2 unitary with global phase removed), the
//    seeded generator and the RB fit S(m) = A p^m + B (`fitDecay`).
//  - lib/research/rcsXeb.js: random circuits with Pauli errors inside them,
//    linear XEB and Google's digital error model (`runNoisy`,
//    `predictedFidelity`, `exactXEB`, `idealDistribution`).
//
// One qubit is tracked as a Bloch vector. Every channel used here is unital
// (it maps I/2 to itself), so a channel is a real 3 x 3 matrix acting on the
// Bloch vector: a Clifford is a rotation O_C, depolarising noise with
// parameter p is p I, and an over-rotation by θ about x is a rotation R_x(θ).
//
// Conventions, used everywhere in the chapter:
//  - depolarising parameter p: Λ(ρ) = p ρ + (1 − p) I/d;
//  - error per gate r = 1 − F_avg = (d − 1)(1 − p)/d, so r = (1 − p)/2 for a
//    qubit;
//  - SPAM: the qubit is prepared flipped with probability ε and each readout
//    is flipped with probability ε.
//
// Quantum volume is implemented here (Cross, Bishop, Sheldon, Nation and
// Gambetta 2019): square model circuits, d = n layers of a random qubit
// permutation followed by Haar-random SU(4) on each pair; heavy outputs are
// the bitstrings whose ideal probability is above the median. The noise is a
// simplified model, labelled as such in the chapter: each SU(4) is compiled to
// three CNOTs with all-to-all connectivity (no SWAPs), each CNOT fails with
// probability e2, and a failed circuit returns a uniformly random bitstring
// (global depolarising), so the output is f p + (1 − f)/2^n with
// f = (1 − e2)^(3 × gates). Heavy-output probability is computed exactly per
// circuit (infinite shots); the spread across circuits uses Cross et al.'s
// binomial σ = √(h(1 − h)/N).

import { cliffords, fitDecay, mulberry32, mixSeed } from '../research/pulseControl.js'
import { runNoisy, predictedFidelity, exactXEB, idealDistribution, SYCAMORE } from '../research/rcsXeb.js'

export { fitDecay, predictedFidelity }

// --- conversions ---------------------------------------------------------------------------

/** Error per gate from the depolarising parameter: r = (d − 1)(1 − p)/d. */
export const errorFromP = (p, d = 2) => ((d - 1) * (1 - p)) / d
/** The inverse: p = 1 − d r/(d − 1). */
export const pFromError = (r, d = 2) => 1 - (d * r) / (d - 1)
/** Average gate fidelity from process (entanglement) fidelity: (d F_e + 1)/(d + 1). */
export const avgFromProcess = (Fe, d = 2) => (d * Fe + 1) / (d + 1)
/** Process fidelity from average gate fidelity. */
export const processFromAvg = (Fa, d = 2) => ((d + 1) * Fa - 1) / d

// --- 3 x 3 real helpers ----------------------------------------------------------------------

const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const mul3 = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]))
const apply3 = (A, v) => A.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2])
const transpose3 = (A) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[j][i]))
const scale3 = (A, s) => A.map((row) => row.map((x) => x * s))
const add3 = (A, B) => A.map((row, i) => row.map((x, j) => x + B[i][j]))

/** Rotation of the Bloch vector by θ about x: the coherent over-rotation. */
export function rotX(theta) {
  const c = Math.cos(theta), s = Math.sin(theta)
  return [[1, 0, 0], [0, c, -s], [0, s, c]]
}

// Bloch matrix of a 2 x 2 unitary U (entries [re, im], row-major a, b, c, d):
// O_ij = ½ Tr(σ_i U σ_j U†).
const SIG = [
  [[0, 0], [1, 0], [1, 0], [0, 0]],
  [[0, 0], [0, -1], [0, 1], [0, 0]],
  [[1, 0], [0, 0], [0, 0], [-1, 0]],
]
const cm = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c]
const mm = (A, B) => [
  [cm(A[0], B[0]), cm(A[1], B[2])], [cm(A[0], B[1]), cm(A[1], B[3])],
  [cm(A[2], B[0]), cm(A[3], B[2])], [cm(A[2], B[1]), cm(A[3], B[3])],
].map(([x, y]) => [x[0] + y[0], x[1] + y[1]])
const dag = (U) => [[U[0][0], -U[0][1]], [U[2][0], -U[2][1]], [U[1][0], -U[1][1]], [U[3][0], -U[3][1]]]

export function blochMatrix(U) {
  const Ud = dag(U)
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => {
    const M = mm(SIG[i], mm(U, mm(SIG[j], Ud)))
    return (M[0][0] + M[3][0]) / 2
  }))
}

let CLIFF3 = null
/** The 24 single-qubit Cliffords as Bloch rotations. */
export function cliffordRotations() {
  if (!CLIFF3) CLIFF3 = cliffords().map((c) => blochMatrix(c.U))
  return CLIFF3
}

function cliffordIndexOf(O) {
  const C = cliffordRotations()
  let best = 0, bestD = Infinity
  C.forEach((M, k) => {
    let d = 0
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d += Math.abs(M[i][j] - O[i][j])
    if (d < bestD) { bestD = d; best = k }
  })
  return best
}

// --- noise channels on one qubit ------------------------------------------------------------

/**
 * The noise after each gate: depolarising with error per gate rDep (so the
 * Bloch vector shrinks by 1 − 2 rDep), then an over-rotation by theta radians
 * about x. Returns its 3 x 3 Bloch matrix.
 */
export function noiseChannel({ rDep = 0, theta = 0 } = {}) {
  return scale3(rotX(theta), pFromError(rDep))
}

/** Average gate fidelity of a unital qubit channel: ½ + Tr(M)/6. */
export const avgFidelityOf = (M) => 0.5 + (M[0][0] + M[1][1] + M[2][2]) / 6

/** Error per gate r = 1 − F_avg of the noise channel. */
export const errorOf = (noise) => 1 - avgFidelityOf(noiseChannel(noise))

/** The over-rotation alone: r = (1 − cos θ)/3. */
export const overRotationError = (theta) => (1 - Math.cos(theta)) / 3

/**
 * Twirl a channel over the Clifford group: the average of O_C^T M O_C over
 * the 24 Cliffords. For any unital qubit channel the result is p I with
 * p = Tr(M)/3, so the twirled channel is depolarising with the same F_avg.
 */
export function twirl(M) {
  const C = cliffordRotations()
  let acc = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (const O of C) acc = add3(acc, mul3(transpose3(O), mul3(M, O)))
  return scale3(acc, 1 / C.length)
}

/**
 * Infidelity after the same gate's noise is applied m times with no
 * twirling, for a state on the y axis of the Bloch sphere (where an x
 * over-rotation shows): the vector turns by mθ and shrinks by p^m, so the
 * infidelity is (1 − p^m cos mθ)/2. A coherent error grows like m² for small
 * mθ; a depolarising one grows like m.
 */
export function repeatedInfidelity(m, { rDep = 0, theta = 0 } = {}) {
  const p = pFromError(rDep)
  return (1 - p ** m * Math.cos(m * theta)) / 2
}

// --- SPAM -------------------------------------------------------------------------------

/** The RB amplitude for the SPAM model: A = (1 − 2ε)²/2, with B = ½. */
export const spamA = (eps) => ((1 - 2 * eps) ** 2) / 2
export const SPAM_B = 0.5

/** Ideal survival curve A p^m + B for a depolarising error r and SPAM ε. */
export const survivalCurve = (m, r, eps) => spamA(eps) * pFromError(r) ** m + SPAM_B

/**
 * Error read directly from one application of an X gate: prepare |0⟩, apply
 * X (with depolarising error r), measure, count the wrong answers. The SPAM
 * error ε enters twice and swamps r.
 */
export function directError(r, eps) {
  return 0.5 - ((1 - 2 * eps) ** 2) * pFromError(r) / 2
}

// --- randomised benchmarking --------------------------------------------------------------

export const RB_DEFAULT_LENGTHS = [1, 25, 50, 100, 200, 350, 500, 750, 1000, 1500]
export const RB_SHORT_LENGTHS = [1, 10, 25, 50, 75, 100, 150, 200]

function binomial(n, q, rng) {
  if (!n) return q
  let k = 0
  for (let i = 0; i < n; i++) if (rng() < q) k++
  return k / n
}

/**
 * Simulate randomised benchmarking on one qubit.
 *  noise: { rDep, theta } after every Clifford;
 *  eps: SPAM error (prep flip and readout flip, each with probability eps);
 *  interleave: optional { rDep, theta } noise of a target gate, which is the
 *    Clifford X (index found from its Bloch matrix), applied after every
 *    random Clifford;
 *  shots: measurements per sequence (0 means the exact survival).
 * Returns per-length mean survivals, the fit and the true r.
 */
export function simulateRB({
  noise = { rDep: 0.002, theta: 0 }, eps = 0, lengths = RB_DEFAULT_LENGTHS, sequences = 30, shots = 100, seed = 1, interleave = null,
} = {}) {
  const C = cliffordRotations()
  const N = noiseChannel(noise)
  const XG = [[1, 0, 0], [0, -1, 0], [0, 0, -1]] // the X gate as a Bloch rotation
  const NG = interleave ? noiseChannel(interleave) : null
  const rng = mulberry32(mixSeed(seed, interleave ? 31 : 17))
  const points = lengths.map((m) => {
    let sum = 0
    const each = []
    for (let s = 0; s < sequences; s++) {
      let v = [0, 0, 1 - 2 * eps]
      let ideal = I3()
      const step = (O, chan) => { v = apply3(chan, apply3(O, v)); ideal = mul3(O, ideal) }
      for (let i = 0; i < m; i++) {
        step(C[Math.floor(rng() * C.length)], N)
        if (NG) step(XG, NG)
      }
      step(C[cliffordIndexOf(transpose3(ideal))], N)
      const exact = 0.5 + (1 - 2 * eps) * v[2] / 2
      const y = binomial(shots, exact, rng)
      each.push(y)
      sum += y
    }
    return { m, survival: sum / sequences, each }
  })
  const fit = fitDecay(points.map((p) => p.m), points.map((p) => p.survival))
  const pTrue = pFromError(errorOf(noise)) * (NG ? pFromError(errorOf(interleave)) : 1)
  return { points, fit: { ...fit, r: errorFromP(fit.p) }, pTrue, rTrue: errorFromP(pTrue) }
}

/**
 * Interleaved RB estimate of one gate's error (Magesan et al. 2012):
 *   r_gate ≈ (d − 1)(1 − p_int/p)/d,
 * with the half-width E of the interval it guarantees:
 *   E = min{ (d − 1)(|p − p_int/p| + (1 − p))/d,
 *            2(d² − 1)(1 − p)/(p d²) + 4 √(1 − p) √(d² − 1)/p }.
 */
export function interleavedEstimate(p, pInt, d = 2) {
  const r = ((d - 1) * (1 - pInt / p)) / d
  const E1 = ((d - 1) * (Math.abs(p - pInt / p) + (1 - p))) / d
  const E2 = (2 * (d * d - 1) * (1 - p)) / (p * d * d) + (4 * Math.sqrt(1 - p) * Math.sqrt(d * d - 1)) / p
  const E = Math.min(E1, E2)
  return { r, E, low: Math.max(0, r - E), high: r + E }
}

/** Reference and interleaved runs with the same Clifford noise, and the estimate. */
export function simulateInterleaved({ noise, gate, eps = 0, lengths = RB_DEFAULT_LENGTHS, sequences = 30, shots = 100, seed = 1 }) {
  const ref = simulateRB({ noise, eps, lengths, sequences, shots, seed })
  const int = simulateRB({ noise, eps, lengths, sequences, shots, seed, interleave: gate })
  return { ref, int, estimate: interleavedEstimate(ref.fit.p, int.fit.p), rGateTrue: errorOf(gate) }
}

// --- XEB ---------------------------------------------------------------------------------

/**
 * F_XEB of a sampler that returns the ideal distribution with probability f
 * and a uniformly random bitstring otherwise: raw = f (2^n Σp² − 1), which is
 * f once the output is Porter-Thomas (2^n Σp² = 2); normalised = f exactly.
 */
export function xebUnderDepolarising(probs, f) {
  const D = probs.length
  const q = probs.map((p) => f * p + (1 - f) / D)
  return exactXEB(probs, q)
}

/** The ideal distribution of one seeded random circuit (rcsXeb.js). */
export const xebCircuit = (n, depth, seed = 1) => idealDistribution(n, depth, seed)

/**
 * A seeded XEB experiment on rcsXeb.js's brickwork circuits with Pauli errors
 * inside them: one-qubit error e1, two-qubit (CZ) error e2. Returns the
 * normalised F_XEB, its standard error, the true fidelity and the digital
 * model's prediction ∏(1 − e).
 */
export function xebRun({ n = 6, depth = 8, e1 = 0.001, e2 = 0.01, trajectories = 400, seed = 1 }) {
  return runNoisy({ n, depth, e1, e2, er: 0, trajectories, shotsPerTrajectory: 8, seed, circuitSeed: 1, instances: 4 })
}

export { SYCAMORE }
/** Arute et al. 2019's digital-model prediction for the 53-qubit, 20-cycle circuit. */
export const sycamoreFidelity = () => predictedFidelity(SYCAMORE.oneQ, SYCAMORE.twoQ, SYCAMORE.e1, SYCAMORE.e2, SYCAMORE.er, SYCAMORE.n)

// --- layer fidelity ------------------------------------------------------------------------

/**
 * Layer fidelity of a chain of N qubits (McKay et al. 2023, simplified): the
 * N − 1 two-qubit gates of the chain, in two layers, each with process
 * fidelity f2, and every qubit idling or driven in both layers with process
 * fidelity f1 per layer. LF is the product; the error per layered gate is
 * EPLG = 1 − LF^(1/(N − 1)).
 */
export function layerFidelity({ N, f2, f1 = 1 }) {
  const twoQ = N - 1
  const LF = f2 ** twoQ * f1 ** (2 * N)
  return { LF, twoQ, eplg: 1 - LF ** (1 / twoQ) }
}

// --- quantum volume ------------------------------------------------------------------------

export const QV_THRESHOLD = 2 / 3
export const QV_ASYMPTOTE = (1 + Math.LN2) / 2
export const CNOTS_PER_SU4 = 3

function gauss(rng) {
  const u = Math.max(rng(), 1e-300)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

/** A Haar-random 4 x 4 unitary (Mezzadri: Gram-Schmidt of a complex Gaussian matrix). Columns as [re[], im[]]. */
export function haarU4(rng) {
  const cols = []
  for (let j = 0; j < 4; j++) {
    const re = [0, 0, 0, 0].map(() => gauss(rng))
    const im = [0, 0, 0, 0].map(() => gauss(rng))
    for (const [qr, qi] of cols) {
      // projection <q, v> = Σ conj(q) v
      let pr = 0, pi = 0
      for (let k = 0; k < 4; k++) { pr += qr[k] * re[k] + qi[k] * im[k]; pi += qr[k] * im[k] - qi[k] * re[k] }
      for (let k = 0; k < 4; k++) { re[k] -= pr * qr[k] - pi * qi[k]; im[k] -= pr * qi[k] + pi * qr[k] }
    }
    let nrm = 0
    for (let k = 0; k < 4; k++) nrm += re[k] ** 2 + im[k] ** 2
    nrm = Math.sqrt(nrm)
    cols.push([re.map((x) => x / nrm), im.map((x) => x / nrm)])
  }
  return cols
}

function applyU4(re, im, n, a, b, U) {
  const ma = 1 << a, mb = 1 << b
  for (let i = 0; i < (1 << n); i++) {
    if (i & ma || i & mb) continue
    const idx = [i, i | ma, i | mb, i | ma | mb] // local index: bit0 = qubit a, bit1 = qubit b
    const xr = idx.map((k) => re[k]), xi = idx.map((k) => im[k])
    for (let r = 0; r < 4; r++) {
      let sr = 0, si = 0
      for (let c = 0; c < 4; c++) {
        const ur = U[c][0][r], ui = U[c][1][r]
        sr += ur * xr[c] - ui * xi[c]
        si += ur * xi[c] + ui * xr[c]
      }
      re[idx[r]] = sr
      im[idx[r]] = si
    }
  }
}

/** One square model circuit's ideal output distribution: n qubits, n layers. */
export function qvCircuitProbs(n, rng) {
  const D = 1 << n
  const re = new Float64Array(D), im = new Float64Array(D)
  re[0] = 1
  for (let layer = 0; layer < n; layer++) {
    const perm = [...Array(n).keys()]
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]] }
    for (let k = 0; k + 1 < n; k += 2) applyU4(re, im, n, perm[k], perm[k + 1], haarU4(rng))
  }
  const p = new Float64Array(D)
  for (let i = 0; i < D; i++) p[i] = re[i] ** 2 + im[i] ** 2
  return p
}

/** Ideal heavy-output probability: the total probability above the median. */
export function heavyOutputProbability(probs) {
  const sorted = [...probs].sort((a, b) => a - b)
  const D = sorted.length
  const median = (sorted[D / 2 - 1] + sorted[D / 2]) / 2
  let h = 0
  for (const p of probs) if (p > median) h += p
  return h
}

/** Two-qubit gates in one model circuit: n layers of ⌊n/2⌋ SU(4), three CNOTs each. */
export const qvCnots = (n) => CNOTS_PER_SU4 * n * Math.floor(n / 2)

/** Circuit fidelity under the global-depolarising model. */
export const qvFidelity = (n, e2) => (1 - e2) ** qvCnots(n)

/** Heavy-output probability under the model: f h + (1 − f)/2. */
export const noisyHeavy = (hIdeal, f) => f * hIdeal + (1 - f) / 2

/** The smallest circuit fidelity that lifts h above 2/3: f > (2/3 − ½)/(h − ½). */
export const fidelityNeeded = (hIdeal) => (QV_THRESHOLD - 0.5) / (hIdeal - 0.5)

const IDEAL_CACHE = new Map()
/** Ideal heavy-output probabilities of `circuits` seeded model circuits. */
export function idealHeavies(n, circuits = 100, seed = 1) {
  const key = `${n}:${circuits}:${seed}`
  if (!IDEAL_CACHE.has(key)) {
    const rng = mulberry32(mixSeed(seed, n, 101))
    const out = []
    for (let c = 0; c < circuits; c++) out.push(heavyOutputProbability(qvCircuitProbs(n, rng)))
    IDEAL_CACHE.set(key, out)
  }
  return IDEAL_CACHE.get(key)
}

/**
 * The quantum volume test at width n: mean heavy-output probability over the
 * circuits, σ = √(h(1 − h)/N), pass when h − 2σ > 2/3.
 */
export function qvTest({ n, e2, circuits = 100, seed = 1 }) {
  const hs = idealHeavies(n, circuits, seed)
  const hIdeal = hs.reduce((a, b) => a + b, 0) / hs.length
  const f = qvFidelity(n, e2)
  const h = noisyHeavy(hIdeal, f)
  const sigma = Math.sqrt((h * (1 - h)) / circuits)
  const lower = h - 2 * sigma
  return { n, e2, f, cnots: qvCnots(n), hIdeal, h, sigma, lower, pass: lower > QV_THRESHOLD }
}

/** Largest passing width from 2 to nMax (0 if none) and QV = 2^n. */
export function quantumVolume({ e2, nMax = 6, circuits = 100, seed = 1 }) {
  const rows = []
  let best = 0
  for (let n = 2; n <= nMax; n++) {
    const t = qvTest({ n, e2, circuits, seed })
    rows.push(t)
    if (t.pass) best = n
  }
  return { rows, n: best, qv: best ? 2 ** best : 1 }
}
