// Numerics for the cluster-state-mbqc project (the Course 13 capstone) and
// its lab, MbqcLab. Kept separate from mbqc.js, which serves the lesson, so
// the project's numbers are exactly the ones its code track prints.
//
// Conventions, the same as the code track:
//   * a state of n qubits is a vector of 2^n complex amplitudes, qubit 0 the
//     leftmost (most significant) bit;
//   * "measure qubit q at angle θ" is the basis (|0⟩ ± e^(−iθ)|1⟩)/√2, outcome
//     m = 0 for + and 1 for −. With that sign, one step of the wire applies
//     X^m H Rz(θ), where Rz(θ) = diag(e^(−iθ/2), e^(iθ/2)). This is the
//     lesson's convention (mbqc.js uses the same basis and outcome labels;
//     its Rz(θ) = diag(1, e^(iθ)) differs only by a global phase), checked in
//     mbqcProject.test.js;
//   * the five-qubit wire measures qubits 0 to 3 at (0, α, β, γ) and leaves
//     Rx(γ) Rz(β) Rx(α) on qubit 4, up to the byproduct X^x Z^z with
//     x = m1 ⊕ m3 and z = m0 ⊕ m2;
//   * adapting: qubit 1 flips its sign on m0, qubit 2 on m1, qubit 3 on m0 ⊕ m2.
//
// Complex numbers are [re, im] pairs; a state is { n, amp: [[re, im], ...] }.

import { seededRng } from './tomography.js'

export { seededRng }

const S2 = Math.SQRT1_2

// ── complex helpers ─────────────────────────────────────────────────────────
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const conj = (a) => [a[0], -a[1]]
const cexp = (t) => [Math.cos(t), Math.sin(t)]
const scale = (a, s) => [a[0] * s, a[1] * s]
const abs2 = (a) => a[0] * a[0] + a[1] * a[1]

/** The input qubit of code steps 3 to 6: cos(0.4)|0⟩ + e^(0.9i) sin(0.4)|1⟩. */
export const INPUT_PSI = [[Math.cos(0.4), 0], scale(cexp(0.9), Math.sin(0.4))]
/** Wire B's input in code step 6: cos(1)|0⟩ + e^(−0.5i) sin(1)|1⟩. */
export const INPUT_PSI_B = [[Math.cos(1.0), 0], scale(cexp(-0.5), Math.sin(1.0))]
/** The rotation of code steps 4 and 5: Rx(γ) Rz(β) Rx(α). */
export const DEFAULT_ANGLES = Object.freeze({ alpha: 0.6, beta: 1.1, gamma: -0.8 })
/** The theta of code step 3. */
export const TELEPORT_THETA = 0.7
/** Order the two-wire pattern measures its qubits in: a1, b1, a2, b2. */
export const PAIR_ORDER = [0, 3, 1, 4]

// ── one-qubit matrices ──────────────────────────────────────────────────────
const I2 = [[[1, 0], [0, 0]], [[0, 0], [1, 0]]]
export const MAT = {
  H: [[[S2, 0], [S2, 0]], [[S2, 0], [-S2, 0]]],
  X: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]],
  Z: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]],
}
export const rz = (t) => [[cexp(-t / 2), [0, 0]], [[0, 0], cexp(t / 2)]]
export const rx = (t) => [[[Math.cos(t / 2), 0], [0, -Math.sin(t / 2)]], [[0, -Math.sin(t / 2)], [Math.cos(t / 2), 0]]]

export function matMul(A, B) {
  const n = A.length
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    let s = [0, 0]
    for (let k = 0; k < n; k++) s = cadd(s, cmul(A[i][k], B[k][j]))
    return s
  }))
}
export const matVec = (A, v) => A.map((row) => row.reduce((s, a, k) => cadd(s, cmul(a, v[k])), [0, 0]))
const pow = (M, e) => (e ? M : I2)

/** |⟨a|b⟩|² for two normalised vectors. */
export function fidelity(a, b) {
  let s = [0, 0]
  for (let i = 0; i < a.length; i++) s = cadd(s, cmul(conj(a[i]), b[i]))
  return abs2(s)
}

// ── states ──────────────────────────────────────────────────────────────────
/** The tensor product of one-qubit states, qubit 0 first. */
export function productState(qubits) {
  let amp = [[1, 0]]
  for (const q of qubits) amp = amp.flatMap((a) => [cmul(a, q[0]), cmul(a, q[1])])
  return { n: qubits.length, amp }
}
const PLUS = [[S2, 0], [S2, 0]]
const bit = (i, q, n) => (i >> (n - 1 - q)) & 1

export function cz(state, a, b) {
  const { n } = state
  return { n, amp: state.amp.map((v, i) => (bit(i, a, n) && bit(i, b, n) ? scale(v, -1) : v)) }
}

export function apply1(state, U, q) {
  const { n } = state
  const amp = state.amp.map(() => [0, 0])
  for (let i = 0; i < amp.length; i++) {
    const b = bit(i, q, n)
    const j = i ^ (1 << (n - 1 - q))
    const [i0, i1] = b ? [j, i] : [i, j]
    amp[i] = cadd(cmul(U[b][0], state.amp[i0]), cmul(U[b][1], state.amp[i1]))
  }
  return { n, amp }
}

/** |+⟩ on n qubits, then CZ on each neighbouring pair. */
export function linearCluster(n) {
  let s = productState(Array.from({ length: n }, () => PLUS))
  for (let a = 0; a < n - 1; a++) s = cz(s, a, a + 1)
  return s
}

/** Code step 1: each basis label with its (real) amplitude. */
export function clusterAmplitudes(n) {
  return linearCluster(n).amp.map((a, i) => ({ bits: i.toString(2).padStart(n, '0'), amp: a[0] }))
}
export const negativeCount = (n) => clusterAmplitudes(n).filter((r) => r.amp < -1e-12).length

/** ⟨ψ|P|ψ⟩ for a product of Paulis given as { qubit: 'X' | 'Z' }. */
export function expectation(state, paulis) {
  let out = state
  for (const [q, p] of Object.entries(paulis)) out = apply1(out, MAT[p], Number(q))
  let s = [0, 0]
  for (let i = 0; i < out.amp.length; i++) s = cadd(s, cmul(conj(state.amp[i]), out.amp[i]))
  return s[0]
}

/** Code step 2: K_a = X_a Z_(a−1) Z_(a+1) on the n-qubit line, for every a. */
export function stabilizerExpectations(n) {
  const s = linearCluster(n)
  return Array.from({ length: n }, (_, a) => {
    const ops = { [a]: 'X' }
    if (a > 0) ops[a - 1] = 'Z'
    if (a < n - 1) ops[a + 1] = 'Z'
    return expectation(s, ops)
  })
}

/**
 * Measure qubit q at angle theta, keep outcome m. Returns the probability of m
 * and the normalised state of the other qubits (in their original order).
 */
export function measure(state, q, theta, m) {
  const { n } = state
  const bra = [[S2, 0], scale(cexp(theta), m ? -S2 : S2)]
  const amp = []
  for (let r = 0; r < 1 << (n - 1); r++) {
    const hi = r >> (n - 1 - q)
    const lo = r & ((1 << (n - 1 - q)) - 1)
    const i0 = (hi << (n - q)) | lo
    const i1 = i0 | (1 << (n - 1 - q))
    amp.push(cadd(cmul(bra[0], state.amp[i0]), cmul(bra[1], state.amp[i1])))
  }
  const p = amp.reduce((s, a) => s + abs2(a), 0)
  return { p, state: { n: n - 1, amp: p > 0 ? amp.map((a) => scale(a, 1 / Math.sqrt(p))) : amp } }
}

/** Code step 3: one-bit teleportation. */
export function teleport(theta = TELEPORT_THETA, m = 0, psi = INPUT_PSI) {
  const { p, state } = measure(cz(productState([psi, PLUS]), 0, 1), 0, theta, m)
  const target = matVec(matMul(pow(MAT.X, m), matMul(MAT.H, rz(theta))), psi)
  const wrong = matVec(matMul(pow(MAT.X, m), matMul(MAT.H, rz(-theta))), psi)
  return { p, output: state.amp, fidelity: fidelity(target, state.amp), fidelityWrongSign: fidelity(wrong, state.amp) }
}

// ── the five-qubit wire ─────────────────────────────────────────────────────
export const targetRotation = ({ alpha, beta, gamma }) => matMul(rx(gamma), matMul(rz(beta), rx(alpha)))
export const wireAngles = ({ alpha, beta, gamma }) => [0, alpha, beta, gamma]

/** The X part of the byproduct reaching qubit k (0 to 3), from earlier outcomes. */
export function flipBit(k, earlier) {
  if (k === 1) return earlier[0]
  if (k === 2) return earlier[1]
  if (k === 3) return earlier[0] ^ earlier[2]
  return 0
}

/** The frame (x, z) after the outcomes so far: the byproduct is X^x Z^z. */
export function wireFrame(ms) {
  let x = 0
  let z = 0
  for (const m of ms) [x, z] = [z ^ m, x]
  return { x, z }
}

/**
 * Run the wire with the outcomes given so far (0 to 4 of them). Returns each
 * step (base angle, angle used, probability, outcome, frame after it), the
 * probability that the next outcome is 0, and once all four are in, the
 * corrected output and its fidelity with the target rotation on psi.
 */
export function runWire({ angles = DEFAULT_ANGLES, outcomes = [], adapt = true, psi = INPUT_PSI } = {}) {
  let state = productState([psi, PLUS, PLUS, PLUS, PLUS])
  for (let a = 0; a < 4; a++) state = cz(state, a, a + 1)
  const base = wireAngles(angles)
  const steps = []
  for (let k = 0; k < outcomes.length; k++) {
    const flip = adapt ? flipBit(k, outcomes) : 0
    const used = flip ? -base[k] : base[k]
    const r = measure(state, 0, used, outcomes[k])
    state = r.state
    steps.push({ k, base: base[k], used, flipped: !!flip && base[k] !== 0, p: r.p, m: outcomes[k], frame: wireFrame(outcomes.slice(0, k + 1)) })
  }
  const out = { steps, prob: steps.reduce((s, st) => s * st.p, 1) }
  if (outcomes.length < 4) {
    const k = outcomes.length
    const flip = adapt ? flipBit(k, outcomes) : 0
    out.nextAngle = flip ? -base[k] : base[k]
    out.nextP0 = measure(state, 0, out.nextAngle, 0).p
    return out
  }
  const { x, z } = wireFrame(outcomes)
  const corrected = matVec(matMul(pow(MAT.Z, z), pow(MAT.X, x)), state.amp)
  const target = matVec(targetRotation(angles), psi)
  return { ...out, raw: state.amp, corrected, target, fidelity: fidelity(target, corrected), frame: { x, z } }
}

const patternBits = (b, k) => Array.from({ length: k }, (_, i) => (b >> (k - 1 - i)) & 1)

/** Fidelity of the corrected output for one outcome pattern (code steps 4 and 5). */
export const wireFidelity = (outcomes, adapt, angles = DEFAULT_ANGLES) => runWire({ angles, outcomes, adapt }).fidelity

/** Every one of the 16 outcome patterns, with the angles used and the fidelity. */
export function allPatterns(adapt, angles = DEFAULT_ANGLES) {
  return Array.from({ length: 16 }, (_, b) => {
    const ms = patternBits(b, 4)
    const r = runWire({ angles, outcomes: ms, adapt })
    return { bits: ms.join(''), outcomes: ms, used: r.steps.map((s) => s.used), prob: r.prob, fidelity: r.fidelity }
  })
}

export function patternSummary(adapt, angles = DEFAULT_ANGLES) {
  const rows = allPatterns(adapt, angles)
  const fs = rows.map((r) => r.fidelity)
  return { min: Math.min(...fs), mean: fs.reduce((s, f) => s + f, 0) / fs.length, right: fs.filter((f) => f > 1 - 1e-9).length }
}

/** Born sampling of one outcome from a uniform draw u in [0, 1). */
export const sampleOutcome = (p0, u) => (u < p0 ? 0 : 1)

// ── two wires and a rung (code step 6) ──────────────────────────────────────
const CZ2 = [[1, 0], [1, 0], [1, 0], [-1, 0]]
function kron(A, B) {
  const n = A.length * B.length
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) =>
    cmul(A[Math.floor(i / B.length)][Math.floor(j / B.length)], B[i % B.length][j % B.length])))
}
const HH = kron(MAT.H, MAT.H)
/** The circuit the pattern should match: H on both, CZ, H on both. */
export const PAIR_TARGET = matMul(HH, matMul(CZ2.map((d, i) => CZ2.map((_, j) => (i === j ? d : [0, 0]))), HH))

/** The byproducts on the outputs: X^xa Z^za on wire A, X^xb Z^zb on wire B. */
export const pairCorrection = (a1, b1, a2, b2) => ({ xa: a2 ^ b1, za: a1, xb: b2 ^ a1, zb: b1 })

/**
 * Run the two-wire pattern with the outcomes so far (in PAIR_ORDER). Once all
 * four are in, returns the corrected two-qubit output and its fidelity with
 * the circuit.
 */
export function runPair({ outcomes = [], rung = true, psiA = INPUT_PSI, psiB = INPUT_PSI_B } = {}) {
  let state = productState([psiA, PLUS, PLUS, psiB, PLUS, PLUS])
  const bonds = [[0, 1], [1, 2], [3, 4], [4, 5], ...(rung ? [[1, 4]] : [])]
  for (const [a, b] of bonds) state = cz(state, a, b)
  const labels = [0, 1, 2, 3, 4, 5]
  const probs = []
  for (let k = 0; k < outcomes.length; k++) {
    const q = PAIR_ORDER[k]
    const r = measure(state, labels.indexOf(q), 0, outcomes[k])
    state = r.state
    probs.push(r.p)
    labels.splice(labels.indexOf(q), 1)
  }
  if (outcomes.length < 4) return { probs, nextP0: measure(state, labels.indexOf(PAIR_ORDER[outcomes.length]), 0, 0).p }
  const target = matVec(PAIR_TARGET, productState([psiA, psiB]).amp)
  const c = rung ? pairCorrection(...outcomes) : { xa: outcomes[2], za: outcomes[0], xb: outcomes[3], zb: outcomes[1] }
  const fix = kron(matMul(pow(MAT.Z, c.za), pow(MAT.X, c.xa)), matMul(pow(MAT.Z, c.zb), pow(MAT.X, c.xb)))
  const corrected = matVec(fix, state.amp)
  return { probs, correction: c, corrected, target, fidelity: fidelity(target, corrected) }
}

/** Purity of one qubit of a two-qubit pure state: 1 for a product, 1/2 at most entangled. */
export function purityA(v) {
  // ρ_A[i][k] = Σ_j v[ij] conj(v[kj])
  const r = [[0, 0], [0, 0]].map(() => [[0, 0], [0, 0]])
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) {
    r[i][k] = cadd(r[i][k], cmul(v[2 * i + j], conj(v[2 * k + j])))
  }
  let s = 0
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) s += cmul(r[i][k], r[k][i])[0]
  return s
}

/** Bloch vector (x, y, z) of a one-qubit state. */
export function bloch(v) {
  const c = cmul(conj(v[0]), v[1])
  return { x: 2 * c[0], y: 2 * c[1], z: abs2(v[0]) - abs2(v[1]) }
}

// ── resources (code step 7) ─────────────────────────────────────────────────
export const PER_ROTATION = 4
export const PER_CZ = 2

/** Qubits and CZ bonds for depth layers on width wires, rungs laid like bricks. */
export function resources(width, depth) {
  const perLayer = PER_ROTATION + PER_CZ
  let rungs = 0
  for (let layer = 0; layer < depth; layer++) rungs += Math.floor((width - (layer % 2)) / 2)
  return { qubits: width * (perLayer * depth + 1), bonds: width * perLayer * depth + rungs, rungs }
}

// ── loss and percolation (code step 7, the Fusion lattice module) ──────────
// The model, stated plainly: every bond of a square grid is made by one
// fusion. It needs both photons to arrive (each survives with probability
// eta) and the fusion to succeed (pFusion), independently of every other
// bond. Failed bonds are simply missing. Loss of the photons that stay in the
// cluster, Pauli errors and the damage a failed fusion does to its
// neighbours are left out.

/** Bond percolation threshold of the infinite square lattice (Kesten, 1980). */
export const SQUARE_BOND_THRESHOLD = 0.5

/** Probability that one fused bond exists: both photons arrive and the fusion succeeds. */
export const bondProbability = (pFusion, eta) => pFusion * eta * eta

/**
 * One seeded L x L square grid with each bond kept with probability p.
 * Bonds are drawn row by row, the right bond then the down bond of each node,
 * as the code track's spans() does. Returns the kept bonds, whether a cluster
 * joins the left column to the right one, and the nodes of that cluster.
 */
export function percolate(L, p, rng) {
  const parent = Array.from({ length: L * L }, (_, i) => i)
  const find = (i) => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] }
    return i
  }
  const bonds = []
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      const i = r * L + c
      const right = rng() < p
      const down = rng() < p
      if (c + 1 < L && right) { bonds.push([i, i + 1]); parent[find(i)] = find(i + 1) }
      if (r + 1 < L && down) { bonds.push([i, i + L]); parent[find(i)] = find(i + L) }
    }
  }
  const left = new Set(Array.from({ length: L }, (_, r) => find(r * L)))
  const roots = new Set()
  for (let r = 0; r < L; r++) { const root = find(r * L + L - 1); if (left.has(root)) roots.add(root) }
  const spanning = new Set()
  if (roots.size) for (let i = 0; i < L * L; i++) if (roots.has(find(i))) spanning.add(i)
  return { L, bonds, spans: roots.size > 0, spanning }
}

/** Fraction of `trials` seeded L x L grids at bond probability p that span left to right. */
export function spanningFraction(L, p, trials = 200, seed = 1) {
  const rng = seededRng(seed)
  let hits = 0
  for (let t = 0; t < trials; t++) if (percolate(L, p, rng).spans) hits += 1
  return hits / trials
}
