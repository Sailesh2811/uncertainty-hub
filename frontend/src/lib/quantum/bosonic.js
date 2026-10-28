/**
 * Bosonic codes: one harmonic oscillator, truncated to a finite Fock space,
 * and the two codes the Cat and GKP lesson builds in it.
 *
 * Conventions (hbar = 1):
 *   x = (a + a†)/√2, p = (a − a†)/(i√2), so the vacuum has Var x = 1/2 and a
 *   coherent state |α⟩ with real α sits at x = √2 α, p = 0.
 *   W(x, p) = (1/π) ∫ ψ*(x + y) ψ(x − y) e^{2ipy} dy, so W(0, 0) = 1/π for
 *   the vacuum and −1/π for any odd-parity state.
 *
 * Every state used here has a real amplitude for real α (coherent states,
 * two- and four-component cats, Fock states, approximate GKP states), so the
 * Fock vectors and density matrices are plain Float64Arrays. Photon loss maps
 * real matrices to real matrices, which keeps that true after loss too.
 *
 * Photon loss is solved exactly rather than stepped: the master equation
 * dρ/dt = κ (a ρ a† − ½{a†a, ρ}) integrates to the pure-loss channel with
 * transmissivity η = e^{−κt}, whose Kraus operators are
 *   K_k |n⟩ = √C(n, k) η^{(n−k)/2} (1 − η)^{k/2} |n − k⟩.
 * For a single photon this is the amplitude-damping channel with γ = 1 − η.
 */

export const DIM = 48
export const SQRT_PI = Math.sqrt(Math.PI)

const LOG_FACT = (() => {
  const t = new Float64Array(200)
  for (let n = 1; n < t.length; n += 1) t[n] = t[n - 1] + Math.log(n)
  return t
})()

export const logFactorial = (n) => LOG_FACT[n]
const logChoose = (n, k) => LOG_FACT[n] - LOG_FACT[k] - LOG_FACT[n - k]

/* ---------- states in the Fock basis ---------- */

export function fock(n, dim = DIM) {
  const v = new Float64Array(dim)
  v[n] = 1
  return v
}

function normalise(v) {
  let s = 0
  for (let i = 0; i < v.length; i += 1) s += v[i] * v[i]
  const r = Math.sqrt(s)
  for (let i = 0; i < v.length; i += 1) v[i] /= r
  return v
}

/** Coherent state |α⟩ for real α: c_n = e^{−α²/2} α^n / √n!. Not renormalised. */
export function coherent(alpha, dim = DIM) {
  const v = new Float64Array(dim)
  const a2 = alpha * alpha
  for (let n = 0; n < dim; n += 1) {
    if (alpha === 0) { v[n] = n === 0 ? 1 : 0; continue }
    const mag = Math.exp(-a2 / 2 + n * Math.log(Math.abs(alpha)) - LOG_FACT[n] / 2)
    v[n] = alpha < 0 && n % 2 ? -mag : mag
  }
  return v
}

/**
 * Cat states built by keeping the coherent amplitudes on one residue class:
 *   |C+⟩ ∝ |α⟩ + |−α⟩ keeps even n, |C−⟩ ∝ |α⟩ − |−α⟩ keeps odd n,
 * and the four-component cat ∝ |α⟩ + i^{-k}|iα⟩ + ... keeps n ≡ k (mod 4).
 */
export function catByResidue(alpha, modulus, residue, dim = DIM) {
  const c = coherent(alpha, dim)
  for (let n = 0; n < dim; n += 1) if (n % modulus !== residue) c[n] = 0
  return normalise(c)
}

export const cat = (alpha, sign = 1, dim = DIM) => catByResidue(alpha, 2, sign > 0 ? 0 : 1, dim)
export const fourCat = (alpha, k = 0, dim = DIM) => catByResidue(alpha, 4, k, dim)

export const dot = (u, v) => {
  let s = 0
  for (let i = 0; i < u.length; i += 1) s += u[i] * v[i]
  return s
}

export const norm2 = (v) => dot(v, v)

/** ⟨α|β⟩ for real α, β: e^{−(α − β)²/2}. ⟨α|−α⟩ = e^{−2α²}. */
export const coherentOverlap = (a, b) => Math.exp(-((a - b) ** 2) / 2)

/** P(n) of a pure state. */
export const photonDistribution = (psi) => Array.from(psi, (c) => c * c)

/** Poisson probability e^{−n̄} n̄^n / n!. */
export const poisson = (nbar, n) => (nbar === 0 ? (n === 0 ? 1 : 0) : Math.exp(-nbar + n * Math.log(nbar) - LOG_FACT[n]))

export function meanPhotons(psi) {
  let s = 0
  for (let n = 0; n < psi.length; n += 1) s += n * psi[n] * psi[n]
  return s
}

/** ⟨(−1)^{a†a}⟩ of a pure state. */
export function parity(psi) {
  let s = 0
  for (let n = 0; n < psi.length; n += 1) s += (n % 2 ? -1 : 1) * psi[n] * psi[n]
  return s
}

/** a|ψ⟩, unnormalised: (a ψ)_n = √(n+1) ψ_{n+1}. */
export function annihilate(psi) {
  const out = new Float64Array(psi.length)
  for (let n = 0; n + 1 < psi.length; n += 1) out[n] = Math.sqrt(n + 1) * psi[n + 1]
  return out
}

/* ---------- density matrices and loss ---------- */

export function densityOf(psi) {
  const d = psi.length
  const rho = Array.from({ length: d }, () => new Float64Array(d))
  for (let i = 0; i < d; i += 1) for (let j = 0; j < d; j += 1) rho[i][j] = psi[i] * psi[j]
  return rho
}

/** Transmissivity η = e^{−κt}. */
export const transmissivity = (kappaT) => Math.exp(-kappaT)

/**
 * The pure-loss channel applied to ρ, exact for any κt:
 *   ρ'_{m m'} = Σ_k √(C(m+k, k) C(m'+k, k)) η^{(m+m')/2} (1 − η)^k ρ_{m+k, m'+k}.
 */
export function applyLoss(rho, kappaT) {
  const d = rho.length
  const eta = transmissivity(kappaT)
  const out = Array.from({ length: d }, () => new Float64Array(d))
  if (kappaT === 0) {
    for (let i = 0; i < d; i += 1) out[i].set(rho[i])
    return out
  }
  const le = Math.log(eta)
  const l1 = 1 - eta > 0 ? Math.log(1 - eta) : -Infinity
  for (let m = 0; m < d; m += 1) {
    for (let mp = 0; mp < d; mp += 1) {
      let s = 0
      for (let k = 0; m + k < d && mp + k < d; k += 1) {
        const r = rho[m + k][mp + k]
        if (r === 0) continue
        if (k > 0 && l1 === -Infinity) break
        const w = Math.exp(0.5 * (logChoose(m + k, k) + logChoose(mp + k, k)) + 0.5 * (m + mp) * le + (k ? k * l1 : 0))
        s += w * r
      }
      out[m][mp] = s
    }
  }
  return out
}

export const traceOf = (rho) => rho.reduce((s, row, i) => s + row[i], 0)

export function parityOf(rho) {
  let s = 0
  for (let n = 0; n < rho.length; n += 1) s += (n % 2 ? -1 : 1) * rho[n][n]
  return s
}

export function meanPhotonsOf(rho) {
  let s = 0
  for (let n = 0; n < rho.length; n += 1) s += n * rho[n][n]
  return s
}

/** ⟨ψ|ρ|ψ⟩, the fidelity of ρ with a pure target. */
export function fidelityWith(psi, rho) {
  let s = 0
  for (let i = 0; i < psi.length; i += 1) {
    if (psi[i] === 0) continue
    let r = 0
    for (let j = 0; j < psi.length; j += 1) r += rho[i][j] * psi[j]
    s += psi[i] * r
  }
  return s
}

/** Fidelity of a stored state against itself after loss κt, by the channel. */
export const storedFidelity = (psi, kappaT) => fidelityWith(psi, applyLoss(densityOf(psi), kappaT))

/** Closed forms the channel must reproduce. */
export const fockFidelity = (n, kappaT) => Math.exp(-n * kappaT)
export const coherentFidelity = (nbar, kappaT) => Math.exp(-nbar * (1 - Math.sqrt(transmissivity(kappaT))) ** 2)

/* ---------- the cat qubit ---------- */

/**
 * Phase-flip probability of a cat qubit stored for κt without correction:
 * start in |C+⟩ (logical |+⟩), lose photons, and read the parity. Each lost
 * photon flips the parity, so P(phase flip) = (1 − ⟨Π⟩)/2.
 */
export function catPhaseFlip(nbar, kappaT, dim = DIM) {
  const psi = cat(Math.sqrt(nbar), 1, dim)
  return (1 - parityOf(applyLoss(densityOf(psi), kappaT))) / 2
}

/** The scale of the bit-flip rate of a stabilised cat: ⟨α|−α⟩ = e^{−2|α|²}. */
export const bitFlipScale = (nbar) => Math.exp(-2 * nbar)

/** Probability that a position measurement finds |α⟩ on the far side, x < 0: ½ erfc(√2 α). */
export const wrongSideProbability = (nbar) => 0.5 * erfc(Math.sqrt(2 * nbar))

/** Binomial tail: probability that more than half of d independent flips occur. */
export function repetitionLogical(d, p) {
  let s = 0
  for (let k = Math.floor(d / 2) + 1; k <= d; k += 1) {
    s += Math.exp(logChoose(d, k) + k * Math.log(p) + (d - k) * Math.log1p(-p))
  }
  return s
}

/**
 * A toy concatenation: d cat qubits in a repetition code against phase flips.
 * Each cat flips phase with p_Z = catPhaseFlip(n̄, κt) per cycle; bit flips are
 * modelled as p_X = e^{−2 n̄} per cat per cycle (prefactor 1, an assumption),
 * and the repetition code does nothing against them, so they add d · p_X.
 */
export function catRepetition({ nbar, kappaT, d }) {
  const pZ = catPhaseFlip(nbar, kappaT)
  const pX = bitFlipScale(nbar)
  const logicalZ = repetitionLogical(d, pZ)
  const logicalX = d * pX
  return { pZ, pX, logicalZ, logicalX, total: logicalZ + logicalX }
}

/* ---------- position wavefunctions and the Wigner function ---------- */

const PI_Q = Math.PI ** -0.25

/** ψ(x) of the coherent state with real α: π^{−1/4} e^{−(x − √2α)²/2}. */
export const psiCoherent = (alpha) => (x) => PI_Q * Math.exp(-((x - Math.SQRT2 * alpha) ** 2) / 2)

/** ψ(x) of |C±⟩ ∝ |α⟩ ± |−α⟩, normalised by 1/√(2(1 ± e^{−2α²})). */
export function psiCat(alpha, sign = 1) {
  const n = 1 / Math.sqrt(2 * (1 + sign * Math.exp(-2 * alpha * alpha)))
  const a = psiCoherent(alpha)
  const b = psiCoherent(-alpha)
  return (x) => n * (a(x) + sign * b(x))
}

/**
 * The squeezing Δ of an approximate GKP state from decibels: each peak has
 * Var x = Δ²/2 (the vacuum has Δ = 1), so S = −10 log10(Δ²).
 */
export const deltaFromDb = (db) => 10 ** (-db / 20)
export const dbFromDelta = (delta) => -10 * Math.log10(delta * delta)

/**
 * Approximate GKP logical state μ ∈ {0, 1} in position: Gaussian peaks of
 * width Δ at x_s = (2s + μ)√π under a Gaussian envelope e^{−Δ² x_s²/2}.
 * Unnormalised; wigner() normalises on its grid.
 */
export function psiGkp(mu, delta, peaks = 4) {
  const centres = []
  for (let s = -peaks; s <= peaks; s += 1) centres.push((2 * s + mu) * SQRT_PI)
  return (x) => {
    let v = 0
    for (const c of centres) v += Math.exp(-((delta * c) ** 2) / 2) * Math.exp(-((x - c) ** 2) / (2 * delta * delta))
    return v
  }
}

/**
 * W(x, p) on an (2n+1) × (2n+1) grid over [−L, L]², for a real wavefunction
 * ψ: W = (1/π) ∫ ψ(x + y) ψ(x − y) cos(2py) dy, by the midpoint-free
 * trapezoid sum with step h over |y| ≤ Y. ψ is normalised on the same line
 * first, so W integrates to 1.
 */
export function wigner(psiFn, { L = 5, n = 30, h = 0.04, Y = 8 } = {}) {
  const dx = L / n
  const J = Math.round(Y / h)
  // ψ on the fine line z = k h, k in [−K, K], with K covering x ± y.
  const K = Math.ceil((L + Y) / h) + 2
  const line = new Float64Array(2 * K + 1)
  let s = 0
  for (let k = -K; k <= K; k += 1) {
    const v = psiFn(k * h)
    line[k + K] = v
    s += v * v * h
  }
  const nrm = 1 / Math.sqrt(s)
  for (let i = 0; i < line.length; i += 1) line[i] *= nrm
  const at = (z) => {
    // linear interpolation on the fine line
    const t = z / h + K
    const i = Math.floor(t)
    const f = t - i
    if (i < 0 || i + 1 >= line.length) return 0
    return line[i] * (1 - f) + line[i + 1] * f
  }
  const xs = Array.from({ length: 2 * n + 1 }, (_, i) => -L + i * dx)
  const ps = xs.slice()
  const cosT = ps.map((p) => {
    const c = new Float64Array(2 * J + 1)
    for (let j = -J; j <= J; j += 1) c[j + J] = Math.cos(2 * p * j * h)
    return c
  })
  const W = xs.map(() => new Float64Array(ps.length))
  const prod = new Float64Array(2 * J + 1)
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < xs.length; i += 1) {
    const x = xs[i]
    for (let j = -J; j <= J; j += 1) prod[j + J] = at(x + j * h) * at(x - j * h)
    for (let q = 0; q < ps.length; q += 1) {
      const c = cosT[q]
      let acc = 0
      for (let j = 0; j < prod.length; j += 1) acc += prod[j] * c[j]
      const w = (acc * h) / Math.PI
      W[q][i] = w
      if (w < min) min = w
      if (w > max) max = w
    }
  }
  return { xs, ps, W, min, max, dx }
}

/** Single-point Wigner value, for tests: same integral at one (x, p). */
export function wignerAt(psiFn, x, p, { h = 0.01, Y = 10 } = {}) {
  let s = 0
  for (let k = -Math.ceil(20 / h); k <= Math.ceil(20 / h); k += 1) s += psiFn(k * h) ** 2 * h
  let acc = 0
  const J = Math.round(Y / h)
  for (let j = -J; j <= J; j += 1) {
    const y = j * h
    acc += psiFn(x + y) * psiFn(x - y) * Math.cos(2 * p * y)
  }
  return (acc * h) / (Math.PI * s)
}

/* ---------- GKP shift errors ---------- */

/**
 * Decode one quadrature shift u: measure u modulo √π, round to the nearest
 * multiple m√π and shift back by it. The residual u − m√π is what is left;
 * the logical operator is flipped when m is odd.
 */
export function gkpDecode(u) {
  const m = Math.round(u / SQRT_PI)
  return { m, residual: u - m * SQRT_PI, flip: Math.abs(m) % 2 === 1 }
}

/** Standard normal CDF via erfc. */
export const normalCdf = (z) => 0.5 * erfc(-z / Math.SQRT2)

/**
 * Exact per-quadrature logical error for a Gaussian shift of width σ: the
 * probability that u rounds to an odd multiple of √π.
 */
export function gkpQuadratureError(sigma) {
  if (sigma <= 0) return 0
  let p = 0
  for (let m = 1; m < 60; m += 2) {
    const lo = (m - 0.5) * SQRT_PI / sigma
    const hi = (m + 0.5) * SQRT_PI / sigma
    p += 2 * (normalCdf(hi) - normalCdf(lo))
  }
  return p
}

/**
 * Shift width from finite squeezing and channel noise together: a peak of
 * width Δ already carries Var = Δ²/2, which adds to the noise variance σ².
 * This treats the finite-squeezing blur as one more Gaussian shift, the usual
 * first approximation; it ignores the envelope.
 */
export const effectiveSigma = (sigma, delta) => Math.sqrt(sigma * sigma + (delta * delta) / 2)

/** Probability of a logical error in either quadrature: 1 − (1 − p)². */
export const gkpLogicalError = (sigmaEff) => {
  const p = gkpQuadratureError(sigmaEff)
  return 1 - (1 - p) ** 2
}

/** mulberry32, the seeded generator the lab uses so counts repeat. */
export function seededRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function gaussian(rng) {
  let u = 0
  while (u === 0) u = rng()
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/**
 * Seeded Monte Carlo: draw (u, v) shifts with width σ_eff in both quadratures,
 * decode each, count trials with any logical flip.
 */
export function gkpMonteCarlo({ sigma, db, trials = 5000, seed = 2 }) {
  const s = effectiveSigma(sigma, deltaFromDb(db))
  const rng = seededRng(seed)
  let errors = 0
  let xFlips = 0
  let zFlips = 0
  for (let t = 0; t < trials; t += 1) {
    const fx = gkpDecode(s * gaussian(rng)).flip
    const fp = gkpDecode(s * gaussian(rng)).flip
    if (fx) xFlips += 1
    if (fp) zFlips += 1
    if (fx || fp) errors += 1
  }
  return { sigmaEff: s, errors, xFlips, zFlips, trials, rate: errors / trials, exact: gkpLogicalError(s) }
}

/* ---------- erfc ---------- */

/** Complementary error function (Numerical Recipes erfcc, |error| < 1.2e−7 relative). */
export function erfc(x) {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418
    + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587
    + t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}
