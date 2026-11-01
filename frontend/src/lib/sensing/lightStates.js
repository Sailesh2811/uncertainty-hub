/**
 * States of Light, QTM 08 Introduction to Quantum Sensing: the teaching
 * module behind the chapter, its figures and its lab.
 *
 * One mode of light is a harmonic oscillator, so the Fock and coherent
 * pieces come from lib/qm/harmonicOscillator.js. Notation, shared with the
 * phase space and photodetection lessons:
 *
 *   x = (a + a†)/√2, p = (a − a†)/(i√2), [x, p] = i, vacuum Var(x) = Var(p) = ½.
 *   A squeezed state with parameter r has Var(x) = e^(−2r)/2 and
 *   Var(p) = e^(2r)/2 (squeezed along x). Squeezing in dB is 10 log10(e^(2r)).
 *   A coherent state |α⟩ has mean photon number |α|².
 *
 * A distribution is an array p[0..nMax] of photon-number probabilities.
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * StatesOfLightChapter.test.jsx / LightStatesLab.test.jsx pin them.
 */
import { photonNumbers, thermalOccupation, H_PLANCK } from '../qm/harmonicOscillator.js'

export { thermalOccupation, H_PLANCK }

export const VACUUM_VAR = 0.5

// ── photon-number distributions ─────────────────────────────────────────────

/** |n⟩: certain to hold n photons. */
export function fockDist(n, nMax) {
  return Array.from({ length: nMax + 1 }, (_, k) => (k === n ? 1 : 0))
}

/** |α⟩: Poisson with mean |α|². */
export const coherentDist = (alphaSize, nMax) => photonNumbers(alphaSize, nMax)

/** Thermal light with mean n̄: Bose-Einstein, p(k) = n̄ᵏ / (1 + n̄)^(k + 1). */
export function thermalDist(nbar, nMax) {
  if (nbar <= 0) return fockDist(0, nMax)
  const q = nbar / (1 + nbar)
  return Array.from({ length: nMax + 1 }, (_, k) => (q ** k) / (1 + nbar))
}

/**
 * Squeezed vacuum with parameter r: only even photon numbers,
 * p(2m) = (tanh r)^(2m) (2m)! / (2^m m!)² / cosh r.
 */
export function squeezedVacuumDist(r, nMax) {
  const out = new Array(nMax + 1).fill(0)
  const t = Math.tanh(Math.abs(r))
  let term = 1 / Math.cosh(r) // m = 0
  for (let m = 0; 2 * m <= nMax; m += 1) {
    out[2 * m] = term
    // ratio p(2m + 2)/p(2m) = t² (2m + 1)(2m + 2) / (4 (m + 1)²) = t² (2m + 1) / (2m + 2)
    term *= (t * t * (2 * m + 1)) / (2 * m + 2)
  }
  return out
}

/** Mean, variance and ⟨n(n − 1)⟩ of a distribution. */
export function stats(dist) {
  let mean = 0
  let second = 0
  for (let k = 0; k < dist.length; k += 1) {
    mean += k * dist[k]
    second += k * k * dist[k]
  }
  const variance = second - mean * mean
  return { mean, variance, factorial2: second - mean, total: dist.reduce((s, p) => s + p, 0) }
}

/** g2(0) = ⟨n(n − 1)⟩ / ⟨n⟩². Null for an empty field. */
export function g2Of(dist) {
  const s = stats(dist)
  return s.mean < 1e-12 ? null : s.factorial2 / (s.mean * s.mean)
}

// ── closed forms ────────────────────────────────────────────────────────────

/** g2(0) of each kind of state. */
export const g2Fock = (n) => (n >= 1 ? 1 - 1 / n : null)
export const G2_COHERENT = 1
export const G2_THERMAL = 2
/** Squeezed vacuum: 3 + 1/n̄ with n̄ = sinh²r. */
export const g2SqueezedVacuum = (r) => 3 + 1 / squeezedMean(r)

/** Photon-number variance: Fock 0, coherent n̄, thermal n̄ + n̄². */
export const varianceFock = () => 0
export const varianceCoherent = (nbar) => nbar
export const varianceThermal = (nbar) => nbar + nbar * nbar
/** Squeezed vacuum: 2 n̄ (n̄ + 1). */
export const varianceSqueezed = (r) => 2 * squeezedMean(r) * (squeezedMean(r) + 1)

/** Mean photon number of a squeezed vacuum: sinh²r. */
export const squeezedMean = (r) => Math.sinh(r) ** 2

/** Relative photon-number noise Δn / n̄. For a coherent state, 1/√n̄: shot noise. */
export const relativeNoise = (mean, variance) => Math.sqrt(variance) / mean

// ── quadratures ─────────────────────────────────────────────────────────────

/** ⟨x⟩ and ⟨p⟩ of a coherent state |α⟩ with α = |α| e^(iθ). */
export function coherentMean(alphaSize, theta = 0) {
  return { x: Math.SQRT2 * alphaSize * Math.cos(theta), p: Math.SQRT2 * alphaSize * Math.sin(theta) }
}

/** Var(x) = Var(p) for |n⟩: n + ½. For thermal light: n̄ + ½. */
export const fockQuadVar = (n) => n + 0.5
export const thermalQuadVar = (nbar) => nbar + 0.5

/** Squeezed along x by r: Var(x) = e^(−2r)/2, Var(p) = e^(2r)/2. */
export const squeezedVarX = (r) => Math.exp(-2 * r) / 2
export const squeezedVarP = (r) => Math.exp(2 * r) / 2

/**
 * The variance of the quadrature at angle φ, x_φ = x cos φ + p sin φ, for a
 * state squeezed by r with its squeezed axis at angle θ.
 */
export function squeezedVarAt(r, theta, phi) {
  const d = phi - theta
  return 0.5 * (Math.exp(-2 * r) * Math.cos(d) ** 2 + Math.exp(2 * r) * Math.sin(d) ** 2)
}

/** dB of a variance relative to the vacuum, positive when quieter: 10 log10(½ / V). */
export const dbBelowVacuum = (v) => 10 * Math.log10(VACUUM_VAR / v)

/** Squeezing in dB for a parameter r: 10 log10(e^(2r)). */
export const squeezingDb = (r) => 10 * Math.log10(Math.exp(2 * r))

/** The r for a squeezing in dB. */
export const rFromDb = (db) => (db * Math.log(10)) / 20

// ── loss ────────────────────────────────────────────────────────────────────

/**
 * A quadrature variance after a loss that keeps a fraction η of the light:
 * the lost part is replaced by vacuum, V' = η V + (1 − η)/2.
 */
export const afterLoss = (v, eta) => eta * v + (1 - eta) / 2

/** Squeezing in dB that survives a loss, for injected squeezing r. */
export const survivingDb = (r, eta) => dbBelowVacuum(afterLoss(squeezedVarX(r), eta))

/**
 * The most squeezing any input can keep through a loss η: even perfect
 * squeezing (V = 0) leaves (1 − η)/2, so the ceiling is 10 log10(1/(1 − η)).
 */
export const maxSurvivingDb = (eta) => (eta >= 1 ? Infinity : 10 * Math.log10(1 / (1 - eta)))

/** The anti-squeezed quadrature after the same loss, in dB above the vacuum. */
export const antiSqueezingDb = (r, eta) => -dbBelowVacuum(afterLoss(squeezedVarP(r), eta))

/**
 * Photon-number distribution after loss η: each photon survives with
 * probability η, independently (a binomial thinning).
 */
export function thinned(dist, eta) {
  if (eta >= 1) return dist.slice()
  const out = new Array(dist.length).fill(0)
  if (eta <= 0) {
    out[0] = dist.reduce((s, p) => s + p, 0)
    return out
  }
  for (let n = 0; n < dist.length; n += 1) {
    if (!dist[n]) continue
    // binomial(n, η), built term by term from k = 0.
    let term = (1 - eta) ** n
    for (let k = 0; k <= n; k += 1) {
      if (k > 0) term = (term * (n - k + 1) * eta) / (k * (1 - eta))
      out[k] += dist[n] * term
    }
  }
  return out
}

// ── a state, by kind, for the figures and the lab ───────────────────────────

/**
 * One description of the four kinds the lab offers. `value` is n for Fock,
 * |α| for coherent, n̄ for thermal and the squeezing in dB for squeezed.
 */
export function describe(kind, value, { theta = 0, nMax = 60 } = {}) {
  if (kind === 'fock') {
    const dist = fockDist(value, nMax)
    return { dist, mean: value, variance: 0, g2: g2Fock(value), varX: fockQuadVar(value), varP: fockQuadVar(value), centre: { x: 0, p: 0 } }
  }
  if (kind === 'coherent') {
    const dist = coherentDist(value, nMax)
    const m = value * value
    return { dist, mean: m, variance: m, g2: m > 0 ? G2_COHERENT : null, varX: VACUUM_VAR, varP: VACUUM_VAR, centre: coherentMean(value, theta) }
  }
  if (kind === 'thermal') {
    const dist = thermalDist(value, nMax)
    return { dist, mean: value, variance: varianceThermal(value), g2: value > 0 ? G2_THERMAL : null, varX: thermalQuadVar(value), varP: thermalQuadVar(value), centre: { x: 0, p: 0 } }
  }
  const r = rFromDb(value)
  const dist = squeezedVacuumDist(r, nMax)
  return {
    dist,
    mean: squeezedMean(r),
    variance: varianceSqueezed(r),
    g2: r > 0 ? g2SqueezedVacuum(r) : null,
    varX: squeezedVarAt(r, theta, 0),
    varP: squeezedVarAt(r, theta, Math.PI / 2),
    centre: { x: 0, p: 0 },
    r,
  }
}

/** Photon energy and mean thermal photons, for the thermal light examples. */
export const photonEnergyJ = (f) => H_PLANCK * f
