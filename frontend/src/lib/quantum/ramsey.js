/**
 * Ramsey interferometry for a single spin, in closed forms and seeded
 * simulations. The Ramsey chapter's figures, its worked examples and the
 * RamseyLab all read from here, so a number quoted in prose is a number a
 * figure draws.
 *
 * Units: hertz for frequencies (δ, f), seconds for times, tesla for fields,
 * radians for phases. The gyromagnetic ratio is the NV electron spin's,
 * imported from the diamond lesson's module so the two lessons agree.
 *
 * Convention: the sequence is π/2 about y, free evolution, π/2 about −y, which
 * is H, Rz(φ), H in circuit form. With no phase the second pulse undoes the
 * first and the qubit returns to |0⟩, so
 *
 *     P(1) = (1 − C cos φ)/2,
 *
 * with C the contrast (1 for perfect readout). The pulses lesson uses a second
 * pulse in the same direction, which swaps the outcomes: (1 + cos φ)/2.
 */
import { GAMMA_MHZ_PER_MT } from '../../components/chapters/figures/nvMath.js'
import { seededRng } from './densityMatrix.js'

/** NV electron gyromagnetic ratio, Hz per tesla (28.02 MHz/mT = 28.02 GHz/T). */
export const GAMMA_HZ_PER_T = GAMMA_MHZ_PER_MT * 1e9
export { GAMMA_MHZ_PER_MT }

const TWO_PI = 2 * Math.PI

/** Frequency shift δ = γB in hertz for a field B in tesla. */
export const detuningHz = (bTesla) => GAMMA_HZ_PER_T * bTesla

/** Field B = δ/γ in tesla for a frequency shift δ in hertz. */
export const fieldFromDetuning = (deltaHz) => deltaHz / GAMMA_HZ_PER_T

/** Phase φ = 2π δ τ, radians, for δ in hertz and τ in seconds. */
export const ramseyPhase = (deltaHz, tauS) => TWO_PI * deltaHz * tauS

/** P(1) = (1 − C cos φ)/2. */
export const ramseyP1 = (phi, contrast = 1) => (1 - contrast * Math.cos(phi)) / 2

/** Slope dP(1)/dφ = (C sin φ)/2; largest, C/2, at φ = π/2. */
export const fringeSlope = (phi, contrast = 1) => (contrast * Math.sin(phi)) / 2

/** Fringe period in τ, seconds, for a detuning δ: 1/δ. */
export const fringePeriodS = (deltaHz) => 1 / deltaHz

/**
 * The Bloch vector after each step of the sequence, starting at |0⟩ (z = 1).
 * step 0: |0⟩; 1: after the first π/2; 2: after the wait; 3: after the second
 * π/2. Returns [x, y, z].
 */
export function blochAfterStep(step, phi) {
  if (step <= 0) return [0, 0, 1]
  if (step === 1) return [1, 0, 0]
  if (step === 2) return [Math.cos(phi), Math.sin(phi), 0]
  return [0, Math.sin(phi), Math.cos(phi)]
}

/**
 * The same sequence as a circuit: H, Rz(φ), H on |0⟩, by explicit 2 × 2
 * complex matrices. Returns P(1). Kept separate from ramseyP1 so the test can
 * check that the circuit and the formula agree.
 */
export function circuitP1(phi) {
  const s = Math.SQRT1_2
  // after H: (s, s). Rz(φ) = diag(e^{−iφ/2}, e^{iφ/2}).
  const a = [s * Math.cos(-phi / 2), s * Math.sin(-phi / 2)]
  const b = [s * Math.cos(phi / 2), s * Math.sin(phi / 2)]
  // second H: amplitude of |1⟩ is (a − b)/√2
  const re = (a[0] - b[0]) * s
  const im = (a[1] - b[1]) * s
  return re * re + im * im
}

/**
 * Phase error from N shots at the steepest point: the fraction of 1s has
 * standard deviation √(P(1 − P)/N) = 1/(2√N) at P = ½, and dividing by the
 * slope C/2 gives δφ = 1/(C√N).
 */
export const phaseError = (contrast, shots) => 1 / (contrast * Math.sqrt(shots))

/** Field error δB = δφ/(2πγτ), tesla. */
export const fieldError = (contrast, shots, tauS) => phaseError(contrast, shots) / (TWO_PI * GAMMA_HZ_PER_T * tauS)

/**
 * Sensitivity η = δB √T_total, T/√Hz. T_total = N (τ + t_dead): each shot
 * spends τ sensing and t_dead on preparation and readout.
 */
export function sensitivity(contrast, shots, tauS, deadS = 0) {
  return fieldError(contrast, shots, tauS) * Math.sqrt(shots * (tauS + deadS))
}

// ── dephasing ───────────────────────────────────────────────────────────────

/** Gaussian decay of the Ramsey contrast: C0 exp(−(τ/T2*)²). */
export const ramseyContrast = (tauS, t2StarS, c0 = 1) => c0 * Math.exp(-((tauS / t2StarS) ** 2))

/**
 * The standard deviation σ (Hz) of a Gaussian spread of detunings that gives
 * that decay. The ensemble average of cos(2πδτ) is exp(−(2πστ)²/2), which
 * equals exp(−(τ/T2*)²) when σ = 1/(√2 π T2*).
 */
export const spreadForT2Star = (t2StarS) => 1 / (Math.SQRT2 * Math.PI * t2StarS)

/** Standard normal samples from a seeded uniform generator (Box-Muller). */
export function gaussianSampler(seed) {
  const rng = seededRng(seed)
  return () => {
    const u = Math.max(rng(), 1e-12)
    const v = rng()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TWO_PI * v)
  }
}

/** M detunings (Hz) drawn from N(centre, σ) for a given T2*. */
export function detuningEnsemble(t2StarS, members, seed = 7, centreHz = 0) {
  const g = gaussianSampler(seed)
  const sigma = spreadForT2Star(t2StarS)
  return Array.from({ length: members }, () => centreHz + sigma * g())
}

/** The ensemble-averaged P(1) at wait τ: the mean of each member's fringe. */
export function ensembleP1(detunings, tauS, contrast = 1) {
  let s = 0
  for (const d of detunings) s += ramseyP1(ramseyPhase(d, tauS), contrast)
  return s / detunings.length
}

/** Ensemble contrast at τ: the mean of cos(2πδτ) over the members (centre 0). */
export function ensembleContrast(detunings, tauS) {
  let s = 0
  for (const d of detunings) s += Math.cos(ramseyPhase(d, tauS))
  return s / detunings.length
}

// ── Hahn echo ───────────────────────────────────────────────────────────────

/**
 * Phase collected by a Hahn echo of total wait τ (π/2, τ/2, π, τ/2, π/2) from
 * a field b sin(2πft + θ). The π pulse reverses the sign of the phase
 * collected after it, so Φ = 2πγ b ∫ s(t) sin(2πft + θ) dt with s = +1 in the
 * first half and −1 in the second. A static field (f = 0) gives Φ = 0.
 * Closed form: ∫ s e^{iωt} dt = −(e^{iωτ/2} − 1)²/(iω).
 */
export function echoPhase(bTesla, fHz, tauS, theta = 0) {
  if (fHz === 0) return 0
  const w = TWO_PI * fHz
  const ar = Math.cos((w * tauS) / 2) - 1
  const ai = Math.sin((w * tauS) / 2)
  const iRe = (-2 * ar * ai) / w
  const iIm = (ar * ar - ai * ai) / w
  const integral = Math.sin(theta) * iRe + Math.cos(theta) * iIm
  return TWO_PI * GAMMA_HZ_PER_T * bTesla * integral
}

/**
 * Phase a plain Ramsey wait τ collects from the same field b sin(2πft + θ);
 * a static field b (f = 0) gives 2πγbτ.
 */
export function ramseyFieldPhase(bTesla, fHz, tauS, theta = 0) {
  if (fHz === 0) return TWO_PI * GAMMA_HZ_PER_T * bTesla * tauS
  const w = TWO_PI * fHz
  const integral = (Math.cos(theta) - Math.cos(w * tauS + theta)) / w
  return TWO_PI * GAMMA_HZ_PER_T * bTesla * integral
}

/** The largest echo phase over the field's phase θ: 4 sin²(πfτ/2) γ b / f. */
export const echoPhaseMax = (bTesla, fHz, tauS) =>
  fHz === 0 ? 0 : (4 * GAMMA_HZ_PER_T * bTesla * Math.sin((Math.PI * fHz * tauS) / 2) ** 2) / fHz

/** Echo coherence: exp(−τ/T2), a simple model for the decay that remains. */
export const echoContrast = (tauS, t2S, c0 = 1) => c0 * Math.exp(-tauS / t2S)

// ── the best wait ───────────────────────────────────────────────────────────

/**
 * Field error for a fixed total time T, per unit of 1/(2πγ C0 √T):
 *   N = T/(τ + t_dead), C = C0 exp(−(τ/T2*)²),
 *   δB = 1/(2πγ τ C √N) ∝ exp((τ/T2*)²) √(τ + t_dead)/τ.
 * With t_dead = 0 this is exp((τ/T2*)²)/√τ.
 */
export const relativeFieldError = (tauS, t2StarS, deadS = 0) =>
  (Math.exp((tauS / t2StarS) ** 2) * Math.sqrt(tauS + deadS)) / tauS

/**
 * The wait that minimises δB at fixed total time. Setting the derivative of
 * the logarithm to zero gives 2τ/T2*² + 1/(2(τ + t_dead)) − 1/τ = 0. With no
 * dead time the root is exactly half of T2*; as t_dead grows it moves up to T2* over √2.
 */
export function optimalWait(t2StarS, deadS = 0) {
  const g = (t) => (2 * t) / (t2StarS * t2StarS) + 1 / (2 * (t + deadS)) - 1 / t
  let lo = t2StarS * 1e-6
  let hi = t2StarS * 2
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (g(mid) > 0) hi = mid
    else lo = mid
  }
  return (lo + hi) / 2
}

/**
 * Field error and sensitivity at a wait τ with a total time budget T:
 * N = T/(τ + t_dead) shots, contrast C0 exp(−(τ/T2*)²).
 */
export function budgetedError({ tauS, t2StarS, c0, totalS, deadS = 0 }) {
  const shots = totalS / (tauS + deadS)
  const c = ramseyContrast(tauS, t2StarS, c0)
  const dB = fieldError(c, shots, tauS)
  return { shots, contrast: c, fieldError: dB, sensitivity: dB * Math.sqrt(totalS) }
}

// ── shots, scans and fits ───────────────────────────────────────────────────

/** Number of 1s in n shots of probability p (sum of Bernoulli trials). */
export function binomial(n, p, rng) {
  let k = 0
  for (let i = 0; i < n; i += 1) if (rng() < p) k += 1
  return k
}

/**
 * Repeat an N-shot experiment at φ = π/2 `repeats` times; estimate φ from each
 * fraction by inverting P = (1 − C cos φ)/2 and report the spread.
 */
export function phaseSpread({ shots, contrast = 1, repeats = 400, seed = 3 }) {
  const rng = seededRng(seed)
  const p = ramseyP1(Math.PI / 2, contrast)
  const est = []
  for (let r = 0; r < repeats; r += 1) {
    const frac = binomial(shots, p, rng) / shots
    const c = Math.min(1, Math.max(-1, (1 - 2 * frac) / contrast))
    est.push(Math.acos(c))
  }
  const mean = est.reduce((s, x) => s + x, 0) / est.length
  const sd = Math.sqrt(est.reduce((s, x) => s + (x - mean) ** 2, 0) / (est.length - 1))
  return { mean, sd, predicted: phaseError(contrast, shots), estimates: est }
}

/** Evenly spaced waits from 0 to tauMax, seconds. */
export const waitGrid = (tauMaxS, points) =>
  Array.from({ length: points }, (_, i) => (tauMaxS * i) / (points - 1))

/**
 * The model P(1) at each wait for a lab setting. Ramsey: the phase 2πγBτ with
 * Gaussian decay. Echo: the phase of a field B sin(2πft) with exponential
 * decay over T2; a static field collects nothing.
 */
export function modelP1(bTesla, tauS, { echo = false, fHz = 0, t2StarS, t2S, c0 = 1 }) {
  if (echo) return ramseyP1(echoPhase(bTesla, fHz, tauS), echoContrast(tauS, t2S, c0))
  return ramseyP1(ramseyPhase(detuningHz(bTesla), tauS), ramseyContrast(tauS, t2StarS, c0))
}

/** A seeded scan: at each wait, `shots` shots, the count of 1s. */
export function simulateScan(bTesla, settings, { tauMaxS, points = 41, shots = 200, seed = 1 }) {
  const rng = seededRng(seed)
  return waitGrid(tauMaxS, points).map((tau) => {
    const p = modelP1(bTesla, tau, settings)
    const ones = binomial(shots, p, rng)
    return { tau, p, ones, shots, frac: ones / shots }
  })
}

const logLikelihood = (data, bTesla, settings) => {
  let ll = 0
  for (const d of data) {
    const p = Math.min(1 - 1e-9, Math.max(1e-9, modelP1(bTesla, d.tau, settings)))
    ll += d.ones * Math.log(p) + (d.shots - d.ones) * Math.log(1 - p)
  }
  return ll
}

/**
 * Fisher information about B carried by a scan:
 *   I = Σ n (∂P/∂B)² / (P(1 − P)),
 * so the smallest unbiased error bar is 1/√I. A static field under the echo
 * gives I = 0: the echo carries no information about it.
 */
export function fisherInfo(data, bTesla, settings) {
  const h = Math.max(Math.abs(bTesla) * 1e-6, 1e-12)
  let info = 0
  for (const d of data) {
    const p = modelP1(bTesla, d.tau, settings)
    const dp = (modelP1(bTesla + h, d.tau, settings) - modelP1(bTesla - h, d.tau, settings)) / (2 * h)
    const v = p * (1 - p)
    if (v > 1e-12) info += (d.shots * dp * dp) / v
  }
  return info
}

/**
 * Maximum likelihood fit of the field B ≥ 0 to a scan, with C0, T2*, T2 and f
 * taken as known (calibrated). A grid search over [0, bMax] finds the right
 * fringe, then a golden-section search refines it. Returns the field, its
 * error bar 1/√I (Infinity when the scan carries no information) and the
 * total sensing time Σ n τ.
 */
export function fitField(data, settings, { bMaxT = 25e-6, grid = 2000 } = {}) {
  let best = 0
  let bestLl = -Infinity
  for (let i = 0; i <= grid; i += 1) {
    const b = (bMaxT * i) / grid
    const ll = logLikelihood(data, b, settings)
    if (ll > bestLl) { bestLl = ll; best = b }
  }
  const step = bMaxT / grid
  let lo = Math.max(0, best - step)
  let hi = best + step
  const phi = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 80; i += 1) {
    const m1 = hi - phi * (hi - lo)
    const m2 = lo + phi * (hi - lo)
    if (logLikelihood(data, m1, settings) > logLikelihood(data, m2, settings)) hi = m2
    else lo = m1
  }
  const b = (lo + hi) / 2
  const info = fisherInfo(data, b, settings)
  const error = info > 1e-30 ? 1 / Math.sqrt(info) : Infinity
  const senseTime = data.reduce((s, d) => s + d.shots * d.tau, 0)
  return { field: b, error, info, senseTime, sensitivity: error * Math.sqrt(senseTime) }
}
