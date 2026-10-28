// Parameter estimation numerics for the chapter quantum_limits ("The Limits
// of Measurement"), its figures and its lab LimitsLab.
//
// Conventions:
//   * the Ramsey probe of the sensing course: a qubit prepared in |+⟩ picks
//     up a phase φ under U = exp(−iφZ/2) and is read in the X basis, so
//     p(+|φ) = (1 + C cos φ)/2 and p(−|φ) = (1 − C cos φ)/2, where the
//     contrast C ∈ [0, 1] is the length of the Bloch vector in the equator;
//   * Fisher information is per shot, in units of 1/rad²; N shots give N F;
//   * the generator of the phase is H, and U = exp(−iφH). For one qubit
//     H = Z/2; for N qubits it is J_z = Σ Z_i/2;
//   * complex numbers are [re, im] pairs and matrices are arrays of rows, as
//     in densityMatrix.js, which this module builds on;
//   * the dephasing model: the equatorial Bloch length shrinks as e^{−γt}.
//
// Every number the chapter quotes and the lab shows comes from here.

import { hermitianEigen, seededRng, blochOf } from './densityMatrix.js'

export { seededRng }

// ── the Ramsey outcome model ────────────────────────────────────────────────

/** p(+|φ) for contrast C. */
export const pPlus = (phi, C = 1) => (1 + C * Math.cos(phi)) / 2

/** Both outcome probabilities, [p(+), p(−)]. */
export const ramseyProbs = (phi, C = 1) => [pPlus(phi, C), 1 - pPlus(phi, C)]

/** Their derivatives with respect to φ. */
export const ramseyDerivs = (phi, C = 1) => [-(C * Math.sin(phi)) / 2, (C * Math.sin(phi)) / 2]

// ── Fisher information ─────────────────────────────────────────────────────

/**
 * F = Σ_x (∂p(x)/∂φ)² / p(x) for a discrete measurement, given the outcome
 * probabilities and their derivatives at one φ. An outcome with p = 0 and
 * zero derivative contributes nothing (its limit is taken by the caller when
 * it matters).
 */
export function classicalFisher(probs, derivs) {
  let F = 0
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] > 1e-15) F += derivs[i] ** 2 / probs[i]
  }
  return F
}

/** The same, with the derivative taken numerically from a model φ ↦ probs. */
export function fisherOf(model, phi, h = 1e-5) {
  const p = model(phi)
  const up = model(phi + h)
  const dn = model(phi - h)
  return classicalFisher(p, p.map((_, i) => (up[i] - dn[i]) / (2 * h)))
}

/**
 * The closed form for the Ramsey probe: F(φ) = C² sin²φ / (1 − C² cos²φ).
 * At C = 1 it is 1 for every φ (the limit at φ = 0 and π included).
 */
export function ramseyFisher(C, phi) {
  if (C >= 1) return 1
  return (C * C * Math.sin(phi) ** 2) / (1 - C * C * Math.cos(phi) ** 2)
}

/** The error-propagation formula of the Ramsey lesson, δφ = Δp / |∂p/∂φ|, for N shots. */
export function errorPropagation(C, phi, N) {
  const p = pPlus(phi, C)
  return Math.sqrt((p * (1 - p)) / N) / Math.abs((C * Math.sin(phi)) / 2)
}

/** The Cramér-Rao bound on the standard deviation: 1/√(N F). */
export const crbWidth = (N, F) => 1 / Math.sqrt(N * F)

// ── estimators ─────────────────────────────────────────────────────────────

/**
 * The maximum likelihood estimate of φ ∈ [0, π] from k outcomes + in N
 * shots. The binomial likelihood peaks at p = k/N, so φ̂ = arccos((2k/N − 1)/C),
 * clipped to 0 or π when the observed fraction lies outside what contrast C
 * can produce.
 */
export function mleRamsey(k, N, C = 1) {
  const x = (2 * k / N - 1) / C
  return Math.acos(Math.max(-1, Math.min(1, x)))
}

/** log L(φ) = k log p(+) + (N − k) log p(−). */
export function logLikelihood(phi, k, N, C = 1) {
  const p = Math.min(1 - 1e-300, Math.max(1e-300, pPlus(phi, C)))
  return k * Math.log(p) + (N - k) * Math.log(1 - p)
}

/** The same MLE found numerically (grid, then golden section), to check the closed form. */
export function mleNumeric(k, N, C = 1) {
  const f = (phi) => logLikelihood(phi, k, N, C)
  const G = 400
  let best = 0
  for (let i = 1; i <= G; i++) if (f((Math.PI * i) / G) > f((Math.PI * best) / G)) best = i
  let a = Math.max(0, (Math.PI * (best - 1)) / G)
  let b = Math.min(Math.PI, (Math.PI * (best + 1)) / G)
  const r = (Math.sqrt(5) - 1) / 2
  for (let it = 0; it < 80; it++) {
    const c1 = b - r * (b - a)
    const c2 = a + r * (b - a)
    if (f(c1) > f(c2)) b = c2
    else a = c1
  }
  return (a + b) / 2
}

function logChoose(n, k) {
  let s = 0
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i)
  return s
}

/** The binomial distribution of k for N shots at p, as an array of probabilities. */
export function binomialPmf(N, p) {
  const out = []
  for (let k = 0; k <= N; k++) {
    if (p <= 0) out.push(k === 0 ? 1 : 0)
    else if (p >= 1) out.push(k === N ? 1 : 0)
    else out.push(Math.exp(logChoose(N, k) + k * Math.log(p) + (N - k) * Math.log(1 - p)))
  }
  return out
}

/**
 * The exact distribution of the MLE for N shots, and its mean, bias,
 * variance and mean squared error, summed over every possible count k.
 */
export function estimatorStats(N, C, phi) {
  const pmf = binomialPmf(N, pPlus(phi, C))
  const values = pmf.map((_, k) => mleRamsey(k, N, C))
  const mean = pmf.reduce((s, w, k) => s + w * values[k], 0)
  const variance = pmf.reduce((s, w, k) => s + w * (values[k] - mean) ** 2, 0)
  const bias = mean - phi
  return { pmf, values, mean, bias, variance, mse: variance + bias * bias }
}

/** Draw k (the number of + outcomes) for N shots. */
export function drawCount(N, p, rng) {
  let k = 0
  for (let i = 0; i < N; i++) if (rng() < p) k += 1
  return k
}

/**
 * M seeded experiments of N shots each, the MLE of each, and the sample
 * mean, bias and variance of the estimates.
 */
export function simulateMle({ N, C, phi, M = 500, seed = 1 }) {
  const rng = seededRng(seed)
  const p = pPlus(phi, C)
  const estimates = []
  for (let m = 0; m < M; m++) estimates.push(mleRamsey(drawCount(N, p, rng), N, C))
  const mean = estimates.reduce((s, x) => s + x, 0) / M
  const variance = estimates.reduce((s, x) => s + (x - mean) ** 2, 0) / (M - 1)
  return { estimates, mean, bias: mean - phi, variance, sd: Math.sqrt(variance) }
}

/** A histogram of values on [lo, hi] with `bins` equal bins. */
export function histogram(values, lo, hi, bins) {
  const counts = new Array(bins).fill(0)
  for (const v of values) {
    const i = Math.floor(((v - lo) / (hi - lo)) * bins)
    if (i >= 0 && i < bins) counts[i] += 1
    else if (v === hi) counts[bins - 1] += 1
  }
  return counts
}

// ── quantum Fisher information ─────────────────────────────────────────────

const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const cconj = (a) => [a[0], -a[1]]
const cabs2 = (a) => a[0] * a[0] + a[1] * a[1]

/** ⟨ψ|A|ψ⟩ (real part; A Hermitian). */
export function expectation(psi, A) {
  let s = 0
  for (let i = 0; i < psi.length; i++) {
    for (let j = 0; j < psi.length; j++) s += cmul(cmul(cconj(psi[i]), A[i][j]), psi[j])[0]
  }
  return s
}

const square = (A) => A.map((row, i) => row.map((_, j) => A[i].reduce((s, v, k) => {
  const p = cmul(v, A[k][j])
  return [s[0] + p[0], s[1] + p[1]]
}, [0, 0])))

/** Var(H) = ⟨H²⟩ − ⟨H⟩² in the pure state ψ. */
export const variance = (psi, H) => expectation(psi, square(H)) - expectation(psi, H) ** 2

/** F_Q = 4 Var(H) for a pure state under exp(−iφH). */
export const qfiPure = (psi, H) => 4 * variance(psi, H)

/**
 * F_Q for a mixed state under exp(−iφH), from the eigen-decomposition
 * ρ = Σ λ_i |i⟩⟨i|: F_Q = 2 Σ_{λi+λj>0} (λi − λj)²/(λi + λj) |⟨i|H|j⟩|².
 * This is Tr(ρ L²) with L the symmetric logarithmic derivative; for a pure
 * state it reduces to 4 Var(H).
 */
export function qfiMixed(rho, H) {
  const { values, vectors } = hermitianEigen(rho)
  const n = values.length
  const col = (j) => vectors.map((row) => row[j])
  const cols = values.map((_, j) => col(j))
  let F = 0
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const s = values[i] + values[j]
      if (s < 1e-12) continue
      let el = [0, 0]
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const p = cmul(cmul(cconj(cols[i][a]), H[a][b]), cols[j][b])
          el = [el[0] + p[0], el[1] + p[1]]
        }
      }
      F += (2 * (values[i] - values[j]) ** 2 / s) * cabs2(el)
    }
  }
  return F
}

/**
 * The Bloch formula for one qubit rotated about z (H = Z/2): the Bloch
 * vector turns at unit rate, its derivative has length r⊥ = √(x² + y²) and is
 * perpendicular to r, so F_Q = |∂r|² = x² + y². Here from ρ via blochOf.
 */
export function qfiQubitZ(rho) {
  const r = blochOf(rho)
  return r.x * r.x + r.y * r.y
}

/** The qubit with polar angle θ and Bloch length r: F_Q = r² sin²θ. */
export const qfiTilted = (theta, r = 1) => (r * Math.sin(theta)) ** 2

// ── N probes ───────────────────────────────────────────────────────────────

/** J_z = Σ Z_i/2 on N qubits, as a diagonal matrix (index bit 1 means |1⟩). */
export function totalJz(N) {
  const d = 2 ** N
  return Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => {
    if (i !== j) return [0, 0]
    let ones = 0
    for (let b = 0; b < N; b++) ones += (i >> b) & 1
    return [(N - 2 * ones) / 2, 0]
  }))
}

/** |+⟩^⊗N. */
export const plusProduct = (N) => Array.from({ length: 2 ** N }, () => [2 ** (-N / 2), 0])

/** (|0…0⟩ + |1…1⟩)/√2. */
export function ghzKet(N) {
  const d = 2 ** N
  return Array.from({ length: d }, (_, i) => (i === 0 || i === d - 1 ? [Math.SQRT1_2, 0] : [0, 0]))
}

/** The GHZ state with its coherence multiplied by c (local dephasing gives c = e^{−Nγt}). */
export function dephasedGhz(N, c) {
  const d = 2 ** N
  const rho = Array.from({ length: d }, () => Array.from({ length: d }, () => [0, 0]))
  rho[0][0] = [0.5, 0]
  rho[d - 1][d - 1] = [0.5, 0]
  rho[0][d - 1] = [c / 2, 0]
  rho[d - 1][0] = [c / 2, 0]
  return rho
}

/**
 * The distribution of the eigenvalue m of J_z (m = N/2 − number of ones):
 * binomial for |+⟩^N, two spikes at ±N/2 for GHZ. Returns [{ m, p }].
 */
export function jzDistribution(N, kind) {
  const out = []
  for (let ones = 0; ones <= N; ones++) {
    const m = (N - 2 * ones) / 2
    let p
    if (kind === 'ghz') p = ones === 0 || ones === N ? (N === 0 ? 1 : 0.5) : 0
    else p = Math.exp(logChoose(N, ones) - N * Math.LN2)
    out.push({ m, p })
  }
  return out
}

export const sql = (N) => 1 / Math.sqrt(N)
export const heisenberg = (N) => 1 / N

/** F_Q per run for N probes held for time t with dephasing rate γ. */
export const qfiProduct = (N, gt) => N * Math.exp(-2 * gt)
export const qfiGhz = (N, gt) => N * N * Math.exp(-2 * N * gt)

/** δφ = 1/√F_Q for one run. */
export const deltaProduct = (N, gt) => 1 / Math.sqrt(qfiProduct(N, gt))
export const deltaGhz = (N, gt) => 1 / Math.sqrt(qfiGhz(N, gt))

/** The N that maximises N² e^{−2Nγt}: N = 1/(γt). */
export const bestGhzN = (gt) => (gt > 0 ? 1 / gt : Infinity)

// ── frequency estimation in a fixed total time ────────────────────────────
//
// The phase is φ = ωt and the experiment has total time T, so it repeats
// T/t times. Per qubit and per unit of T, the information about ω is
// (T/t) × t² × (per-run F_Q for φ) / (N T). Below γ = 1 unless given.

/** Product state: t e^{−2γt}, peak 1/(2eγ) at t = 1/(2γ). */
export const infoProduct = (t, g = 1) => t * Math.exp(-2 * g * t)

/** GHZ of N qubits: N t e^{−2Nγt}, peak 1/(2eγ) at t = 1/(2Nγ), the same peak. */
export const infoGhz = (t, N, g = 1) => N * t * Math.exp(-2 * N * g * t)

/**
 * The bound for any N-qubit state under independent dephasing, stated, not
 * derived here (Escher, de Matos Filho and Davidovich 2011; Demkowicz-
 * Dobrzański, Kołodyński and Guţă 2012): per run F_Q ≤ N η²/(1 − η²) with
 * η = e^{−γt}, so per qubit and unit time t/(e^{2γt} − 1), whose supremum is
 * 1/(2γ) as t → 0.
 */
export const infoBound = (t, g = 1) => (t <= 0 ? 1 / (2 * g) : t / Math.expm1(2 * g * t))

/** δφ ≥ √(e^{2γt} − 1)/√N per run, the same bound in the form the chapter quotes. */
export const deltaBound = (N, gt) => Math.sqrt(Math.expm1(2 * gt) / N)

export const PRODUCT_BEST_T = (g = 1) => 1 / (2 * g)
export const PRODUCT_PEAK = (g = 1) => 1 / (2 * Math.E * g)
export const BOUND_PEAK = (g = 1) => 1 / (2 * g)

/** δω for a product state at its best t: √(2eγ/(N T)). */
export const deltaOmegaProduct = (N, T, g) => Math.sqrt((2 * Math.E * g) / (N * T))

/** δω from the bound: √(2γ/(N T)). */
export const deltaOmegaBound = (N, T, g) => Math.sqrt((2 * g) / (N * T))

/** The most entanglement can buy in δω under dephasing: √e. */
export const DEPHASING_GAIN = Math.sqrt(Math.E)
