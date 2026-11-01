/**
 * Perturbation and Variational Methods: the teaching module behind the
 * approximation_methods lesson of QTM 02, Principles of Quantum Mechanics.
 *
 * Units: ħ = m = 1 throughout, so the oscillator is H0 = p²/2 + x²/2 with
 * levels n + ½. Three test problems, each with an exact answer to check the
 * approximations against:
 *
 *  - two levels, energies 0 and Δ, coupled by g (closed form);
 *  - the oscillator with a quartic term λx⁴ (exact by diagonalising H in a
 *    large truncated number basis);
 *  - the oscillator with a linear term λx (exact: every level drops by λ²/2).
 *
 * Perturbation theory follows Griffiths, Introduction to Quantum Mechanics,
 * 3rd ed., Sections 7.1 and 7.2; the variational method, Section 8.1. The
 * Gaussian trial follows Griffiths Example 8.1 with width b.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, and the tests pin them.
 */

// ── linear algebra ──────────────────────────────────────────────────────────

/** Zero matrix, n by n. */
export const zeros = (n) => Array.from({ length: n }, () => new Array(n).fill(0))

/** Product of two square matrices. */
export function matMul(A, B) {
  const n = A.length
  const C = zeros(n)
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < n; k += 1) {
      const a = A[i][k]
      if (a === 0) continue
      for (let j = 0; j < n; j += 1) C[i][j] += a * B[k][j]
    }
  }
  return C
}

/**
 * Eigenvalues (ascending) and eigenvectors of a real symmetric matrix, by
 * cyclic Jacobi rotations. vectors[k] is the eigenvector of values[k].
 */
export function eigSym(M) {
  const n = M.length
  const A = M.map((r) => r.slice())
  const V = zeros(n)
  for (let i = 0; i < n; i += 1) V[i][i] = 1
  for (let sweep = 0; sweep < 100; sweep += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += A[p][q] * A[p][q]
    if (off < 1e-24) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(A[p][q]) < 1e-300) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = A[k][p]
          const akq = A[k][q]
          A[k][p] = c * akp - s * akq
          A[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = A[p][k]
          const aqk = A[q][k]
          A[p][k] = c * apk - s * aqk
          A[q][k] = s * apk + c * aqk
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = V[k][p]
          const vkq = V[k][q]
          V[k][p] = c * vkp - s * vkq
          V[k][q] = s * vkp + c * vkq
        }
      }
    }
  }
  const order = A.map((r, i) => i).sort((i, j) => A[i][i] - A[j][j])
  return {
    values: order.map((i) => A[i][i]),
    vectors: order.map((i) => V.map((r) => r[i])),
  }
}

// ── perturbation theory on a matrix ─────────────────────────────────────────

/**
 * Non-degenerate perturbation theory for H = diag(e) + V.
 * first[n] = V_nn. second[n] = Σ_{m ≠ n} |V_mn|² / (e_n − e_m).
 * state[n][m] = V_mn / (e_n − e_m), the first-order admixture of |m⟩ in |n⟩.
 */
export function perturb(e, V) {
  const n = e.length
  const first = e.map((_, i) => V[i][i])
  const second = e.map((ei, i) => {
    let s = 0
    for (let m = 0; m < n; m += 1) if (m !== i) s += (V[m][i] * V[m][i]) / (ei - e[m])
    return s
  })
  const state = e.map((ei, i) => e.map((em, m) => (m === i ? 1 : V[m][i] / (ei - em))))
  return { first, second, state }
}

// ── two levels ──────────────────────────────────────────────────────────────

/**
 * Two levels |a⟩ at energy 0 and |b⟩ at energy Δ, coupled by g:
 * H = [[0, g], [g, Δ]]. Exact levels Δ/2 ∓ √(Δ²/4 + g²).
 * Perturbation theory for |a⟩: first order 0, second order −g²/Δ.
 * For |b⟩: first order Δ, second order Δ + g²/Δ.
 */
export function twoLevel(delta, g) {
  const mid = delta / 2
  const r = Math.sqrt(mid * mid + g * g)
  return {
    exact: [mid - r, mid + r],
    // The levels that start at 0 (|a⟩) and at Δ (|b⟩), followed continuously.
    exactA: delta >= 0 ? mid - r : mid + r,
    exactB: delta >= 0 ? mid + r : mid - r,
    secondA: delta === 0 ? -Infinity : -(g * g) / delta,
    secondB: delta === 0 ? Infinity : delta + (g * g) / delta,
    // First-order amplitude of |b⟩ mixed into |a⟩: g / (0 − Δ).
    mixA: delta === 0 ? NaN : -g / delta,
    split: 2 * r,
  }
}

/** The exact lower eigenvector of [[0, g], [g, Δ]], as (cₐ, c_b), cₐ > 0. */
export function twoLevelGround(delta, g) {
  const { values, vectors } = eigSym([[0, g], [g, delta]])
  const v = vectors[0]
  const s = v[0] < 0 ? -1 : 1
  return { E: values[0], ca: s * v[0], cb: s * v[1] }
}

// ── the oscillator in its number basis ──────────────────────────────────────

/** x = (a + a†)/√2 in the first n number states. */
export function xMatrix(n) {
  const X = zeros(n)
  for (let k = 0; k + 1 < n; k += 1) {
    X[k][k + 1] = Math.sqrt((k + 1) / 2)
    X[k + 1][k] = Math.sqrt((k + 1) / 2)
  }
  return X
}

/** The first n rows and columns of a matrix. */
const crop = (M, n) => M.slice(0, n).map((r) => r.slice(0, n))

/** ⟨m|x⁴|n⟩ for m, n < size, exact (built in size + 4 states, then cut). */
export function x4Matrix(size) {
  const X = xMatrix(size + 4)
  const X2 = matMul(X, X)
  return crop(matMul(X2, X2), size)
}

/** Oscillator levels n + ½ for n < size. */
export const oscLevels = (size) => Array.from({ length: size }, (_, n) => n + 0.5)

const BASIS = 80

/**
 * Exact levels of p²/2 + x²/2 + λx⁴ (kind 'quartic') or + λx (kind
 * 'linear'), by diagonalising in BASIS number states. Cached by key.
 */
const exactCache = new Map()
export function exactOscillator(lambda, kind = 'quartic', size = BASIS) {
  const key = `${kind}:${lambda}:${size}`
  if (exactCache.has(key)) return exactCache.get(key)
  const V = kind === 'quartic' ? x4Matrix(size) : xMatrix(size)
  const H = V.map((r, i) => r.map((v, j) => lambda * v + (i === j ? i + 0.5 : 0)))
  const levels = eigSym(H).values
  if (exactCache.size > 400) exactCache.clear()
  exactCache.set(key, levels)
  return levels
}

/** ⟨n|x⁴|n⟩ = (3/4)(2n² + 2n + 1). */
export const x4Diagonal = (n) => 0.75 * (2 * n * n + 2 * n + 1)

/** First-order levels of the quartic oscillator: n + ½ + λ(3/4)(2n² + 2n + 1). */
export const quarticFirst = (n, lambda) => n + 0.5 + lambda * x4Diagonal(n)

/** The second-order coefficient for level n: −(34n³ + 51n² + 59n + 21)/8. */
export const quarticSecondCoeff = (n) => -(34 * n ** 3 + 51 * n * n + 59 * n + 21) / 8

/** First plus second order for the quartic oscillator. */
export const quarticSecond = (n, lambda) => quarticFirst(n, lambda) + lambda * lambda * quarticSecondCoeff(n)

/** Second-order coefficient of level n from the sum over states, for checking the closed form. */
export function quarticSecondBySum(n, size = 40) {
  const V = x4Matrix(size)
  return perturb(oscLevels(size), V).second[n]
}

/** The linear term λx: first order 0, second order −λ²/2, and that is exact. */
export const linearSecond = (n, lambda) => n + 0.5 - (lambda * lambda) / 2

// ── the variational method ──────────────────────────────────────────────────

/**
 * ⟨H⟩ for the Gaussian trial ψ(x) ∝ exp(−x²/(2b²)) in H = p²/2 + k x²/2 + λx⁴.
 * ⟨p²/2⟩ = 1/(4b²), ⟨x²⟩ = b²/2, ⟨x⁴⟩ = 3b⁴/4.
 */
export const gaussianEnergy = (b, k, lambda) => 1 / (4 * b * b) + (k * b * b) / 4 + (3 * lambda * b ** 4) / 4

/** The width b that minimises gaussianEnergy, and the minimum, by golden section. */
export function bestGaussian(k, lambda, lo = 0.05, hi = 5) {
  const phi = (Math.sqrt(5) - 1) / 2
  let a = lo
  let c = hi
  for (let i = 0; i < 200; i += 1) {
    const x1 = c - phi * (c - a)
    const x2 = a + phi * (c - a)
    if (gaussianEnergy(x1, k, lambda) < gaussianEnergy(x2, k, lambda)) c = x2
    else a = x1
  }
  const b = (a + c) / 2
  return { b, E: gaussianEnergy(b, k, lambda) }
}

/**
 * Exact ground energy of p²/2 + k x²/2 + λx⁴, by diagonalising in the number
 * basis of an oscillator of frequency w (chosen to suit the potential), so
 * the pure quartic k = 0 converges too. x = (a + a†)/√(2w),
 * p²/2 = −(w/4)(a† − a)².
 */
const groundCache = new Map()
export function exactGround(k, lambda, size = BASIS) {
  const key = `${k}:${lambda}:${size}`
  if (groundCache.has(key)) return groundCache.get(key)
  // A good basis frequency: that of the best Gaussian, w = 1/b².
  const w = 1 / bestGaussian(k, lambda).b ** 2
  const n = size + 4
  const A = zeros(n) // the lowering operator a
  for (let j = 1; j < n; j += 1) A[j - 1][j] = Math.sqrt(j)
  const Ad = A.map((r, i) => r.map((_, j) => A[j][i]))
  const X = A.map((r, i) => r.map((v, j) => (v + Ad[i][j]) / Math.sqrt(2 * w)))
  const D = A.map((r, i) => r.map((v, j) => Ad[i][j] - v)) // a† − a
  const X2 = matMul(X, X)
  const X4 = matMul(X2, X2)
  const D2 = matMul(D, D)
  const H = zeros(size)
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      H[i][j] = -(w / 4) * D2[i][j] + (k / 2) * X2[i][j] + lambda * X4[i][j]
    }
  }
  const E = eigSym(H).values[0]
  if (groundCache.size > 400) groundCache.clear()
  groundCache.set(key, E)
  return E
}

/** ⟨H⟩ of cos θ|0⟩ + sin θ|2⟩ in the plain oscillator: ½cos²θ + (5/2)sin²θ. */
export const mixedTrialEnergy = (theta) => 0.5 * Math.cos(theta) ** 2 + 2.5 * Math.sin(theta) ** 2

/** Percent by which an estimate lies above the exact value. */
export const percentAbove = (estimate, exact) => (100 * (estimate - exact)) / Math.abs(exact)

// ── a qubit read through a resonator ────────────────────────────────────────

/** Second-order shift g²/Δ (the two-level dispersive shift), any consistent units. */
export const dispersive = (g, delta) => (g * g) / delta

export const deg = (r) => (r * 180) / Math.PI
export const rad = (d) => (d * Math.PI) / 180
