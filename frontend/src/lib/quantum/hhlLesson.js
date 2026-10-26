// Numerics for the HHL lesson (components/chapters/HhlAlgorithmChapter.jsx,
// its figures, and components/simulators/LinearSystemLab.jsx).
//
// The project module lib/quantum/hhl.js simulates the 2x2 circuit of the
// hhl-linear-systems project and is used here read-only (qpeMatrix, qpeProbs,
// lamHat). This module adds what the lesson needs and the project does not:
//
//   * any real symmetric A (a Jacobi eigensolver), so the chapter can run a
//     4x4 system as well as a 2x2;
//   * the ideal algorithm, with exact eigenvalues instead of a finite register;
//   * the finite-register run for any dimension, with the ancilla post-selected
//     and the register uncomputed, exactly (no sampling);
//   * the condition number, the success probability against kappa, and the
//     cost formulas the chapter compares.
//
// Conventions, the same as hhl.js: the register has n qubits, N = 2^n values;
// U = exp(iAt), eigenvalue lam has phase phi = lam t / 2 pi; register value y
// reads lamHat(y) = 2 pi y / (N t); the ancilla turns so its 1-amplitude is
// f(y) = min(1, C / lamHat(y)), with f(0) = 0.

import { qpeMatrix, qpeProbs, lamHat } from './hhl.js'

const EPS = 1e-12

/** Qubits needed to amplitude-encode N numbers. */
export const qubitsFor = (N) => Math.max(1, Math.ceil(Math.log2(N) - 1e-12))

/** Normalise a real vector. */
export function normalise(v) {
  const n = Math.hypot(...v)
  return v.map((x) => x / n)
}

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)

/**
 * Eigenvalues (ascending) and unit eigenvectors of a real symmetric matrix,
 * by cyclic Jacobi rotations. Each eigenvector's sign is fixed so its first
 * non-zero entry is positive, so the chapter's numbers do not depend on the
 * order the rotations happened to run in.
 */
export function eigSym(A) {
  const n = A.length
  const a = A.map((r) => [...r])
  const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2
    if (off < 1e-30) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k++) {
          const akp = a[k][p]
          const akq = a[k][q]
          a[k][p] = c * akp - s * akq
          a[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k]
          const aqk = a[q][k]
          a[p][k] = c * apk - s * aqk
          a[q][k] = s * apk + c * aqk
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p]
          const vkq = v[k][q]
          v[k][p] = c * vkp - s * vkq
          v[k][q] = s * vkp + c * vkq
        }
      }
    }
  }
  const pairs = a.map((row, i) => {
    const vec = v.map((r) => r[i])
    const lead = vec.find((x) => Math.abs(x) > 1e-9) || 1
    return { lam: row[i], vec: lead < 0 ? vec.map((x) => -x) : vec }
  })
  pairs.sort((x, y) => x.lam - y.lam)
  return { lam: pairs.map((p) => p.lam), vec: pairs.map((p) => p.vec) }
}

/** Condition number of a Hermitian matrix: largest over smallest eigenvalue size. */
export function conditionNumber(A) {
  const mags = eigSym(A).lam.map(Math.abs)
  return Math.max(...mags) / Math.min(...mags)
}

/** The 2x2 symmetric matrix with eigenvalues l1, l2 and eigenvectors at angle theta. */
export function matrixFromEigen(l1, l2, theta = Math.PI / 4) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  // u1 = (-s, c) for l1, u2 = (c, s) for l2, the hhl.js eig2 convention.
  return [
    [l1 * s * s + l2 * c * c, (l2 - l1) * s * c],
    [(l2 - l1) * s * c, l1 * c * c + l2 * s * s],
  ]
}

/** The classical answer: x = A^-1 b by the eigen decomposition, and its normalised state. */
export function classicalSolve(A, b) {
  const { lam, vec } = eigSym(A)
  const beta = vec.map((u) => dot(u, b))
  const x = b.map((_, s) => vec.reduce((acc, u, j) => acc + (beta[j] / lam[j]) * u[s], 0))
  return { lam, vec, beta, x, xState: normalise(x), kappa: Math.max(...lam.map(Math.abs)) / Math.min(...lam.map(Math.abs)) }
}

/** Expectation <x|M|x> of a real symmetric observable in a real state. */
export function expectation(state, M) {
  return state.reduce((s, xi, i) => s + xi * M[i].reduce((r, m, j) => r + m * state[j], 0), 0)
}

/**
 * The ideal algorithm: phase estimation reads every eigenvalue exactly.
 * |b> = sum beta_j |u_j>, the ancilla's 1-amplitude is C / lam_j, and after
 * post-selection the system holds sum (C beta_j / lam_j)|u_j>, with
 * probability sum (C beta_j / lam_j)^2.
 */
export function idealHhl(A, bRaw, C) {
  const b = normalise(bRaw)
  const cl = classicalSolve(A, b)
  const amps = cl.beta.map((bj, j) => (C * bj) / cl.lam[j])
  const pSuccess = amps.reduce((s, a) => s + a * a, 0)
  const kept = b.map((_, s) => cl.vec.reduce((acc, u, j) => acc + amps[j] * u[s], 0))
  const out = normalise(kept)
  return { ...cl, b, C, amps, ancilla: cl.lam.map((l) => C / l), pSuccess, kept, out, fidelity: dot(out, cl.xState) ** 2 }
}

/**
 * The finite-register run, exactly, for any real symmetric A with positive
 * eigenvalues below 2 pi / t. Steps: phase estimation on exp(iAt) with n
 * register qubits, the controlled rotation, the inverse phase estimation, then
 * post-select the ancilla on 1. Returns
 *   register: P(register = y) after phase estimation,
 *   f: the ancilla 1-amplitude per register value,
 *   pAnc: P(ancilla = 1),
 *   fidelity: <x| rho_system |x> given ancilla 1 (the register traced out),
 *   pClean, fidClean: the same when the register is also required to read 0
 *     after the uncompute (the stricter rule the project calls 'keep').
 */
export function hhlRun(A, bRaw, { n, t, C }) {
  const b = normalise(bRaw)
  const cl = classicalSolve(A, b)
  const N = 2 ** n
  const dim = b.length
  const f = new Array(N).fill(0)
  for (let y = 1; y < N; y++) f[y] = Math.min(1, C / lamHat(y, n, t))
  const register = new Array(N).fill(0)
  // amp[z][s]: the ancilla-1 amplitude on register value z and system entry s (complex).
  const re = Array.from({ length: N }, () => new Array(dim).fill(0))
  const im = Array.from({ length: N }, () => new Array(dim).fill(0))
  cl.lam.forEach((lam, j) => {
    const phi = (lam * t) / (2 * Math.PI)
    const P = qpeProbs(phi, n)
    const V = qpeMatrix(phi, n)
    const bj = cl.beta[j]
    for (let y = 0; y < N; y++) register[y] += bj * bj * P[y]
    for (let z = 0; z < N; z++) {
      let wr = 0
      let wi = 0
      for (let y = 0; y < N; y++) {
        if (!f[y]) continue
        const ar = V.re[y][z]
        const ai = -V.im[y][z]
        const cr = V.re[y][0]
        const ci = V.im[y][0]
        wr += f[y] * (ar * cr - ai * ci)
        wi += f[y] * (ar * ci + ai * cr)
      }
      for (let s = 0; s < dim; s++) {
        re[z][s] += bj * wr * cl.vec[j][s]
        im[z][s] += bj * wi * cl.vec[j][s]
      }
    }
  })
  let pAnc = 0
  let overlap = 0
  for (let z = 0; z < N; z++) {
    for (let s = 0; s < dim; s++) pAnc += re[z][s] ** 2 + im[z][s] ** 2
    overlap += dot(cl.xState, re[z]) ** 2 + dot(cl.xState, im[z]) ** 2
  }
  const pClean = re[0].reduce((s, x, i) => s + x * x + im[0][i] ** 2, 0)
  const cleanOverlap = dot(cl.xState, re[0]) ** 2 + dot(cl.xState, im[0]) ** 2
  return {
    ...cl,
    b,
    n,
    t,
    C,
    N,
    f,
    readings: Array.from({ length: N }, (_, y) => lamHat(y, n, t)),
    register,
    pAnc,
    fidelity: pAnc > EPS ? overlap / pAnc : 0,
    pClean,
    fidClean: pClean > EPS ? cleanOverlap / pClean : 0,
    out: pClean > EPS ? re[0].map((x) => x / Math.sqrt(pClean)) : re[0],
  }
}

/** Ideal success probability with C = lam_min, for weights w_min on lam_min and w_max on lam_max. */
export const successAt = (kappa, wMin = 0) => wMin + (1 - wMin) / (kappa * kappa)

/** Expected runs for one success, without and with amplitude amplification. */
export function repetitions(p) {
  return { plain: 1 / p, amplified: Math.PI / (4 * Math.asin(Math.sqrt(Math.min(1, p)))) }
}

/** Worst case: all of b on the largest eigenvalue, C = lam_min, so P = 1/kappa^2. */
export const worstCaseSuccess = (kappa) => 1 / (kappa * kappa)

/**
 * The run-time scalings the chapter compares, constants dropped:
 *   HHL 2009: log2 N * s^2 * kappa^2 / eps,
 *   Costa et al. 2022: log2 N * s * kappa * ln(1/eps) (sparse access, s per query),
 *   conjugate gradient (A positive definite): N * s * sqrt(kappa) * ln(1/eps).
 */
export const hhlCost = ({ N, s, kappa, eps }) => Math.log2(N) * s * s * kappa * kappa / eps
export const optimalCost = ({ N, s, kappa, eps }) => Math.log2(N) * s * kappa * Math.log(1 / eps)
export const conjugateGradientCost = ({ N, s, kappa, eps }) => N * s * Math.sqrt(kappa) * Math.log(1 / eps)

/** Kept runs needed to estimate <Z> = z to standard error eps, and total runs at success p. */
export function readoutRuns(z, p, eps) {
  const kept = (1 - z * z) / (eps * eps)
  return { kept, total: kept / p }
}

// ── The chapter's worked systems ─────────────────────────────────────────────

/** 2x2: A = [[2, 1], [1, 2]], eigenvalues 1 and 3, b = |0>, t = pi/2 puts both on the register grid. */
export const WORKED_2 = {
  A: [[2, 1], [1, 2]],
  b: [1, 0],
  n: 2,
  t: Math.PI / 2,
  C: 1,
}

/** The 4x4 Walsh basis: rows of H (x) H. */
const W4 = [
  [0.5, 0.5, 0.5, 0.5],
  [0.5, -0.5, 0.5, -0.5],
  [0.5, 0.5, -0.5, -0.5],
  [0.5, -0.5, -0.5, 0.5],
]

/** 4x4 with eigenvalues 1, 2, 3, 4 on the Walsh basis; t = pi/4 and n = 3 read each exactly. */
export const WORKED_4 = {
  A: [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => W4.reduce((s, w, k) => s + (k + 1) * w[r] * w[c], 0))),
  b: [1, 0, 0, 0],
  n: 3,
  t: Math.PI / 4,
  C: 1,
}

/** The amplitude encoding example: b = (4, 2, 2, 1) has norm 5. */
export const ENCODE_EXAMPLE = [4, 2, 2, 1]
