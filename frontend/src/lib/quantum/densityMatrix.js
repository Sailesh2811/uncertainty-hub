// Density-matrix numerics for the Quantum Information Theory course: the
// chapters density_matrices, quantum_channels, distance_measures,
// quantum_entropy and bell_inequalities, their figures and their labs.
//
// One implementation for the whole course, built on the matrix core of
// tomography.js (the course capstone), so a number a chapter quotes, a lab
// shows and the capstone prints all come from the same code.
//
// Conventions:
//   * complex numbers are [re, im] pairs and matrices are arrays of rows;
//   * Bloch vectors are { x, y, z } objects, as in chapters/figures/noise.js,
//     with ρ = (I + xX + yY + zZ)/2;
//   * two qubits: the LEFT tensor factor is the HIGH bit of the index. In
//     two-party prose that factor is A (Alice) and the right one is B, so
//     |ab⟩ has index 2a + b. This is the order of tomography.js (where the
//     left Qiskit letter, q1, is the high bit) and of twoQubitMath.js. A
//     partial trace written for the other order silently traces the wrong
//     qubit, and a Bell state cannot tell the difference, which is why the
//     test checks |1⟩|+⟩;
//   * fidelity is SQUARED, F = |⟨ψ|φ⟩|² for pure states, the convention the
//     teleportation and networking chapters already teach; the mixed-state
//     form is Uhlmann's, F = (Tr √(√ρ σ √ρ))², which reduces to it;
//   * the channel strengths p follow noise.js: bit and phase flip apply X or Z
//     with probability p; depolarizing replaces the state with I/2 with
//     probability p, so r → (1 − p) r; amplitude damping takes |1⟩ to |0⟩
//     with probability p.
//   * entropies are in bits (log base 2).

import {
  matMul, dagger, kron, PAULI, pauliMatrix, densityOf, hermitianEigen, makePhysical,
  traceDistance, purity, fidelityToPure, depolarize, seededRng, traceProduct,
} from './tomography.js'

export {
  matMul, dagger, kron, PAULI, pauliMatrix, densityOf, hermitianEigen, makePhysical,
  traceDistance, purity, fidelityToPure, depolarize, seededRng, traceProduct,
}

// ── small complex helpers ───────────────────────────────────────────────────

const cx = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cconj = (a) => [a[0], -a[1]]
const cscale = (a, s) => [a[0] * s, a[1] * s]

export const zeros = (n) => Array.from({ length: n }, () => Array.from({ length: n }, () => cx(0)))
export const identity = (n) => zeros(n).map((row, i) => row.map((v, j) => (i === j ? cx(1) : v)))
export const matAdd = (A, B) => A.map((row, i) => row.map((v, j) => cadd(v, B[i][j])))
export const matScale = (A, s) => A.map((row) => row.map((v) => cscale(v, s)))
export const trace = (A) => A.reduce((t, row, i) => t + row[i][0], 0)

/** The largest entry-wise difference between two matrices. */
export function maxDiff(A, B) {
  let m = 0
  A.forEach((row, i) => row.forEach((v, j) => {
    m = Math.max(m, Math.abs(v[0] - B[i][j][0]), Math.abs(v[1] - B[i][j][1]))
  }))
  return m
}

/** "0.50", "−0.25i", "0.35 − 0.35i". Signs use the minus sign U+2212. */
export function formatComplex([re, im], digits = 2) {
  const tiny = 0.5 * 10 ** -digits
  const r = Math.abs(re) < tiny ? 0 : re
  const i = Math.abs(im) < tiny ? 0 : im
  const num = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
  if (i === 0) return num(r)
  if (r === 0) return `${num(i)}i`
  return `${num(r)} ${i < 0 ? '−' : '+'} ${Math.abs(i).toFixed(digits)}i`
}

// ── states ──────────────────────────────────────────────────────────────────

/** cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, the pure state at polar θ and azimuth φ. */
export function ketFromAngles(theta, phi = 0) {
  return [cx(Math.cos(theta / 2)), cscale(cx(Math.cos(phi), Math.sin(phi)), Math.sin(theta / 2))]
}

const S2 = Math.SQRT1_2
export const KETS = {
  '|0>': [cx(1), cx(0)],
  '|1>': [cx(0), cx(1)],
  '|+>': [cx(S2), cx(S2)],
  '|->': [cx(S2), cx(-S2)],
  '|+i>': [cx(S2), cx(0, S2)],
  '|-i>': [cx(S2), cx(0, -S2)],
}

/** Two-qubit kets, index 2a + b (A is the left factor). */
export const PAIRS = {
  'Φ+': [cx(S2), cx(0), cx(0), cx(S2)],
  'Φ−': [cx(S2), cx(0), cx(0), cx(-S2)],
  'Ψ+': [cx(0), cx(S2), cx(S2), cx(0)],
  'Ψ−': [cx(0), cx(S2), cx(-S2), cx(0)],
}

/** The tensor product of two kets, a ⊗ b. */
export function ketKron(a, b) {
  return a.flatMap((x) => b.map((y) => cmul(x, y)))
}

/** ρ = Σ pᵢ |ψᵢ⟩⟨ψᵢ| for an ensemble [{ p, psi }]. The weights are normalised. */
export function mixEnsemble(ensemble) {
  const total = ensemble.reduce((s, e) => s + e.p, 0)
  const d = ensemble[0].psi.length
  return ensemble.reduce((rho, e) => matAdd(rho, matScale(densityOf(e.psi), e.p / total)), zeros(d))
}

/** ρ = (I + xX + yY + zZ) / 2. */
export function rhoFromBloch({ x, y, z }) {
  return [
    [cx((1 + z) / 2), cx(x / 2, -y / 2)],
    [cx(x / 2, y / 2), cx((1 - z) / 2)],
  ]
}

/** The Bloch vector of a one-qubit ρ: (Tr ρX, Tr ρY, Tr ρZ). */
export function blochOf(rho) {
  return {
    x: traceProduct(rho, PAULI.X),
    y: traceProduct(rho, PAULI.Y),
    z: traceProduct(rho, PAULI.Z),
  }
}

export const blochLength = (r) => Math.hypot(r.x, r.y, r.z)

/** ⟨φ|ρ|φ⟩: the probability that measuring ρ finds the pure state φ. */
export function probabilityOf(rho, phi) {
  let p = 0
  for (let i = 0; i < phi.length; i++) {
    for (let j = 0; j < phi.length; j++) p += cmul(cmul(cconj(phi[i]), rho[i][j]), phi[j])[0]
  }
  return p
}

/** Eigenvalues, largest first. */
export const spectrum = (rho) => hermitianEigen(rho).values

/** True when ρ is a state: Hermitian, trace 1, no eigenvalue below −tol. */
export function isState(rho, tol = 1e-9) {
  const herm = maxDiff(rho, dagger(rho)) < 1e-9
  return herm && Math.abs(trace(rho) - 1) < 1e-9 && Math.min(...spectrum(rho)) > -tol
}

// ── two qubits ──────────────────────────────────────────────────────────────

/**
 * The reduced state of one qubit of a two-qubit ρ. `keep` is 'A' (the left
 * factor, high bit) or 'B'. (ρ_A)_{ab} = Σ_k ρ_{(a,k),(b,k)}.
 */
export function partialTrace(rho, keep) {
  const out = zeros(2)
  for (let a = 0; a < 2; a++) {
    for (let b = 0; b < 2; b++) {
      for (let k = 0; k < 2; k++) {
        const [i, j] = keep === 'A' ? [2 * a + k, 2 * b + k] : [2 * k + a, 2 * k + b]
        out[a][b] = cadd(out[a][b], rho[i][j])
      }
    }
  }
  return out
}

/**
 * Schmidt coefficients of a two-qubit pure state, largest first: the square
 * roots of the eigenvalues of either reduced state, which are equal.
 */
export function schmidt(psi) {
  return spectrum(partialTrace(densityOf(psi), 'A')).map((l) => Math.sqrt(Math.max(0, l)))
}

/** cos(θ/2)|00⟩ + sin(θ/2)|11⟩: product at θ = 0, Φ+ at θ = π/2. */
export function schmidtPair(theta) {
  return [cx(Math.cos(theta / 2)), cx(0), cx(0), cx(Math.sin(theta / 2))]
}

/** U ρ U†. */
export const applyUnitary = (rho, U) => matMul(matMul(U, rho), dagger(U))

// ── channels ────────────────────────────────────────────────────────────────

const sq = (v) => Math.sqrt(Math.max(0, v))
const scaleM = (M, s) => matScale(M, s)

/** Kraus operators for each channel at strength p, in noise.js's convention. */
export function krausOf(channel, p) {
  const I = PAULI.I
  switch (channel) {
    case 'bit_flip':
      return [scaleM(I, sq(1 - p)), scaleM(PAULI.X, sq(p))]
    case 'phase_flip':
      return [scaleM(I, sq(1 - p)), scaleM(PAULI.Z, sq(p))]
    case 'depolarizing':
      // Replace by I/2 with probability p: (1 − 3p/4)ρ + (p/4)(XρX + YρY + ZρZ).
      return [scaleM(I, sq(1 - (3 * p) / 4)), scaleM(PAULI.X, sq(p / 4)), scaleM(PAULI.Y, sq(p / 4)), scaleM(PAULI.Z, sq(p / 4))]
    case 'amp_damping':
      return [
        [[cx(1), cx(0)], [cx(0), cx(sq(1 - p))]],
        [[cx(0), cx(sq(p))], [cx(0), cx(0)]],
      ]
    default:
      return [I]
  }
}

export const CHANNEL_IDS = ['bit_flip', 'phase_flip', 'depolarizing', 'amp_damping']

/** ρ → Σ K ρ K†. */
export function applyKraus(rho, Ks) {
  return Ks.reduce((acc, K) => matAdd(acc, applyUnitary(rho, K)), zeros(rho.length))
}

/** Σ K†K, which a channel needs to equal I (so it keeps the trace at 1). */
export function completeness(Ks) {
  return Ks.reduce((acc, K) => matAdd(acc, matMul(dagger(K), K)), zeros(Ks[0].length))
}

/** The largest distance of Σ K†K from I. Zero for a channel. */
export function tracePreservingError(Ks) {
  return maxDiff(completeness(Ks), identity(Ks[0].length))
}

/** Apply `first`, then `second`: the Kraus set of all products K₂K₁. */
export function composeKraus(first, second) {
  return second.flatMap((K2) => first.map((K1) => matMul(K2, K1)))
}

/**
 * Every one-qubit channel moves the Bloch vector by an affine map,
 * r → M r + c. `c` is where the centre I/2 lands, and column j of M is how
 * far the pure state along +axis j lands from c. Returns { M, c } with M as
 * rows of three numbers in x, y, z order.
 */
export function blochAffine(Ks) {
  const image = (r) => blochOf(applyKraus(rhoFromBloch(r), Ks))
  const c = image({ x: 0, y: 0, z: 0 })
  const cols = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map(image)
  const M = ['x', 'y', 'z'].map((row) => cols.map((col) => col[row] - c[row]))
  return { M, c }
}

/** The 2 by 2 transpose. For a state it is the mirror y → −y of the ball. */
export const transpose = (A) => A.map((row, i) => row.map((_, j) => A[j][i]))

/** (K ⊗ I) ρ (K ⊗ I)† summed over K: the channel acting on qubit A of a pair. */
export function applyToA(rho, Ks) {
  return applyKraus(rho, Ks.map((K) => kron(K, identity(2))))
}

/**
 * The Choi matrix: the channel applied to qubit A of Φ+. A map is completely
 * positive exactly when this matrix has no negative eigenvalue.
 */
export function choi(Ks) {
  return applyToA(densityOf(PAIRS['Φ+']), Ks)
}

/** The transpose taken on one qubit of a pair: swap that qubit's two digits. */
export function partialTranspose(rho, on = 'A') {
  const out = zeros(4)
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    for (let c = 0; c < 2; c++) for (let d = 0; d < 2; d++) {
      // Entry ⟨ab|ρ|cd⟩ moves to ⟨cb|·|ad⟩ (on A) or ⟨ad|·|cb⟩ (on B).
      const [i, j] = on === 'A' ? [2 * c + b, 2 * a + d] : [2 * a + d, 2 * c + b]
      out[i][j] = rho[2 * a + b][2 * c + d]
    }
  }
  return out
}

// ── the environment picture ─────────────────────────────────────────────────
//
// A channel is what is left of a unitary U on (system ⊗ environment) after the
// environment, which starts in |0⟩, is traced away. The system is the LEFT
// factor (A), the environment the right (B). Then K_k = ⟨k|_E U |0⟩_E, so
// (K_k)_{ab} = U_{(a,k),(b,0)}.

/** Kraus operators of a two-qubit U whose environment (qubit B) starts in |0⟩. */
export function krausFromUnitary(U) {
  return [0, 1].map((k) => [0, 1].map((a) => [0, 1].map((b) => U[2 * a + k][2 * b])))
}

/** The pair after U acts on ρ ⊗ |0⟩⟨0|. */
export function withEnvironment(rho, U) {
  return applyUnitary(kron(rho, densityOf(KETS['|0>'])), U)
}

const realMatrix = (rows) => rows.map((row) => row.map((v) => cx(v)))

/**
 * The system leaks its excitation into the environment: |10⟩ → cos θ|10⟩ −
 * sin θ|01⟩ (and the reverse rotation on |01⟩). Its Kraus set is amplitude
 * damping with p = sin²θ.
 */
export function dampingUnitary(theta) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  return realMatrix([
    [1, 0, 0, 0],
    [0, c, -s, 0],
    [0, s, c, 0],
    [0, 0, 0, 1],
  ])
}

/**
 * The environment turns by θ only when the system is |1⟩, so it partly learns
 * which basis state the system is in. The coherence of the system is
 * multiplied by cos θ, which is a phase flip with p = (1 − cos θ)/2. At
 * θ = 90° this is a CNOT: the environment has copied the Z value.
 */
export function dephasingUnitary(theta) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  return realMatrix([
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, c, -s],
    [0, 0, s, c],
  ])
}

/** CNOT with A (left factor) as control: the circuit that copies 0 and 1. */
export const CNOT = realMatrix([
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 0, 1],
  [0, 0, 1, 0],
])

// ── distances ───────────────────────────────────────────────────────────────

/** √A for a positive semidefinite Hermitian A, through its eigenvectors. */
export function sqrtPsd(A) {
  const { values, vectors } = hermitianEigen(A)
  let out = zeros(A.length)
  values.forEach((v, k) => {
    if (v <= 0) return
    const u = vectors.map((row) => row[k])
    out = matAdd(out, matScale(densityOf(u), Math.sqrt(v)))
  })
  return out
}

/** Uhlmann fidelity, squared: F(ρ, σ) = (Tr √(√ρ σ √ρ))². */
export function fidelity(rho, sigma) {
  const r = sqrtPsd(rho)
  const inner = matMul(matMul(r, sigma), r)
  const t = spectrum(inner).reduce((s, v) => s + Math.sqrt(Math.max(0, v)), 0)
  return t * t
}

/**
 * The best single-shot guess between ρ (prior `prior`) and σ (prior
 * 1 − prior). Helstrom: measure the projector onto the positive eigenspace of
 * pρ − (1 − p)σ and guess ρ there. Success = ½(1 + ‖pρ − (1 − p)σ‖₁).
 * Returns the success probability, the trace distance and, for one qubit,
 * the Bloch axis of the measurement.
 */
export function helstrom(rho, sigma, prior = 0.5) {
  const G = matAdd(matScale(rho, prior), matScale(sigma, -(1 - prior)))
  const { values, vectors } = hermitianEigen(G)
  const norm = values.reduce((s, v) => s + Math.abs(v), 0)
  let axis = null
  if (rho.length === 2 && values[0] > 1e-12) {
    const u = vectors.map((row) => row[0])
    axis = blochOf(densityOf(u))
  }
  return { success: 0.5 * (1 + norm), distance: traceDistance(rho, sigma), axis }
}

/**
 * The success rate of one fixed guessing rule for a qubit: measure along the
 * Bloch axis n (a unit vector) and guess ρ on the + outcome, σ on the −
 * outcome, with equal priors. P = ½[(1 + n·r)/2 + (1 − n·s)/2]
 * = ½ + n·(r − s)/4, which is largest along r − s, where it is ½(1 + D).
 */
export function successForAxis(rho, sigma, n) {
  const r = blochOf(rho)
  const s = blochOf(sigma)
  return 0.5 + (n.x * (r.x - s.x) + n.y * (r.y - s.y) + n.z * (r.z - s.z)) / 4
}

/** Fuchs and van de Graaf: 1 − √F ≤ D ≤ √(1 − F), with F the squared fidelity. */
export function fuchsBounds(F) {
  return { lower: 1 - Math.sqrt(Math.max(0, F)), upper: Math.sqrt(Math.max(0, 1 - F)) }
}

/**
 * The trace distance between n copies of two pure states with squared
 * overlap F: the copies are pure with overlap F^n, so D = √(1 − Fⁿ).
 */
export const copiesDistance = (F, n) => Math.sqrt(Math.max(0, 1 - F ** n))

/** The six states ±x, ±y, ±z. Averaging a quadratic over them is the sphere average. */
export const OCTAHEDRON = ['|0>', '|1>', '|+>', '|->', '|+i>', '|-i>']

/**
 * Average gate fidelity of a one-qubit channel against doing nothing: the
 * mean of ⟨ψ|E(|ψ⟩⟨ψ|)|ψ⟩ over all pure states. The integrand is quadratic in
 * |ψ⟩⟨ψ|, so the mean over the six octahedron states is exact (they form a
 * 2-design). Depolarizing at p gives 1 − p/2; bit or phase flip, 1 − 2p/3.
 */
export function averageGateFidelity(Ks) {
  return OCTAHEDRON.reduce((s, k) => s + fidelityToPure(applyKraus(densityOf(KETS[k]), Ks), KETS[k]), 0) / OCTAHEDRON.length
}

/** A random point in the Bloch ball, uniform by volume, from a seeded rng. */
export function randomBloch(rng) {
  for (;;) {
    const v = { x: 2 * rng() - 1, y: 2 * rng() - 1, z: 2 * rng() - 1 }
    if (blochLength(v) <= 1) return v
  }
}

// ── entropy ─────────────────────────────────────────────────────────────────

/** Shannon entropy in bits of a probability list. */
export function shannon(ps) {
  return ps.reduce((s, p) => (p > 1e-15 ? s - p * Math.log2(p) : s), 0)
}

/** h(p) = −p log₂ p − (1 − p) log₂(1 − p). */
export const binaryEntropy = (p) => shannon([p, 1 - p])

/** S(ρ) = −Σ λ log₂ λ over the eigenvalues. */
export const vonNeumann = (rho) => shannon(spectrum(rho).map((v) => Math.max(0, v)))

/**
 * Quantum relative entropy S(ρ‖σ) = Tr ρ log₂ ρ − Tr ρ log₂ σ, in bits.
 * Klein's inequality: S(ρ‖σ) ≥ 0, with equality only when ρ = σ. It is
 * infinite when ρ has weight on a direction σ gives probability zero.
 */
export function relativeEntropy(rho, sigma) {
  const { values, vectors } = hermitianEigen(sigma)
  let cross = 0
  for (let j = 0; j < values.length; j++) {
    const v = vectors.map((row) => row[j])
    const w = probabilityOf(rho, v)
    if (w <= 1e-12) continue
    if (values[j] <= 1e-12) return Infinity
    cross += w * Math.log2(values[j])
  }
  return -vonNeumann(rho) - cross
}

/** S(A|B) = S(AB) − S(B) for a two-qubit ρ. Negative only for entangled states. */
export function conditionalEntropy(rho) {
  return vonNeumann(rho) - vonNeumann(partialTrace(rho, 'B'))
}

/** I(A:B) = S(A) + S(B) − S(AB). Twice the entanglement entropy for a pure pair. */
export function mutualInformation(rho) {
  return vonNeumann(partialTrace(rho, 'A')) + vonNeumann(partialTrace(rho, 'B')) - vonNeumann(rho)
}

/**
 * Φ+ mixed with white noise: (1 − q) |Φ+⟩⟨Φ+| + q I/4, the Werner state. It
 * is entangled exactly when q < 2/3, which the partial transpose detects.
 */
export function wernerState(q) {
  return matAdd(matScale(densityOf(PAIRS['Φ+']), 1 - q), matScale(identity(4), q / 4))
}

/** A random two-qubit pure state from a seeded rng (Gaussian amplitudes, normalised). */
export function randomPurePair(rng) {
  const g = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
  const v = Array.from({ length: 4 }, () => cx(g(), g()))
  const n = Math.sqrt(v.reduce((s, a) => s + a[0] * a[0] + a[1] * a[1], 0))
  return v.map((a) => cscale(a, 1 / n))
}

/**
 * The accessible information of two pure states sent with equal odds: the
 * most classical information any measurement can extract. For this case the
 * best measurement is Helstrom's, and it errs with probability (1 − D)/2,
 * so I_acc = 1 − h((1 − D)/2), with D = √(1 − |⟨ψ|φ⟩|²).
 */
export function accessibleTwoPure(overlapSquared) {
  const D = Math.sqrt(Math.max(0, 1 - overlapSquared))
  return 1 - binaryEntropy((1 - D) / 2)
}

/**
 * I(X:Y) in bits for a classical input X with `prior` and a measurement with
 * outcome probabilities P[x][y] = P(y | x): H(Y) − H(Y|X).
 */
export function classicalMutualInformation(prior, P) {
  const py = P[0].map((_, y) => prior.reduce((s, px, x) => s + px * P[x][y], 0))
  return shannon(py) - prior.reduce((s, px, x) => s + px * shannon(P[x]), 0)
}

/** P(y | x) for pure states `kets` measured with a POVM of rank-one elements w·|φ⟩⟨φ|. */
export function povmTable(kets, povm) {
  return kets.map((psi) => povm.map(({ w, phi }) => w * probabilityOf(densityOf(psi), phi)))
}

/** The trine: three real states 120° apart on the x-z great circle. */
export const TRINE = [0, 1, 2].map((k) => ketFromAngles((2 * Math.PI * k) / 3, 0))

/**
 * The Holevo quantity of an ensemble [{ p, rho }]:
 * χ = S(Σ pᵢρᵢ) − Σ pᵢ S(ρᵢ). It bounds the classical information any
 * measurement can extract from one system of the ensemble.
 */
export function holevo(ensemble) {
  const total = ensemble.reduce((s, e) => s + e.p, 0)
  const avg = ensemble.reduce((acc, e) => matAdd(acc, matScale(e.rho, e.p / total)), zeros(ensemble[0].rho.length))
  return vonNeumann(avg) - ensemble.reduce((s, e) => s + (e.p / total) * vonNeumann(e.rho), 0)
}
