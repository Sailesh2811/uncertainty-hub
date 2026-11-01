/**
 * The Quantum Harmonic Oscillator: the physics module behind the QTM 02
 * lesson of that name (components/chapters/HarmonicOscillatorChapter.jsx),
 * its figures (Ho...) and QuantumOscillatorLab.
 *
 * Units, unless a function says otherwise: position ξ = x/x0 with the
 * oscillator length x0 = √(ħ/mω), momentum in units of ħ/x0, and energy in
 * units of ħω. In these units H = (p² + ξ²)/2 and the levels are n + ½.
 * Follows Griffiths, Introduction to Quantum Mechanics 3e, Section 2.3, and
 * Shankar, Principles of Quantum Mechanics 2e, the oscillator chapter.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * HarmonicOscillatorChapter.test.jsx / QuantumOscillatorLab.test.jsx pin them.
 */

// ── constants (SI, exact where the SI defines them) ─────────────────────────

export const H_PLANCK = 6.62607015e-34
export const HBAR = H_PLANCK / (2 * Math.PI)
export const K_B = 1.380649e-23
export const E_CHARGE = 1.602176634e-19
export const AMU = 1.66053906660e-27

// ── energies and the ladder ─────────────────────────────────────────────────

/** E_n in units of ħω. */
export const energy = (n) => n + 0.5

/** a†|n⟩ = √(n + 1)|n + 1⟩: the factor. */
export const raiseFactor = (n) => Math.sqrt(n + 1)

/** a|n⟩ = √n|n − 1⟩: the factor (0 for the ground state). */
export const lowerFactor = (n) => Math.sqrt(n)

/** The lowering operator a in the basis |0⟩ … |N − 1⟩: a[m][n] = √n when m = n − 1. */
export function lowering(N) {
  const a = Array.from({ length: N }, () => Array(N).fill(0))
  for (let n = 1; n < N; n += 1) a[n - 1][n] = Math.sqrt(n)
  return a
}

export const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]))

/** The raising operator a†, the transpose of a (its entries are real). */
export const raising = (N) => transpose(lowering(N))

export function matMul(A, B) {
  return A.map((row) => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)))
}

const matSub = (A, B) => A.map((row, i) => row.map((x, j) => x - B[i][j]))

/** N = a†a: diagonal 0, 1, 2, … */
export const numberOperator = (N) => matMul(raising(N), lowering(N))

/**
 * [a, a†] = aa† − a†a in the truncated basis. Exactly the identity in the
 * infinite basis; cutting the ladder at N leaves −(N − 1) in the last slot.
 */
export const commutator = (N) => matSub(matMul(lowering(N), raising(N)), numberOperator(N))

// ── wavefunctions ───────────────────────────────────────────────────────────

/**
 * ψ_n(ξ), normalised so ∫|ψ_n|² dξ = 1, from the stable recurrence
 * ψ_{n+1} = √(2/(n+1)) ξ ψ_n − √(n/(n+1)) ψ_{n−1}.
 * ψ_n is the Hermite polynomial H_n(ξ) times e^{−ξ²/2}, normalised.
 */
export function psi(n, xi) {
  let prev = Math.PI ** -0.25 * Math.exp(-(xi * xi) / 2)
  if (n === 0) return prev
  let cur = Math.SQRT2 * xi * prev
  for (let k = 1; k < n; k += 1) {
    const next = Math.sqrt(2 / (k + 1)) * xi * cur - Math.sqrt(k / (k + 1)) * prev
    prev = cur
    cur = next
  }
  return cur
}

/** |ψ_n(ξ)|². */
export const density = (n, xi) => psi(n, xi) ** 2

/** The classical turning point: where E_n = ξ²/2, so ξ = √(2n + 1). */
export const turningPoint = (n) => Math.sqrt(2 * n + 1)

/** A classical oscillator of amplitude A spends a fraction 1/(π√(A² − ξ²)) dξ near ξ. */
export function classicalDensity(A, xi) {
  if (Math.abs(xi) >= A) return 0
  return 1 / (Math.PI * Math.sqrt(A * A - xi * xi))
}

/** Simpson's rule on [a, b] with an even number of intervals. */
export function simpson(f, a, b, n = 2000) {
  const m = n % 2 ? n + 1 : n
  const h = (b - a) / m
  let s = f(a) + f(b)
  for (let i = 1; i < m; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}

/** The chance of finding the oscillator beyond its classical turning points. */
export function forbiddenProbability(n) {
  const A = turningPoint(n)
  return 2 * simpson((x) => density(n, x), A, A + 14, 4000)
}

/** Number of nodes (zeros) of ψ_n: n. Counted, not assumed. */
export function countNodes(n, span = turningPoint(n) + 3, steps = 4000) {
  let count = 0
  let last = psi(n, -span)
  for (let i = 1; i <= steps; i += 1) {
    const v = psi(n, -span + (2 * span * i) / steps)
    if (Math.sign(v) !== Math.sign(last) && v !== 0) count += 1
    last = v
  }
  return count
}

// ── uncertainty ─────────────────────────────────────────────────────────────

/** ⟨ξ²⟩ = ⟨p²⟩ = n + ½ for |n⟩, and ⟨ξ⟩ = ⟨p⟩ = 0. */
export const x2 = (n) => n + 0.5
export const p2 = (n) => n + 0.5

/** Δx Δp in units of ħ: n + ½. The minimum, ½, is the ground state. */
export const uncertaintyProduct = (n) => Math.sqrt(x2(n) * p2(n))

/** ⟨ξ²⟩ from the wavefunction, as a check on x2(n). */
export const x2Numeric = (n) => {
  const L = turningPoint(n) + 10
  return simpson((x) => x * x * density(n, x), -L, L, 4000)
}

// ── coherent states ─────────────────────────────────────────────────────────

/** p(n) for a coherent state |α⟩: Poisson with mean |α|². */
export function poisson(mean, n) {
  let logp = -mean
  for (let k = 1; k <= n; k += 1) logp += Math.log(mean) - Math.log(k)
  return n === 0 ? Math.exp(-mean) : Math.exp(logp)
}

/** The photon-number distribution of |α⟩ for n = 0 … nMax. */
export const photonNumbers = (alphaSize, nMax) =>
  Array.from({ length: nMax + 1 }, (_, n) => poisson(alphaSize * alphaSize, n))

/** Mean and variance of a list of probabilities over n = 0, 1, … */
export function numberStats(ps) {
  const mean = ps.reduce((s, p, n) => s + n * p, 0)
  const second = ps.reduce((s, p, n) => s + n * n * p, 0)
  return { mean, variance: second - mean * mean }
}

/**
 * ⟨ξ⟩ and ⟨p⟩ of a coherent state |α⟩, α = |α|e^{iθ}, after a time t
 * (ωt in radians): α(t) = α e^{−iωt}, ⟨ξ⟩ = √2 Re α(t), ⟨p⟩ = √2 Im α(t).
 */
export function coherentCentre(alphaSize, theta, wt) {
  return {
    x: Math.SQRT2 * alphaSize * Math.cos(theta - wt),
    p: Math.SQRT2 * alphaSize * Math.sin(theta - wt),
  }
}

/** |ψ_α(ξ)|² at time ωt: the ground-state Gaussian moved to ⟨ξ⟩. */
export function coherentDensity(alphaSize, theta, wt, xi) {
  const { x } = coherentCentre(alphaSize, theta, wt)
  return Math.exp(-((xi - x) ** 2)) / Math.sqrt(Math.PI)
}

/** ⟨α|a|α⟩ check: a|α⟩ = α|α⟩, verified in a truncated number basis. */
export function coherentAmplitudes(alphaSize, nMax) {
  const amps = []
  let c = Math.exp(-(alphaSize * alphaSize) / 2)
  for (let n = 0; n <= nMax; n += 1) {
    if (n > 0) c *= alphaSize / Math.sqrt(n)
    amps.push(c)
  }
  return amps
}

// ── physical oscillators ────────────────────────────────────────────────────

/** Energy quantum hf in joules, and in micro electronvolts. */
export const quantumJ = (f) => H_PLANCK * f
export const quantumMicroeV = (f) => (quantumJ(f) / E_CHARGE) * 1e6

/** The temperature with kT = hf, in kelvin. */
export const quantumKelvin = (f) => quantumJ(f) / K_B

/** Mean thermal occupation, Bose-Einstein: 1/(e^{hf/kT} − 1). */
export const thermalOccupation = (f, T) => 1 / Math.expm1(quantumJ(f) / (K_B * T))

/** Oscillator length x0 = √(ħ/mω) in metres, for a mass in kg and f in Hz. */
export const oscillatorLength = (m, f) => Math.sqrt(HBAR / (m * 2 * Math.PI * f))

/** Ground-state spread Δx = x0/√2, in metres. */
export const groundSpread = (m, f) => oscillatorLength(m, f) / Math.SQRT2

/** The pendulum-like potential 1 − cos φ and its parabola φ²/2 (units of the depth). */
export const cosPotential = (phi) => 1 - Math.cos(phi)
export const parabola = (phi) => (phi * phi) / 2

/** How far the parabola is above 1 − cos φ, as a fraction of 1 − cos φ. */
export const parabolaError = (phi) => (parabola(phi) - cosPotential(phi)) / cosPotential(phi)

/**
 * Transmon-like levels: f_n = n f01 + (α/2) n(n − 1), α the anharmonicity
 * (negative for a transmon). Transition n → n + 1 is f01 + n α.
 */
export const anharmonicLevel = (n, f01, alpha) => n * f01 + (alpha / 2) * n * (n - 1)
export const transition = (n, f01, alpha) => f01 + n * alpha
