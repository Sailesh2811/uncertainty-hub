// Numerics for the Ramsey magnetometer project (ramsey-magnetometer): one NV
// electron spin read out shot by shot. Units follow the code track: fields in
// µT, times in µs, frequencies in MHz, so γ·B·τ counts turns directly.
//
// Ramsey: π/2, wait τ, π/2 turned back. The spin gains φ = 2πγBτ and is read
// in |1⟩ with P = (1 − C cos φ)/2, where C = c0·exp(−(τ/T2*)²) is the contrast
// left after Gaussian dephasing. Hahn echo: a π pulse at τ/2 reverses the
// phase gained in the second half, so a steady field cancels and a field
// b·sin(2πft) (t from the first pulse) adds most near f = 1/τ.
//
// The code track computes the same quantities in numpy; the shared numbers
// (best wait 1.000 µs and 12.10 nT/√Hz with 2 µs overhead, the echo peak at
// 0.93/τ, σR = 35.5) are pinned in magnetometer.test.js.

import { GAMMA_MHZ_PER_MT, t2DecoupledUs } from '../../components/chapters/figures/nvMath.js'
import { seededRng } from './tomography.js'

export { seededRng }

/** NV gyromagnetic ratio in MHz per µT (0.02802), and in Hz per tesla. */
export const GAMMA_MHZ_PER_UT = GAMMA_MHZ_PER_MT / 1000
export const GAMMA_HZ_PER_T = GAMMA_MHZ_PER_MT * 1e9

/** Ramsey phase in radians for a field bUT held for tauUs. */
export const ramseyPhase = (bUT, tauUs) => 2 * Math.PI * GAMMA_MHZ_PER_UT * bUT * tauUs

/** Contrast after Gaussian dephasing: c0·exp(−(τ/T2*)²). */
export const dephasedContrast = (tauUs, t2Star = Infinity, c0 = 1) => c0 * Math.exp(-((tauUs / t2Star) ** 2))

/** Probability of reading |1⟩ after the Ramsey sequence. */
export function ramseyP(bUT, tauUs, { t2Star = Infinity, c0 = 1 } = {}) {
  return (1 - dephasedContrast(tauUs, t2Star, c0) * Math.cos(ramseyPhase(bUT, tauUs))) / 2
}

/** Fields that differ by this much give the same fringe at one wait (µT). */
export const fieldPeriod = (tauUs) => 1 / (GAMMA_MHZ_PER_UT * tauUs)

/** dP/dB in 1/µT. */
export function slopeP(bUT, tauUs, { t2Star = Infinity, c0 = 1 } = {}) {
  const C = dephasedContrast(tauUs, t2Star, c0)
  return (C / 2) * Math.sin(ramseyPhase(bUT, tauUs)) * 2 * Math.PI * GAMMA_MHZ_PER_UT * tauUs
}

/**
 * Field spread of the spin bath that gives a coherence time T2* (µT):
 * averaging cos over a Gaussian phase of width σφ gives exp(−σφ²/2).
 */
export const bathSpread = (t2Star) => Math.SQRT2 / (2 * Math.PI * GAMMA_MHZ_PER_UT * t2Star)

/** Number of 1s in n shots of probability p. */
export function binomial(rng, n, p) {
  let k = 0
  for (let i = 0; i < n; i++) if (rng() < p) k++
  return k
}

/** One-sigma error bar on an estimated probability. */
export const errorBar = (pHat, n) => Math.sqrt(Math.max(pHat * (1 - pHat), 0) / n)

/** Evenly spaced wait times, the code track's np.linspace(0.1, 3.0, 30). */
export function scanTaus(tauMax = 3, points = 30, tauMin = 0.1) {
  return Array.from({ length: points }, (_, i) => tauMin + ((tauMax - tauMin) * i) / (points - 1))
}

/** A seeded fringe scan: P against τ for one field, with counts and error bars. */
export function fringeScan({ b, t2Star = 2, c0 = 1, shots = 500, seed = 11, taus = scanTaus() }) {
  const rng = seededRng(seed)
  return taus.map((tau) => {
    const p = ramseyP(b, tau, { t2Star, c0 })
    const pHat = binomial(rng, shots, p) / shots
    return { tau, p, pHat, err: errorBar(pHat, shots) }
  })
}

/** χ² of a scan against the model at field b, binomial weights from the model. */
export function chi2Of(points, b, { t2Star = 2, c0 = 1, shots = 500 } = {}) {
  let s = 0
  for (const pt of points) {
    const m = ramseyP(b, pt.tau, { t2Star, c0 })
    const v = Math.max((m * (1 - m)) / shots, 1e-6)
    s += (pt.pHat - m) ** 2 / v
  }
  return s
}

/**
 * Least squares over a grid of fields (b ≥ 0: a Ramsey fringe cannot tell
 * +B from −B). σ is half the width of the region where χ² ≤ min + 1.
 */
export function fitField(points, { t2Star = 2, c0 = 1, shots = 500, bMax = 60, step = 0.005 } = {}) {
  const n = Math.round(bMax / step)
  const chi = new Float64Array(n + 1)
  let best = 0
  for (let i = 0; i <= n; i++) {
    chi[i] = chi2Of(points, i * step, { t2Star, c0, shots })
    if (chi[i] < chi[best]) best = i
  }
  let lo = best
  let hi = best
  for (let i = 0; i <= n; i++) {
    if (chi[i] <= chi[best] + 1) { lo = Math.min(lo, i); hi = Math.max(hi, i) }
  }
  return { b: best * step, sigma: Math.max(((hi - lo) * step) / 2, step / 2), chi2: chi[best] }
}

/**
 * Sensitivity in T/√Hz: the field error times √(total time), at the steepest
 * point of the fringe. τ and overhead in µs; σR is the readout's noise over a
 * perfect one (1 for a perfect single-shot readout).
 */
export function sensitivity(tauUs, { t2Star = 2, overhead = 0, c0 = 1, sigmaR = 1 } = {}) {
  const C = dephasedContrast(tauUs, t2Star, c0)
  return (sigmaR * Math.sqrt((tauUs + overhead) * 1e-6)) / (2 * Math.PI * GAMMA_HZ_PER_T * tauUs * 1e-6 * C)
}

/** The wait that minimises the sensitivity, on a grid like the code track's. */
export function bestWait(opts = {}, { step = 0.001, tauMax } = {}) {
  const top = tauMax ?? Math.max(6, 3 * (opts.t2Star ?? 2))
  let best = { tau: step, eta: Infinity }
  for (let tau = 0.05; tau <= top + 1e-9; tau += step) {
    const eta = sensitivity(tau, opts)
    if (eta < best.eta) best = { tau, eta }
  }
  return best
}

// ── Echo ────────────────────────────────────────────────────────────────────

/**
 * Phase after a Hahn echo of length τ in a field b·sin(2πft), t from the first
 * pulse: 2πγb ∫ s(t) sin(2πft) dt with s = +1 before the π pulse, −1 after,
 * which integrates to γb(1 − 2cos x + cos 2x)/f with x = πfτ.
 */
export function echoPhase(bUT, fMHz, tauUs) {
  if (fMHz <= 0) return 0
  const x = Math.PI * fMHz * tauUs
  return (GAMMA_MHZ_PER_UT * bUT * (1 - 2 * Math.cos(x) + Math.cos(2 * x))) / fMHz
}

/** Echo coherence for one π pulse: 30·T2*, as in the hardware chapter. */
export const echoT2 = (t2Star) => t2DecoupledUs(t2Star, 1, Infinity)

/** Contrast left after an echo of length τ, modelled as exp(−(τ/T2)³). */
export const echoContrast = (tauUs, t2) => Math.exp(-((tauUs / t2) ** 3))

/** Where |echoPhase| peaks against f, as a multiple of 1/τ (about 0.928). */
export function echoPeak(tauUs = 1) {
  let best = { f: 0, phase: 0 }
  const fMax = 1.5 / tauUs
  for (let i = 1; i <= 30000; i++) {
    const f = (fMax * i) / 30000
    const ph = Math.abs(echoPhase(1, f, tauUs))
    if (ph > best.phase) best = { f, phase: ph }
  }
  return { f: best.f, fTimesTau: best.f * tauUs, phasePerUT: best.phase }
}

/**
 * Field amplitude from a measured echo probability, given the response at
 * the drive frequency. Valid while the phase stays below π (the fringe folds
 * after that).
 */
export function recoverAmplitude(pHat, { fMHz, tauUs, C }) {
  const per = Math.abs(echoPhase(1, fMHz, tauUs))
  if (per === 0) return null
  const arg = Math.max(-1, Math.min(1, (1 - 2 * pHat) / C))
  return Math.acos(arg) / per
}

// ── Readout and ensembles ──────────────────────────────────────────────────

/**
 * Photon-counting readout: a0 and a1 mean photons per shot from |0⟩ and |1⟩.
 * σR = √(1 + 2(a0 + a1)/(a0 − a1)²) (Barry et al. 2020).
 */
export const readoutSigmaR = (a0, a1) => Math.sqrt(1 + (2 * (a0 + a1)) / (a0 - a1) ** 2)

/** Typical single NV numbers under a confocal objective. */
export const TYPICAL_PHOTONS = { a0: 0.03, a1: 0.021 }

/** NVs an ensemble needs to reach a target sensitivity, if each adds independently. */
export const ensembleSize = (etaSingle, target) => Math.ceil((etaSingle / target) ** 2)

/** Format a sensitivity in T/√Hz with a sensible prefix. */
export function fmtEta(t) {
  if (t >= 1e-6) return `${(t * 1e6).toFixed(2)} µT/√Hz`
  if (t >= 1e-9) return `${(t * 1e9).toFixed(t >= 1e-7 ? 0 : 2)} nT/√Hz`
  return `${(t * 1e12).toFixed(1)} pT/√Hz`
}
