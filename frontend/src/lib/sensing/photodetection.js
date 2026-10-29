/**
 * Quantum Photodetection: the teaching module behind the QTM 08 lesson of
 * the same name.
 *
 * Two kinds of detector. A square-law detector counts photons, so it measures
 * the photon number n = a†a. A linear detector (balanced homodyne) measures a
 * field quadrature. Everything here is exact for the states the chapter uses:
 * photon-number distributions for counting, and Gaussian quadrature statistics
 * for homodyne and heterodyne.
 *
 * Notation, shared with states_of_light, phase_space_and_tomography and
 * quantum_harmonic_oscillator:
 *   x = (a + a†)/√2,  p = (a − a†)/(i√2),  [x, p] = i,  vacuum variance ½.
 *   x_θ = (a e^(−iθ) + a† e^(iθ))/√2.
 *   Squeezing r: Var(x) = e^(−2r)/2, quoted in dB as 10 log10(e^(2r)).
 *   Efficiency η is a beam splitter: Var → η Var + (1 − η)/2.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; PhotodetectionChapter.test.jsx and PhotodetectionLab.test.jsx
 * pin them.
 */
import { gaussian } from '../toolkit/statisticsNoise.js'
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

export const VACUUM_VAR = 0.5

// ── from power to photons ───────────────────────────────────────────────────

export const H_PLANCK = 6.62607015e-34
export const C_LIGHT = 299792458
export const E_CHARGE = 1.602176634e-19

/** Photons per second in a beam of power P (W) at wavelength λ (m). */
export const photonRate = (P, lambda) => (P * lambda) / (H_PLANCK * C_LIGHT)

/** Photocurrent (A) when each photon frees an electron with probability η. */
export const photocurrent = (P, lambda, eta) => eta * E_CHARGE * photonRate(P, lambda)

/** Responsivity (A/W) = η e λ / (h c). */
export const responsivity = (lambda, eta) => photocurrent(1, lambda, eta)

// ── photon-number distributions ─────────────────────────────────────────────

/** ln n! by summation; n stays small here. */
function logFactorial(n) {
  let s = 0
  for (let k = 2; k <= n; k += 1) s += Math.log(k)
  return s
}

export const binomial = (n, k) => Math.round(Math.exp(logFactorial(n) - logFactorial(k) - logFactorial(n - k)))

/** Poisson probabilities 0..nMax for a coherent state of mean photon number mu. */
export function coherentDist(mu, nMax = 40) {
  return Array.from({ length: nMax + 1 }, (_, n) => (mu === 0 ? (n === 0 ? 1 : 0) : Math.exp(-mu + n * Math.log(mu) - logFactorial(n))))
}

/** Bose-Einstein probabilities for thermal light of mean nbar. */
export function thermalDist(nbar, nMax = 60) {
  return Array.from({ length: nMax + 1 }, (_, n) => (nbar ** n) / ((1 + nbar) ** (n + 1)))
}

/** A Fock state |N⟩: probability 1 on N. */
export function fockDist(N, nMax = Math.max(N, 10)) {
  return Array.from({ length: nMax + 1 }, (_, n) => (n === N ? 1 : 0))
}

/**
 * Loss before a perfect counter: each photon is detected with probability η,
 * independently. P'(k) = Σ_n P(n) C(n, k) η^k (1 − η)^(n − k).
 */
export function thin(dist, eta) {
  const out = dist.map(() => 0)
  dist.forEach((pn, n) => {
    if (!pn) return
    for (let k = 0; k <= n; k += 1) out[k] += pn * binomial(n, k) * eta ** k * (1 - eta) ** (n - k)
  })
  return out
}

export const meanOf = (d) => d.reduce((s, p, n) => s + p * n, 0)
const secondMoment = (d) => d.reduce((s, p, n) => s + p * n * n, 0)
export const varianceOf = (d) => secondMoment(d) - meanOf(d) ** 2

/** Fano factor var/mean: 1 for Poisson, below 1 for sub-Poissonian light. */
export const fano = (d) => varianceOf(d) / meanOf(d)

/** g2(0) = ⟨n(n − 1)⟩/⟨n⟩², read from a number-resolving detector. */
export const g2 = (d) => (secondMoment(d) - meanOf(d)) / meanOf(d) ** 2

// ── click detectors, dark counts, dead time ─────────────────────────────────

/** Probability a click (on/off) detector of efficiency η fires, with dark-count probability d per window. */
export function clickProbability(dist, eta, d = 0) {
  const none = dist.reduce((s, p, n) => s + p * (1 - eta) ** n, 0)
  return 1 - (1 - d) * none
}

/** Fraction of non-empty pulses of a weak coherent source that carry two or more photons. */
export function multiPhotonShare(mu) {
  const p0 = Math.exp(-mu)
  const p1 = mu * p0
  return (1 - p0 - p1) / (1 - p0)
}

/** Dark-count probability in a window: rate × window (small values). */
export const darkProbability = (rate, window) => rate * window

/** Non-paralysable dead time τ: the measured rate for a true rate R. */
export const measuredRate = (R, tau) => R / (1 + R * tau)

/**
 * Hanbury Brown and Twiss with two click detectors behind a 50:50 splitter,
 * each of efficiency η and dark-count probability d per window. Each photon
 * goes to detector 1 and is seen with probability η/2, the same for detector
 * 2. Returns the singles, the coincidence and g2 as measured, Pc/(P1 P2).
 */
export function hbt(dist, eta, d = 0) {
  const none1 = (1 - d) * dist.reduce((s, p, n) => s + p * (1 - eta / 2) ** n, 0)
  const noneBoth = (1 - d) ** 2 * dist.reduce((s, p, n) => s + p * (1 - eta) ** n, 0)
  const p1 = 1 - none1
  const pc = 1 - 2 * none1 + noneBoth
  return { p1, p2: p1, pc, g2: pc / (p1 * p1) }
}

// ── quadratures and homodyne ────────────────────────────────────────────────

export const deg = (d) => (d * Math.PI) / 180

/** Squeezing r from a quoted dB, and back. */
export const rFromDb = (db) => (db * Math.log(10)) / 20
export const dbFromR = (r) => (20 * r) / Math.log(10)

/** Noise relative to the shot-noise level (vacuum variance ½), in dB. Negative is below shot noise. */
export const dbRelShot = (variance) => 10 * Math.log10(variance / VACUUM_VAR)

/**
 * Quadrature statistics of x_θ for the Gaussian states the chapter uses.
 * state: { kind: 'vacuum' | 'coherent' | 'squeezed' | 'thermal', alpha, phase, r, nbar }
 * Coherent: α = |α| e^(iφ) gives mean √2 |α| cos(θ − φ), variance ½.
 * Squeezed vacuum, squeezed along x: variance ½ (e^(−2r) cos²θ + e^(2r) sin²θ).
 * Thermal: variance nbar + ½ at every θ.
 */
export function quadrature(state, theta) {
  const { kind } = state
  if (kind === 'coherent') {
    const a = state.alpha ?? 0
    const ph = state.phase ?? 0
    return { mean: Math.SQRT2 * a * Math.cos(theta - ph), variance: VACUUM_VAR }
  }
  if (kind === 'squeezed') {
    const r = state.r ?? 0
    return { mean: 0, variance: VACUUM_VAR * (Math.exp(-2 * r) * Math.cos(theta) ** 2 + Math.exp(2 * r) * Math.sin(theta) ** 2) }
  }
  if (kind === 'thermal') return { mean: 0, variance: (state.nbar ?? 0) + VACUUM_VAR }
  return { mean: 0, variance: VACUUM_VAR }
}

/** A Fock state's quadrature variance: n + ½ at every phase, mean 0. */
export const fockQuadratureVariance = (n) => n + VACUUM_VAR

/** Efficiency η as a beam splitter mixing in vacuum: mean scales by √η, variance → η V + (1 − η)/2. */
export function withEfficiency({ mean, variance }, eta) {
  return { mean: Math.sqrt(eta) * mean, variance: eta * variance + (1 - eta) * VACUUM_VAR }
}

/** Homodyne statistics at phase θ and efficiency η. */
export const homodyne = (state, theta, eta = 1) => withEfficiency(quadrature(state, theta), eta)

/**
 * The difference count of a balanced homodyne with a local oscillator of NLO
 * photons per window: n− = √(2 NLO) x_θ, so its variance is 2 NLO Var(x_θ).
 * For the vacuum that is NLO, the shot noise of the oscillator itself.
 */
export const differenceVariance = (variance, nLO) => 2 * nLO * variance

/** Seeded homodyne samples of x_θ: Gaussian with the exact mean and variance. */
export function homodyneSamples(state, theta, eta, n, seed = 1) {
  const { mean, variance } = homodyne(state, theta, eta)
  const rng = seededRng(seed)
  const sd = Math.sqrt(variance)
  return Array.from({ length: n }, () => mean + sd * gaussian(rng))
}

/** Sample mean and variance (divide by n − 1). */
export function sampleStats(xs) {
  const n = xs.length
  const m = xs.reduce((s, v) => s + v, 0) / n
  const v = xs.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)
  return { mean: m, variance: v }
}

/**
 * Heterodyne: both quadratures at once. Splitting the signal in two and
 * homodyning each half on x and p adds one unit of vacuum, so each outcome
 * has variance Var + ½ (the Husimi Q function's spread), and the mean is
 * √2 |α| (cos φ, sin φ) as for homodyne at θ = 0 and 90°.
 */
export function heterodyne(state, eta = 1) {
  const qx = homodyne(state, 0, eta)
  const qp = homodyne(state, Math.PI / 2, eta)
  return {
    x: { mean: qx.mean, variance: qx.variance + VACUUM_VAR },
    p: { mean: qp.mean, variance: qp.variance + VACUUM_VAR },
  }
}

/** Seeded heterodyne outcome pairs. */
export function heterodyneSamples(state, eta, n, seed = 1) {
  const h = heterodyne(state, eta)
  const rng = seededRng(seed)
  const sx = Math.sqrt(h.x.variance)
  const sp = Math.sqrt(h.p.variance)
  return Array.from({ length: n }, () => [h.x.mean + sx * gaussian(rng), h.p.mean + sp * gaussian(rng)])
}

// ── what loss does to squeezing ─────────────────────────────────────────────

/** Measured squeezing and anti-squeezing (dB relative to shot noise) for injected dB and efficiency η. */
export function measuredSqueezing(injectedDb, eta) {
  const r = rFromDb(injectedDb)
  const sq = homodyne({ kind: 'squeezed', r }, 0, eta).variance
  const anti = homodyne({ kind: 'squeezed', r }, Math.PI / 2, eta).variance
  return { squeezed: dbRelShot(sq), anti: dbRelShot(anti) }
}

/** The best squeezing loss allows, with infinite squeezing injected: 10 log10(1 − η). */
export const squeezingLimit = (eta) => 10 * Math.log10(1 - eta)

/** The smallest efficiency that could ever show `db` of squeezing (db > 0). */
export const etaNeeded = (db) => 1 - 10 ** (-db / 10)

/** Format with a real minus sign. */
export function fmt(v, digits = 3) {
  const s = Math.abs(v).toFixed(digits)
  return v < 0 && Number(s) !== 0 ? `−${s}` : s
}
