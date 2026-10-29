/**
 * Phase Space and Tomography (QTM 08): the maths behind the chapter, its
 * figures and the Wigner lab.
 *
 * Notation, shared with the States of Light and Quantum Photodetection
 * lessons and with The Quantum Harmonic Oscillator (whose ξ is our x):
 *
 *   x = (a + a†)/√2,  p = (a − a†)/(i√2),  [x, p] = i,  vacuum Var(x) = ½.
 *   ∫ W dx dp = 1, vacuum W = (1/π) exp(−x² − p²).
 *   |α⟩ is centred at (√2 Re α, √2 Im α).
 *   Squeezing r gives Var(x) = exp(−2r)/2.
 *
 * A state is a density matrix in the Fock basis |0⟩ … |N − 1⟩, an array of
 * rows of complex numbers [re, im]. A ket is an array of complex numbers.
 *
 * The Wigner function uses the Cahill-Glauber matrix elements of |m⟩⟨n|
 * (generalised Laguerre polynomials); the Husimi Q function is ⟨α|ρ|α⟩/2π;
 * a quadrature distribution is ⟨x_θ|ρ|x_θ⟩ with ⟨n|x_θ⟩ = e^(inθ) ψn(x).
 * Homodyne tomography samples quadratures from that distribution with the
 * seeded generator the other chapters use, and rebuilds ρ by the iterative
 * maximum-likelihood (RρR) algorithm of Lvovsky, J. Opt. B 6, S556 (2004).
 */
import { psi } from '../qm/harmonicOscillator.js'
import { seededRng, hermitianEigen } from '../quantum/densityMatrix.js'

export { seededRng }

// ── complex helpers ─────────────────────────────────────────────────────────

const c = (re, im = 0) => [re, im]
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]]
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const conj = (a) => [a[0], -a[1]]
const cscale = (a, s) => [a[0] * s, a[1] * s]
const abs2 = (a) => a[0] * a[0] + a[1] * a[1]

const factorials = [1]
export function factorial(n) {
  for (let k = factorials.length; k <= n; k += 1) factorials[k] = factorials[k - 1] * k
  return factorials[n]
}

export const zerosMat = (N) => Array.from({ length: N }, () => Array.from({ length: N }, () => c(0)))

/** |ψ⟩⟨ψ| for a ket. */
export function ketToRho(ket) {
  return ket.map((a) => ket.map((b) => cmul(a, conj(b))))
}

export const trace = (rho) => rho.reduce((s, row, i) => s + row[i][0], 0)

export function matMul(A, B) {
  const N = A.length
  const out = zerosMat(N)
  for (let i = 0; i < N; i += 1) {
    for (let k = 0; k < N; k += 1) {
      const a = A[i][k]
      if (a[0] === 0 && a[1] === 0) continue
      for (let j = 0; j < N; j += 1) out[i][j] = cadd(out[i][j], cmul(a, B[k][j]))
    }
  }
  return out
}

export const dagger = (A) => A[0].map((_, j) => A.map((row) => conj(row[j])))

export function purity(rho) {
  let s = 0
  for (let i = 0; i < rho.length; i += 1) for (let j = 0; j < rho.length; j += 1) s += abs2(rho[i][j])
  return s
}

// ── states ──────────────────────────────────────────────────────────────────

export const DEFAULT_N = 24

/** The number state |n⟩. */
export function fockKet(n, N = DEFAULT_N) {
  return Array.from({ length: N }, (_, k) => c(k === n ? 1 : 0))
}

/** The coherent state |α⟩, α = re + i·im, truncated to N levels. */
export function coherentKet(re, im = 0, N = DEFAULT_N) {
  const a = c(re, im)
  const out = []
  let pow = c(1)
  const pre = Math.exp(-abs2(a) / 2)
  for (let n = 0; n < N; n += 1) {
    out.push(cscale(pow, pre / Math.sqrt(factorial(n))))
    pow = cmul(pow, a)
  }
  return out
}

/**
 * Squeezed vacuum S(r)|0⟩ with S(r) = exp(r(a² − a†²)/2), so that for r > 0
 * Var(x) = e^(−2r)/2 and Var(p) = e^(2r)/2. Only even levels are occupied:
 * c(2k) = (−tanh r)^k √((2k)!) / (2^k k! √cosh r).
 */
export function squeezedKet(r, N = DEFAULT_N) {
  const t = Math.tanh(r)
  const pre = 1 / Math.sqrt(Math.cosh(r))
  return Array.from({ length: N }, (_, n) => {
    if (n % 2) return c(0)
    const k = n / 2
    return c(pre * (-t) ** k * Math.sqrt(factorial(n)) / (2 ** k * factorial(k)))
  })
}

/** A cat state ∝ |α⟩ + sign·|−α⟩ for real α (sign +1 even, −1 odd). */
export function catKet(alpha, sign = 1, N = DEFAULT_N) {
  const plus = coherentKet(alpha, 0, N)
  const minus = coherentKet(-alpha, 0, N)
  const raw = plus.map((a, n) => cadd(a, cscale(minus[n], sign)))
  const norm = Math.sqrt(raw.reduce((s, a) => s + abs2(a), 0))
  return raw.map((a) => cscale(a, 1 / norm))
}

/** A thermal state with mean photon number nbar. */
export function thermalRho(nbar, N = DEFAULT_N) {
  const rho = zerosMat(N)
  for (let n = 0; n < N; n += 1) rho[n][n] = c(nbar ** n / (1 + nbar) ** (n + 1))
  return rho
}

/**
 * Loss: the state passes a beam splitter of transmission η, and the
 * reflected light is lost. Kraus operators
 * E_k = Σ_n √C(n, k) η^((n − k)/2) (1 − η)^(k/2) |n − k⟩⟨n|.
 */
export function applyLoss(rho, eta) {
  const N = rho.length
  if (eta >= 1) return rho.map((row) => row.map((v) => [v[0], v[1]]))
  const out = zerosMat(N)
  const binom = (n, k) => factorial(n) / (factorial(k) * factorial(n - k))
  for (let k = 0; k < N; k += 1) {
    const amp = (n) => (n < k ? 0 : Math.sqrt(binom(n, k)) * eta ** ((n - k) / 2) * (1 - eta) ** (k / 2))
    for (let m = k; m < N; m += 1) {
      const am = amp(m)
      if (!am) continue
      for (let n = k; n < N; n += 1) {
        const an = amp(n)
        if (!an) continue
        out[m - k][n - k] = cadd(out[m - k][n - k], cscale(rho[m][n], am * an))
      }
    }
  }
  return out
}

/** The presets the figures and the lab share. */
export const STATES = {
  vacuum: { label: 'Vacuum', make: (N) => ketToRho(fockKet(0, N)) },
  fock1: { label: 'Fock |1⟩', make: (N) => ketToRho(fockKet(1, N)) },
  fock2: { label: 'Fock |2⟩', make: (N) => ketToRho(fockKet(2, N)) },
  coherent: { label: 'Coherent α = 2', make: (N) => ketToRho(coherentKet(2, 0, N)) },
  squeezed: { label: 'Squeezed r = 0.5', make: (N) => ketToRho(squeezedKet(0.5, N)) },
  cat: { label: 'Even cat α = 2', make: (N) => ketToRho(catKet(2, 1, N)) },
  thermal: { label: 'Thermal n̄ = 1', make: (N) => thermalRho(1, N) },
}

export const makeState = (key, N = DEFAULT_N) => STATES[key].make(N)

// ── quadratures ─────────────────────────────────────────────────────────────

/** The quadrature x_θ = x cos θ + p sin θ as a matrix in the Fock basis. */
export function quadratureMatrix(N, theta = 0) {
  const X = zerosMat(N)
  for (let n = 1; n < N; n += 1) {
    const s = Math.sqrt(n / 2)
    // ⟨n−1| a |n⟩ = √n; x_θ = (a e^(−iθ) + a† e^(iθ))/√2.
    X[n - 1][n] = c(s * Math.cos(theta), -s * Math.sin(theta))
    X[n][n - 1] = c(s * Math.cos(theta), s * Math.sin(theta))
  }
  return X
}

/** ⟨x_θ⟩ and Var(x_θ) of a state. */
export function quadratureMoments(rho, theta = 0) {
  const X = quadratureMatrix(rho.length, theta)
  const mean = trace(matMul(rho, X))
  const second = trace(matMul(rho, matMul(X, X)))
  return { mean, variance: second - mean * mean }
}

export const meanPhotons = (rho) => rho.reduce((s, row, n) => s + n * row[n][0], 0)

/** Squeezing in decibels below the vacuum noise: 10 log10(½ / Var). */
export const squeezingDb = (variance) => 10 * Math.log10(0.5 / variance)

/** The probability density of measuring x_θ = x. */
export function quadratureDensity(rho, theta, x) {
  const N = rho.length
  const v = Array.from({ length: N }, (_, n) => cscale(c(Math.cos(n * theta), Math.sin(n * theta)), psi(n, x)))
  // p = Σ_mn conj(v_m) ρ_mn v_n, with v_n = ⟨n|x_θ⟩.
  let s = 0
  for (let m = 0; m < N; m += 1) {
    for (let n = 0; n < N; n += 1) {
      const t = cmul(cmul(conj(v[m]), rho[m][n]), v[n])
      s += t[0]
    }
  }
  return Math.max(0, s)
}

// ── Wigner, Q and P ─────────────────────────────────────────────────────────

/** The generalised Laguerre polynomial L_n^(k)(x). */
export function laguerre(n, k, x) {
  if (n === 0) return 1
  let prev = 1
  let cur = 1 + k - x
  for (let j = 1; j < n; j += 1) {
    const next = ((2 * j + 1 + k - x) * cur - (j + k) * prev) / (j + 1)
    prev = cur
    cur = next
  }
  return cur
}

/**
 * W(x, p) for a density matrix: Σ ρ_mn W_mn(x, p), with (m ≥ n)
 * W_mn = ((−1)^n/π) √(n!/m!) (√2 α)^(m − n)·e^(−2|α|²) L_n^(m−n)(4|α|²) for
 * α = (x + ip)/√2 and W_nm = conj(W_mn). The test checks the conjugation
 * against a coherent state's centre.
 */
export function wigner(rho, x, p) {
  const N = rho.length
  const r2 = (x * x + p * p) / 2 // |α|²
  const g = Math.exp(-2 * r2) / Math.PI
  // powers of 2α* = √2 (x − ip)
  const base = c(Math.SQRT2 * x, -Math.SQRT2 * p)
  const pows = [c(1)]
  for (let d = 1; d < N; d += 1) pows.push(cmul(pows[d - 1], base))
  let s = 0
  for (let n = 0; n < N; n += 1) {
    for (let m = n; m < N; m += 1) {
      const rmn = rho[m][n]
      const rnm = rho[n][m]
      if (!rmn[0] && !rmn[1] && !rnm[0] && !rnm[1]) continue
      const d = m - n
      const mag = (n % 2 ? -1 : 1) * Math.sqrt(factorial(n) / factorial(m)) * laguerre(n, d, 4 * r2) * g
      const wmn = cscale(pows[d], mag) // W of |m⟩⟨n|
      if (d === 0) s += rmn[0] * wmn[0]
      else s += 2 * cmul(rmn, wmn)[0] // ρ_mn W_mn + ρ_nm conj(W_mn) = 2 Re(ρ_mn W_mn)
    }
  }
  return s
}

/** ⟨n|α⟩ for α = (x + ip)/√2. */
function coherentOverlaps(N, x, p) {
  return coherentKet(x / Math.SQRT2, p / Math.SQRT2, N)
}

/** Husimi Q(x, p) = ⟨α|ρ|α⟩/2π, normalised so ∫ Q dx dp = 1. */
export function husimi(rho, x, p) {
  const N = rho.length
  const v = coherentOverlaps(N, x, p)
  let s = 0
  for (let m = 0; m < N; m += 1) {
    for (let n = 0; n < N; n += 1) s += cmul(cmul(conj(v[m]), rho[m][n]), v[n])[0]
  }
  return s / (2 * Math.PI)
}

/** A grid of values f(x, p) on [−L, L]², n points a side, rows from p = L down. */
export function grid(f, L = 4, n = 31) {
  const xs = Array.from({ length: n }, (_, i) => -L + (2 * L * i) / (n - 1))
  const values = xs.slice().reverse().map((p) => xs.map((x) => f(x, p)))
  return { xs, values, L, n }
}

/** ∫∫ f over a grid by the trapezoid rule. */
export function gridIntegral({ xs, values }) {
  const h = xs[1] - xs[0]
  const n = xs.length
  let s = 0
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const w = (i === 0 || i === n - 1 ? 0.5 : 1) * (j === 0 || j === n - 1 ? 0.5 : 1)
      s += w * values[i][j]
    }
  }
  return s * h * h
}

/** ∫ |W| − 1 over a grid: the volume of the negative part, twice over. */
export const negativeVolume = (g) => (gridIntegral({ ...g, values: g.values.map((r) => r.map(Math.abs)) }) - 1) / 2

/**
 * The s-ordered family for Gaussian states. A Gaussian with quadrature
 * variance V in its Wigner function has variance V + ½ in Q (s = −1) and
 * V − ½ in P (s = +1). P exists as an ordinary function only when V ≥ ½ in
 * every direction: that is the dividing line for classical light.
 */
export const orderedVariance = (wignerVariance, s) => wignerVariance - s / 2

/**
 * The even cat ∝ |α⟩ + |−α⟩ (α real) after loss η: W(0, 0) = ⟨parity⟩/π with
 * ⟨parity⟩ = (e^(−2η|α|²) + e^(−2(1−η)|α|²)) / (1 + e^(−2|α|²)). The first
 * term is the two blobs' own parity, negligible for |α| = 2; the second is
 * what is left of the interference fringes.
 */
export function catOriginAfterLoss(alpha, eta) {
  const a2 = alpha * alpha
  return (Math.exp(-2 * eta * a2) + Math.exp(-2 * (1 - eta) * a2)) / (1 + Math.exp(-2 * a2)) / Math.PI
}

/** The factor loss puts on a cat's fringes: e^(−2(1 − η)|α|²). */
export const fringeFactor = (alpha, eta) => Math.exp(-2 * (1 - eta) * alpha * alpha)

/** Thermal light: Var(x) in W is n̄ + ½. */
export const thermalWignerVariance = (nbar) => nbar + 0.5

// ── fidelity ────────────────────────────────────────────────────────────────

/** Uhlmann fidelity F(ρ, σ) = (Tr √(√σ ρ √σ))². */
export function fidelity(rho, sigma) {
  const { values, vectors } = hermitianEigen(sigma)
  const N = sigma.length
  // √σ = V diag(√λ) V†
  const sq = zerosMat(N)
  for (let k = 0; k < N; k += 1) {
    const l = Math.sqrt(Math.max(0, values[k]))
    if (!l) continue
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) sq[i][j] = cadd(sq[i][j], cscale(cmul(vectors[i][k], conj(vectors[j][k])), l))
    }
  }
  const M = matMul(sq, matMul(rho, sq))
  const ev = hermitianEigen(M).values
  const t = ev.reduce((s, l) => s + Math.sqrt(Math.max(0, l)), 0)
  return t * t
}

/**
 * Pad or truncate a density matrix to N levels, renormalised to trace 1 so a
 * truncated truth is still a state (a coherent state with |α| = 2 keeps
 * 99.9% of its weight in 12 levels).
 */
export function resize(rho, N) {
  const out = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (rho[i] && rho[i][j] ? [rho[i][j][0], rho[i][j][1]] : c(0))))
  const t = trace(out)
  return t > 0 ? out.map((row) => row.map((z) => cscale(z, 1 / t))) : out
}

// ── homodyne tomography ─────────────────────────────────────────────────────

export const X_MAX = 6

/**
 * `count` seeded samples of x_θ, drawn by inverting the cumulative
 * distribution of the state's quadrature density on a fine grid.
 */
export function sampleQuadrature(rho, theta, count, rng, G = 600) {
  const dx = (2 * X_MAX) / G
  const cdf = [0]
  for (let i = 0; i < G; i += 1) {
    const x = -X_MAX + (i + 0.5) * dx
    cdf.push(cdf[i] + quadratureDensity(rho, theta, x) * dx)
  }
  const total = cdf[G]
  const xs = []
  for (let s = 0; s < count; s += 1) {
    const u = rng() * total
    let lo = 0
    let hi = G
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (cdf[mid] <= u) lo = mid
      else hi = mid
    }
    const f = (u - cdf[lo]) / Math.max(1e-300, cdf[lo + 1] - cdf[lo])
    xs.push(-X_MAX + (lo + f) * dx)
  }
  return xs
}

/**
 * Seeded homodyne data: `phases` local-oscillator phases θ_k = kπ/phases,
 * `perPhase` quadrature samples at each, all from one generator.
 */
export function sampleHomodyne(rho, { phases = 6, perPhase = 500, seed = 1 } = {}) {
  const rng = seededRng(seed)
  const out = []
  for (let k = 0; k < phases; k += 1) {
    const theta = (k * Math.PI) / phases
    out.push({ theta, xs: sampleQuadrature(rho, theta, perPhase, rng) })
  }
  return out
}

/** Bin homodyne data into histograms of `bins` bins on [−X_MAX, X_MAX]. */
export function binHomodyne(data, bins = 96) {
  const w = (2 * X_MAX) / bins
  return data.map(({ theta, xs }) => {
    const counts = new Array(bins).fill(0)
    for (const x of xs) {
      const i = Math.min(bins - 1, Math.max(0, Math.floor((x + X_MAX) / w)))
      counts[i] += 1
    }
    return { theta, counts, centres: counts.map((_, i) => -X_MAX + (i + 0.5) * w), width: w }
  })
}

/**
 * Maximum-likelihood reconstruction in a Fock basis of N levels. Each bin
 * is a projector |x_θ⟩⟨x_θ| times the bin width; R = Σ (f_j / p_j) Π_j and
 * ρ ← RρR / Tr(RρR), from the maximally mixed state.
 */
export function reconstruct(binned, { N = 12, iterations = 80 } = {}) {
  const proj = []
  let total = 0
  for (const { theta, counts, centres, width } of binned) {
    counts.forEach((cnt, i) => {
      if (!cnt) return
      const sw = Math.sqrt(width)
      const v = Array.from({ length: N }, (_, n) => cscale(c(Math.cos(n * theta), Math.sin(n * theta)), psi(n, centres[i]) * sw))
      proj.push({ v, cnt })
      total += cnt
    })
  }
  let rho = zerosMat(N)
  for (let n = 0; n < N; n += 1) rho[n][n] = c(1 / N)
  for (let it = 0; it < iterations; it += 1) {
    const R = zerosMat(N)
    for (const { v, cnt } of proj) {
      // p = v† ρ v
      let pj = 0
      for (let m = 0; m < N; m += 1) {
        for (let n = 0; n < N; n += 1) pj += cmul(cmul(conj(v[m]), rho[m][n]), v[n])[0]
      }
      const wgt = cnt / total / Math.max(pj, 1e-12)
      for (let m = 0; m < N; m += 1) {
        for (let n = 0; n < N; n += 1) R[m][n] = cadd(R[m][n], cscale(cmul(v[m], conj(v[n])), wgt))
      }
    }
    const next = matMul(R, matMul(rho, R))
    const tr = trace(next)
    rho = next.map((row) => row.map((z) => cscale(z, 1 / tr)))
  }
  return rho
}

/** One call: sample, bin, rebuild, and score against the true state. */
export function tomography(truth, { phases = 6, perPhase = 1000, seed = 1, N = 12, iterations = 80, bins = 96 } = {}) {
  const data = sampleHomodyne(truth, { phases, perPhase, seed })
  const rho = reconstruct(binHomodyne(data, bins), { N, iterations })
  return { data, rho, fidelity: fidelity(rho, resize(truth, N)) }
}
