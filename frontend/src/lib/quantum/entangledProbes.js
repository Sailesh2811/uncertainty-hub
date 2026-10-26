// Entangled probes: GHZ phase estimation and spin squeezing.
//
// The maths behind the "GHZ Probes and Spin Squeezing" chapter and its lab.
// Two halves, each computed two ways where it can be:
//
//   * GHZ. A statevector simulator builds (|0…0⟩ + |1…1⟩)/√2 with H and a
//     CNOT fan-out, applies the phase gate diag(1, e^{iφ}) to every qubit and
//     reads the parity ⟨X⊗…⊗X⟩. The closed form is cos(Nφ). Independent
//     dephasing multiplies every qubit's coherence by c = e^{−γt}, which a
//     2^N density matrix shows takes the GHZ coherence to c^N = e^{−Nγt}.
//   * Collective spin. N spin-½ in the symmetric (Dicke) subspace, dimension
//     N + 1, basis |J, m⟩ with J = N/2. One-axis twisting is
//     exp(−iμ Jz²/2), diagonal in that basis. Moments are computed from the
//     ladder operator and checked against Kitagawa and Ueda's closed forms
//     and, for small N, against the full 2^N qubit space.
//
// Conventions: φ is the phase per qubit per run, so a GHZ state of N qubits
// gathers Nφ. Phases are in radians. γ is a dephasing rate and t a run time
// in matching units (the lab uses 1/ms and ms). F_Q is the quantum Fisher
// information; δφ = 1/√F for one shot. The Wineland parameter is
// ξ² = N Var(J⊥,min) / ⟨Jx⟩².

import { seededRng } from './densityMatrix.js'

export { seededRng }

const TAU = 2 * Math.PI

/** Wrap an angle to [0, 2π). */
export const wrap = (x) => ((x % TAU) + TAU) % TAU

/** Circular distance between two angles, in [0, π]. */
export const circDist = (a, b) => {
  const d = wrap(a - b)
  return Math.min(d, TAU - d)
}

// ── a small statevector simulator ───────────────────────────────────────────
// Complex numbers are [re, im]. Qubit q is bit q of the basis index.

function zeros(n) {
  const v = []
  for (let i = 0; i < (1 << n); i += 1) v.push([0, 0])
  return v
}

function applyOne(state, q, g) {
  // g = [[a, b], [c, d]] with complex entries
  const out = state.map((z) => [z[0], z[1]])
  const bit = 1 << q
  for (let i = 0; i < state.length; i += 1) {
    if (i & bit) continue
    const a0 = state[i]
    const a1 = state[i | bit]
    const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]
    const add = (x, y) => [x[0] + y[0], x[1] + y[1]]
    out[i] = add(mul(g[0][0], a0), mul(g[0][1], a1))
    out[i | bit] = add(mul(g[1][0], a0), mul(g[1][1], a1))
  }
  return out
}

function applyCnot(state, c, t) {
  const out = state.map((z) => [z[0], z[1]])
  for (let i = 0; i < state.length; i += 1) {
    if (i & (1 << c)) out[i ^ (1 << t)] = [state[i][0], state[i][1]]
  }
  return out
}

const S2 = Math.SQRT1_2
const H = [[[S2, 0], [S2, 0]], [[S2, 0], [-S2, 0]]]
const phaseGate = (phi) => [[[1, 0], [0, 0]], [[0, 0], [Math.cos(phi), Math.sin(phi)]]]

/** The GHZ preparation: H on qubit 0, then CNOT from qubit 0 to each other qubit. */
export function prepareGhz(N) {
  let s = zeros(N)
  s[0] = [1, 0]
  s = applyOne(s, 0, H)
  for (let q = 1; q < N; q += 1) s = applyCnot(s, 0, q)
  return s
}

/** The circuit: prepare GHZ, then the phase gate diag(1, e^{iφ}) on every qubit. */
export function ghzCircuitState(N, phi) {
  let s = prepareGhz(N)
  for (let q = 0; q < N; q += 1) s = applyOne(s, q, phaseGate(phi))
  return s
}

/** The closed form: amplitude 1/√2 on |0…0⟩ and e^{iNφ}/√2 on |1…1⟩. */
export function ghzClosedForm(N, phi) {
  const s = zeros(N)
  s[0] = [S2, 0]
  s[(1 << N) - 1] = [S2 * Math.cos(N * phi), S2 * Math.sin(N * phi)]
  return s
}

/** ⟨X⊗…⊗X⟩ of a statevector: X on every qubit flips every bit. */
export function parityOfState(state) {
  const all = state.length - 1
  let re = 0
  for (let i = 0; i < state.length; i += 1) {
    const a = state[i]
    const b = state[i ^ all]
    re += a[0] * b[0] + a[1] * b[1]
  }
  return re
}

/**
 * Readout by the inverse circuit: undo the CNOT fan-out, then H on qubit 0.
 * Returns the probability that qubit 0 reads 0, which is (1 + cos Nφ)/2.
 */
export function decodeProbability(N, phi) {
  let s = ghzCircuitState(N, phi)
  for (let q = N - 1; q >= 1; q -= 1) s = applyCnot(s, 0, q)
  s = applyOne(s, 0, H)
  let p = 0
  for (let i = 0; i < s.length; i += 1) if (!(i & 1)) p += s[i][0] ** 2 + s[i][1] ** 2
  return p
}

/** Mean parity of a GHZ probe with visibility V: V cos(Nφ). An extra phase α on one qubit gives V cos(Nφ + α). */
export const ghzParity = (N, phi, V = 1, alpha = 0) => V * Math.cos(N * phi + alpha)

/** The fringe repeats every 2π/N in φ. */
export const fringePeriod = (N) => TAU / N

// ── dephasing ───────────────────────────────────────────────────────────────

/** One qubit's coherence after time t at dephasing rate γ: e^{−γt}. */
export const qubitCoherence = (gamma, t) => Math.exp(-gamma * t)

/** The GHZ coherence: every qubit's factor multiplies, e^{−Nγt}. */
export const ghzVisibility = (N, gamma, t) => Math.exp(-N * gamma * t)

/**
 * The GHZ density matrix after the phase and independent dephasing with
 * per-qubit coherence c: each element ρ_ab is multiplied by c to the number
 * of bits in which a and b differ. Complex matrix of [re, im].
 */
export function dephasedGhzDensity(N, phi, c) {
  const psi = ghzCircuitState(N, phi)
  const d = psi.length
  const rho = []
  for (let a = 0; a < d; a += 1) {
    const row = []
    for (let b = 0; b < d; b += 1) {
      const x = psi[a]
      const y = psi[b]
      let diff = a ^ b
      let k = 0
      while (diff) { k += diff & 1; diff >>= 1 }
      const f = c ** k
      row.push([(x[0] * y[0] + x[1] * y[1]) * f, (x[1] * y[0] - x[0] * y[1]) * f])
    }
    rho.push(row)
  }
  return rho
}

/** Tr ρ X⊗…⊗X for a density matrix. */
export function parityOfDensity(rho) {
  const all = rho.length - 1
  let re = 0
  for (let a = 0; a < rho.length; a += 1) re += rho[a][a ^ all][0]
  return re
}

// ── precision per shot ──────────────────────────────────────────────────────

/** Fisher information about φ of one ±1 parity shot with mean V cos(Nφ). */
export function parityFisher(N, phi, V = 1) {
  const p = V * Math.cos(N * phi)
  const dp = -N * V * Math.sin(N * phi)
  const den = 1 - p * p
  return den < 1e-15 ? 0 : (dp * dp) / den
}

/** Error propagation for one parity shot: δφ = √(1 − P²) / |dP/dφ| = 1/√F. */
export const parityDeltaPhi = (N, phi, V = 1) => 1 / Math.sqrt(parityFisher(N, phi, V))

/** Best single-shot δφ of a GHZ probe with visibility V (at a fringe midpoint): 1/(NV). */
export const ghzDeltaPhi = (N, V = 1) => 1 / (N * V)

/** Best single-shot δφ of N independent qubits, each with visibility V: 1/(√N V). */
export const productDeltaPhi = (N, V = 1) => 1 / (Math.sqrt(N) * V)

/** Quantum Fisher information of the dephased GHZ state: N² e^{−2Nγt}. */
export const ghzQfi = (N, gamma, t) => N * N * ghzVisibility(N, gamma, t) ** 2

/** Fisher information of N dephased product qubits: N e^{−2γt}. */
export const productQfi = (N, gamma, t) => N * qubitCoherence(gamma, t) ** 2

/**
 * Frequency estimation in a fixed total time T (Huelga et al. 1997). A run of
 * length t gathers φ = ωt, so one run gives Fisher information t² F_φ about ω,
 * and T/t runs fit in T. Information about ω per unit of total time:
 *   product: N t e^{−2γt},   GHZ: N² t e^{−2Nγt}.
 */
export function infoRate(N, gamma, t, entangled) {
  return entangled ? N * N * t * Math.exp(-2 * N * gamma * t) : N * t * Math.exp(-2 * gamma * t)
}

/** The run time that maximises infoRate: 1/(2γ) for the product, 1/(2Nγ) for GHZ. */
export const optimalRunTime = (N, gamma, entangled) => (entangled ? 1 / (2 * N * gamma) : 1 / (2 * gamma))

/** Smallest δω after total time T at the optimal run time: √(2eγ/(NT)) either way. */
export function bestFrequencyError(N, gamma, T, entangled) {
  const t = optimalRunTime(N, gamma, entangled)
  return 1 / Math.sqrt(T * infoRate(N, gamma, t, entangled))
}

/** The run time below which GHZ beats the product state per shot: ln √N / ((N − 1)γ). */
export const crossoverTime = (N, gamma) => (N > 1 ? Math.log(Math.sqrt(N)) / ((N - 1) * gamma) : Infinity)

// ── sampled shots ───────────────────────────────────────────────────────────

/** Draw `shots` parity outcomes (±1) with mean `mean`. Returns the count of +1 and the sample mean. */
export function sampleParity(mean, shots, rng) {
  const p = (1 + mean) / 2
  let plus = 0
  for (let i = 0; i < shots; i += 1) if (rng() < p) plus += 1
  return { plus, minus: shots - plus, mean: (2 * plus - shots) / shots }
}

/**
 * Resolving the 2π/N ambiguity with a ladder of probe sizes M = 1, 2, 4, …
 * (Kitaev's idea; the robust form of Kimmel, Low and Yoder 2015). At stage k
 * a probe that gathers Mφ is read twice, with the cos setting and with an
 * extra −π/2 on one qubit (the sin setting), `shots` times each. That gives
 * θ = Mφ mod 2π, and M candidates (θ + 2πj)/M for φ. Keep the candidate
 * nearest the previous stage's estimate.
 */
export function ladderEstimate(phi, { stages = 4, shots = 24, rng = seededRng(1), visibility = 1 } = {}) {
  const out = []
  let est = null
  let uses = 0
  for (let k = 0; k < stages; k += 1) {
    const M = 2 ** k
    const c = sampleParity(ghzParity(M, phi, visibility), shots, rng).mean
    const s = sampleParity(ghzParity(M, phi, visibility, -Math.PI / 2), shots, rng).mean
    uses += 2 * shots * M
    const theta = wrap(Math.atan2(s, c))
    const candidates = []
    for (let j = 0; j < M; j += 1) candidates.push(wrap((theta + TAU * j) / M))
    let pick = candidates[0]
    if (est !== null) {
      pick = candidates.reduce((best, x) => (circDist(x, est) < circDist(best, est) ? x : best), candidates[0])
    }
    est = pick
    out.push({ M, cos: c, sin: s, theta, candidates, estimate: est, error: circDist(est, phi), uses })
  }
  return out
}

// ── collective spin in the symmetric subspace ───────────────────────────────
// Basis index k = 0..N is the number of qubits up, m = k − N/2.

function logBinomials(N) {
  const lf = [0]
  for (let i = 1; i <= N; i += 1) lf.push(lf[i - 1] + Math.log(i))
  return Array.from({ length: N + 1 }, (_, k) => lf[N] - lf[k] - lf[N - k])
}

/** The coherent spin state along +x: amplitudes √C(N, k) / 2^{N/2}, real. Complex [re, im] per k. */
export function coherentSpinState(N) {
  const lb = logBinomials(N)
  return lb.map((l) => [Math.exp(0.5 * l - 0.5 * N * Math.LN2), 0])
}

/** One-axis twisting exp(−iμ Jz²/2) applied in the Dicke basis. */
export function twist(amps, mu) {
  const N = amps.length - 1
  return amps.map(([re, im], k) => {
    const m = k - N / 2
    const a = (-mu * m * m) / 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    return [re * c - im * s, re * s + im * c]
  })
}

/**
 * First and second moments of the collective spin for Dicke amplitudes:
 * ⟨Jx⟩, ⟨Jy⟩, ⟨Jz⟩, and the covariances Vyy, Vzz, Cyz (symmetrised).
 */
export function spinMoments(amps) {
  const N = amps.length - 1
  const J = N / 2
  const m = (k) => k - J
  const sp = (k) => Math.sqrt((N - k) * (k + 1)) // J+ |k⟩ = sp(k) |k + 1⟩
  // conj(x) · y
  const cdot = (x, y) => [x[0] * y[0] + x[1] * y[1], x[0] * y[1] - x[1] * y[0]]
  let jz = 0
  let jz2 = 0
  const jp = [0, 0]
  const jp2 = [0, 0]
  const jpz = [0, 0]
  for (let k = 0; k <= N; k += 1) {
    const p = amps[k][0] ** 2 + amps[k][1] ** 2
    jz += m(k) * p
    jz2 += m(k) ** 2 * p
    if (k < N) {
      const t = cdot(amps[k + 1], amps[k])
      jp[0] += sp(k) * t[0]
      jp[1] += sp(k) * t[1]
      jpz[0] += sp(k) * (m(k) + m(k + 1)) * t[0]
      jpz[1] += sp(k) * (m(k) + m(k + 1)) * t[1]
    }
    if (k < N - 1) {
      const t = cdot(amps[k + 2], amps[k])
      jp2[0] += sp(k + 1) * sp(k) * t[0]
      jp2[1] += sp(k + 1) * sp(k) * t[1]
    }
  }
  const jx = jp[0]
  const jy = jp[1]
  const jy2 = (J * (J + 1) - jz2 - jp2[0]) / 2
  const jx2 = (J * (J + 1) - jz2 + jp2[0]) / 2
  return {
    jx, jy, jz,
    Vxx: jx2 - jx * jx,
    Vyy: jy2 - jy * jy,
    Vzz: jz2 - jz * jz,
    Cyz: jpz[1] / 2 - jy * jz,
  }
}

/** The twisted state's moments: CSS along x, then exp(−iμ Jz²/2). */
export const twistedMoments = (N, mu) => spinMoments(twist(coherentSpinState(N), mu))

/**
 * Variance of the readout component J_θ = cos θ Jz + sin θ Jy (θ in radians,
 * θ = 0 is the bare Jz readout).
 */
export function varianceAt(mom, theta) {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  return c * c * mom.Vzz + s * s * mom.Vyy + 2 * s * c * mom.Cyz
}

/** Smallest and largest variance perpendicular to x, and the angle θ (in (−π/2, π/2]) of the smallest. */
export function principalVariances(mom) {
  const avg = (mom.Vzz + mom.Vyy) / 2
  const half = (mom.Vzz - mom.Vyy) / 2
  const R = Math.hypot(half, mom.Cyz)
  let theta = 0.5 * Math.atan2(mom.Cyz, half) + Math.PI / 2
  while (theta > Math.PI / 2) theta -= Math.PI
  while (theta <= -Math.PI / 2) theta += Math.PI
  return { min: avg - R, max: avg + R, theta }
}

/** The Wineland parameter ξ² = N Var / ⟨Jx⟩². With no variance given, the smallest perpendicular one. */
export function winelandXi2(N, mom, variance = principalVariances(mom).min) {
  return (N * variance) / (mom.jx * mom.jx)
}

/** ξ² in decibels: 10 log10 ξ². Negative is a gain. */
export const toDb = (x) => 10 * Math.log10(x)

/** ξ² of N spins twisted by μ, read along the best axis. */
export const squeezingXi2 = (N, mu) => winelandXi2(N, twistedMoments(N, mu))

/**
 * Kitagawa and Ueda (1993), closed forms for the state along x under
 * exp(−iμ Jz²/2): smallest perpendicular variance and ⟨Jx⟩.
 */
export function kitagawaUeda(N, mu) {
  const A = 1 - Math.cos(mu) ** (N - 2)
  const B = 4 * Math.sin(mu / 2) * Math.cos(mu / 2) ** (N - 2)
  const vmin = (N / 4) * (1 + ((N - 1) / 4) * (A - Math.sqrt(A * A + B * B)))
  const vmax = (N / 4) * (1 + ((N - 1) / 4) * (A + Math.sqrt(A * A + B * B)))
  const jx = (N / 2) * Math.cos(mu / 2) ** (N - 1)
  return { vmin, vmax, jx, xi2: (N * vmin) / (jx * jx) }
}

/** The twisting strength μ that minimises ξ² for N spins, by a scan then golden section. */
export function optimalTwist(N) {
  const f = (mu) => squeezingXi2(N, mu)
  let best = { mu: 0, xi2: 1 }
  const lo = Math.log(1e-4)
  const hi = Math.log(1.5)
  const steps = 200
  for (let i = 0; i <= steps; i += 1) {
    const mu = Math.exp(lo + ((hi - lo) * i) / steps)
    const v = f(mu)
    if (v < best.xi2) best = { mu, xi2: v }
  }
  let a = best.mu * Math.exp(-(hi - lo) / steps)
  let b = best.mu * Math.exp((hi - lo) / steps)
  const g = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 80; i += 1) {
    const c = b - g * (b - a)
    const d = a + g * (b - a)
    if (f(c) < f(d)) b = d
    else a = c
  }
  const mu = (a + b) / 2
  const xi2 = f(mu)
  return { mu, xi2, dB: toDb(xi2) }
}

/** Slope of log ξ²_opt against log N between two sizes. */
export function squeezingSlope(N1, N2) {
  return (Math.log(optimalTwist(N2).xi2) - Math.log(optimalTwist(N1).xi2)) / (Math.log(N2) - Math.log(N1))
}

// ── the same thing in the full 2^N qubit space, for small N ─────────────────

/**
 * Coherent state along x (every qubit |+⟩), twisted by exp(−iμ Jz²/2) with
 * Jz = Σ Zᵢ/2, in the full 2^N space. Returns its moments, for checking the
 * Dicke computation.
 */
export function qubitSpaceMoments(N, mu) {
  const d = 1 << N
  const amp = []
  for (let i = 0; i < d; i += 1) {
    let up = 0
    for (let q = 0; q < N; q += 1) if (!(i & (1 << q))) up += 1
    const m = up - N / 2
    const a = (-mu * m * m) / 2
    const r = 1 / Math.sqrt(d)
    amp.push([r * Math.cos(a), r * Math.sin(a)])
  }
  // apply a sum of single-qubit Paulis / 2
  const apply = (v, which) => {
    const out = zeros(N)
    for (let q = 0; q < N; q += 1) {
      for (let i = 0; i < d; i += 1) {
        const j = i ^ (1 << q)
        const bit = (i >> q) & 1 // 0 means |0⟩ = up
        if (which === 'z') {
          const s = bit ? -0.5 : 0.5
          out[i][0] += s * v[i][0]
          out[i][1] += s * v[i][1]
        } else if (which === 'x') {
          out[j][0] += 0.5 * v[i][0]
          out[j][1] += 0.5 * v[i][1]
        } else {
          // Y|0⟩ = i|1⟩, Y|1⟩ = −i|0⟩
          const s = bit ? -0.5 : 0.5
          out[j][0] += -s * v[i][1]
          out[j][1] += s * v[i][0]
        }
      }
    }
    return out
  }
  const inner = (x, y) => x.reduce((acc, a, i) => acc + a[0] * y[i][0] + a[1] * y[i][1], 0)
  const X = apply(amp, 'x')
  const Y = apply(amp, 'y')
  const Z = apply(amp, 'z')
  const jx = inner(amp, X)
  const jy = inner(amp, Y)
  const jz = inner(amp, Z)
  return {
    jx, jy, jz,
    Vyy: inner(Y, Y) - jy * jy,
    Vzz: inner(Z, Z) - jz * jz,
    Cyz: inner(Y, Z) - jy * jz, // Re⟨Y Z⟩ is the symmetrised product
  }
}
