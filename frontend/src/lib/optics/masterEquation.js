/**
 * The Master Equation: the teaching module behind the Quantum Optics
 * elective lesson of that name.
 *
 * The Open Quantum Systems lesson (lib/qm/openSystems.js) states the
 * Lindblad equation and solves it for a qubit. This module supplies what the
 * derivation needs:
 *   * first-order perturbation theory and Fermi's golden rule;
 *   * spontaneous emission: the Einstein A coefficient, worked for the
 *     hydrogen 2p to 1s line, and the Purcell factor of a cavity;
 *   * an exactly solvable system plus bath: one excited two-level system and
 *     N bath modes on an evenly spaced comb (the single-excitation
 *     Wigner-Weisskopf problem), against the Lindblad prediction e^(−Γt);
 *   * the bath correlation function, whose width sets the memory time;
 *   * the damped cavity: coherent, Fock and thermal states.
 *
 * Units. The system-plus-bath model uses ħ = 1, times in ns and angular
 * rates in rad/ns, so a frequency f in GHz is the rate 2πf. The atomic
 * numbers use SI with the exact 2019 constants and CODATA 2018 values.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; MasterEquationChapter.test.jsx and MasterEquationLab.test.jsx
 * pin them, and masterEquation.test.js checks the closed forms against
 * direct sums and integrations.
 */
import { meanPhotons, ratio as hfOverKT } from '../toolkit/statisticsNoise.js'

export { meanPhotons, hfOverKT }

export const TAU = 2 * Math.PI

// ── constants (SI) ─────────────────────────────────────────────────────────

export const HBAR = 1.054571817e-34
export const H_PLANCK = 6.62607015e-34
export const E_CHARGE = 1.602176634e-19
export const EPS0 = 8.8541878128e-12
export const C_LIGHT = 299792458
export const A0 = 5.29177210903e-11
export const RYDBERG_EV = 13.605693122994

// ── part 01: first-order perturbation theory ───────────────────────────────

/**
 * First-order probability of leaving |i⟩ for |f⟩ under a constant coupling V
 * switched on at t = 0, with detuning Δ = ωf − ωi (ħ = 1):
 *   P(t) = 4V² sin²(Δt/2)/Δ², which is V²t² on resonance.
 */
export function transitionProbability(V, detuning, t) {
  if (Math.abs(detuning) < 1e-12) return V * V * t * t
  const s = Math.sin((detuning * t) / 2)
  return (4 * V * V * s * s) / (detuning * detuning)
}

/** The coupling Fig. 1 and part 01's worked example use, in rad/ns. */
export const SINC_V = 0.002

/** The first zero of the sinc² peak: Δ = 2π/t. The peak narrows as 1/t. */
export const firstZero = (t) => TAU / t

/**
 * ∫ 4 sin²(Δt/2)/Δ² dΔ over all Δ, by the trapezoid rule on [−L, L] plus the
 * analytic tails (the integrand averages 2/Δ² there). The exact value is
 * 2πt, which is why the total probability grows linearly.
 */
export function sincArea(t, L = 400, n = 400000) {
  const h = (2 * L) / n
  let s = 0
  for (let i = 0; i <= n; i += 1) {
    const d = -L + i * h
    const w = i === 0 || i === n ? 0.5 : 1
    s += w * transitionProbability(1, d, t)
  }
  return s * h + 2 * (2 / L)
}

// ── part 02: Fermi's golden rule ───────────────────────────────────────────

/** Γ = 2π|V|²ρ, with ρ the density of final states per unit angular frequency. */
export const goldenRate = (V, rho) => TAU * V * V * rho

/** A comb of modes spaced δ has ρ = 1/δ, so Γ = 2πg²/δ. */
export const combRate = (g, spacing) => (TAU * g * g) / spacing

/** The same from frequencies in GHz (g/2π and δ/2π), as a rate per ns. */
export const combRateGHz = (gGHz, spacingGHz) => combRate(TAU * gGHz, TAU * spacingGHz)

/** The detunings of N modes centred on resonance, spaced δ. */
export function combDetunings(N, spacing) {
  return Array.from({ length: N }, (_, k) => (k - (N - 1) / 2) * spacing)
}

/**
 * First-order probability of having left |e⟩ by time t, summed over the comb:
 * Σk 4g² sin²(Δk t/2)/Δk². For 1/W ≪ t ≪ 2π/δ this is close to Γt.
 */
export function firstOrderLeft(t, { N, g, spacing }) {
  return combDetunings(N, spacing).reduce((s, d) => s + transitionProbability(g, d, t), 0)
}

// ── part 03: spontaneous emission ──────────────────────────────────────────

/** The Einstein A coefficient A21 = ω³|d|²/(3πε0ħc³), in per second. */
export const einsteinA = (omega, dipole) => (omega ** 3 * dipole * dipole) / (3 * Math.PI * EPS0 * HBAR * C_LIGHT ** 3)

/**
 * Hydrogen 2p to 1s (Lyman alpha), with an infinitely heavy proton:
 * energy (3/4) Ry, dipole e|⟨1s|z|2p0⟩| = e (2⁷√2/3⁵) a0.
 */
export function hydrogenLymanAlpha() {
  const energyJ = 0.75 * RYDBERG_EV * E_CHARGE
  const omega = energyJ / HBAR
  const zOverA0 = (2 ** 7 * Math.SQRT2) / 3 ** 5
  const dipole = E_CHARGE * zOverA0 * A0
  const A = einsteinA(omega, dipole)
  return {
    energyEV: 0.75 * RYDBERG_EV,
    omega,
    wavelength: (TAU * C_LIGHT) / omega,
    zOverA0,
    dipole,
    A,
    lifetime: 1 / A,
  }
}

/**
 * The same dipole at another frequency f (Hz): A scales as ω³, so as f³.
 * Returns the rate and the lifetime.
 */
export function rateAtFrequency(fHz, dipole) {
  const A = einsteinA(TAU * fHz, dipole)
  return { A, lifetime: 1 / A }
}

/** The free-space mode density per unit volume and angular frequency: ω²/(π²c³). */
export const modeDensity = (omega) => (omega * omega) / (Math.PI * Math.PI * C_LIGHT ** 3)

// ── part 04: the Purcell effect ────────────────────────────────────────────

/**
 * Purcell factor F = (3/(4π²)) (λ/n)³ Q/V for an emitter on resonance, at the
 * field maximum, with its dipole along the field. `volumeCubicWavelengths`
 * is V in units of (λ/n)³.
 */
export const purcellFactor = (Q, volumeCubicWavelengths) => (3 / (4 * Math.PI * Math.PI)) * (Q / volumeCubicWavelengths)

/**
 * The emitter's new lifetime if the cavity adds a channel F times as fast as
 * free space and leaves the other modes as they were: τ = τ0/(1 + F).
 */
export const purcellLifetime = (tau0, F) => tau0 / (1 + F)

/** The fraction of photons that go into the cavity mode: F/(1 + F). */
export const beta = (F) => F / (1 + F)

// ── part 05: the bath correlation function ─────────────────────────────────

/**
 * C(τ) = Σk g² e^(−iΔk τ) for the comb, normalised to C(0) = Ng². Its size is
 * |sin(Nδτ/2) / (N sin(δτ/2))|: it falls in about 2π/(Nδ), the memory time,
 * and returns to 1 at every multiple of 2π/δ.
 */
export function correlationSize(tau, { N, spacing }) {
  const den = N * Math.sin((spacing * tau) / 2)
  if (Math.abs(den) < 1e-12) return 1
  return Math.abs(Math.sin((N * spacing * tau) / 2) / den)
}

/** The memory time: the first zero of C(τ), 2π/(Nδ). */
export const memoryTime = ({ N, spacing }) => TAU / (N * spacing)

/** The recurrence time: 2π/δ, when every mode is back in phase. */
export const revivalTime = (spacing) => TAU / spacing

/** The width of the comb, Nδ (rad/ns). */
export const bandwidth = ({ N, spacing }) => N * spacing

// ── part 06: the exactly solvable system plus bath ─────────────────────────

/**
 * Eigen-decomposition of the single-excitation Hamiltonian
 *   H = Σk Δk |k⟩⟨k| + g Σk (|e⟩⟨k| + |k⟩⟨e|)
 * in the frame rotating at the emitter frequency (|e⟩ has energy 0). The
 * eigenvalues are the roots of λ = Σk g²/(λ − Δk), one between each pair of
 * adjacent Δk and one beyond each end; the |e⟩ weight of each eigenvector is
 * 1/(1 + Σk g²/(λ − Δk)²). Found by bisection, so the answer is exact to
 * machine precision for any N.
 */
export function bathSpectrum({ N, g, spacing }) {
  const d = combDetunings(N, spacing)
  const f = (lam) => lam - d.reduce((s, dk) => s + (g * g) / (lam - dk), 0)
  const bisect = (lo, hi) => {
    let a = lo
    let b = hi
    for (let i = 0; i < 200; i += 1) {
      const m = (a + b) / 2
      if (f(m) > 0) b = m
      else a = m
    }
    return (a + b) / 2
  }
  const eps = 1e-12 * Math.max(1, spacing)
  const span = Math.sqrt(N) * g + spacing + 1
  const roots = [bisect(d[0] - span, d[0] - eps)]
  for (let k = 0; k < N - 1; k += 1) roots.push(bisect(d[k] + eps, d[k + 1] - eps))
  roots.push(bisect(d[N - 1] + eps, d[N - 1] + span))
  return roots.map((lam) => ({
    lambda: lam,
    weight: 1 / (1 + d.reduce((s, dk) => s + (g * g) / (lam - dk) ** 2, 0)),
  }))
}

/** P_e(t) = |Σj wj e^(−iλj t)|², from a spectrum. */
export function excitedFromSpectrum(spectrum, t) {
  let re = 0
  let im = 0
  for (const { lambda, weight } of spectrum) {
    re += weight * Math.cos(lambda * t)
    im -= weight * Math.sin(lambda * t)
  }
  return re * re + im * im
}

/** P_e(t) for the comb, evaluated at each time in `times`. */
export function exactDecay(times, model) {
  const spec = bathSpectrum(model)
  return times.map((t) => excitedFromSpectrum(spec, t))
}

/** What the Lindblad equation predicts with the golden-rule rate: e^(−Γt). */
export const lindbladDecay = (t, model) => Math.exp(-combRate(model.g, model.spacing) * t)

/**
 * The same comb, integrated directly: N + 1 complex amplitudes,
 * i dce/dt = g Σ ck, i dck/dt = Δk ck + g ce, by RK4. Used by the tests as
 * an independent check on the spectral solution.
 */
export function integrateComb(model, tEnd, h = 0.01) {
  const d = combDetunings(model.N, model.spacing)
  const n = d.length
  // State: [ceRe, ceIm, c0Re, c0Im, ...]
  const deriv = (y) => {
    const out = new Array(y.length).fill(0)
    let sRe = 0
    let sIm = 0
    for (let k = 0; k < n; k += 1) { sRe += y[2 + 2 * k]; sIm += y[3 + 2 * k] }
    // dce/dt = −i g Σ ck
    out[0] = model.g * sIm
    out[1] = -model.g * sRe
    for (let k = 0; k < n; k += 1) {
      const re = y[2 + 2 * k]
      const im = y[3 + 2 * k]
      // dck/dt = −i (Δk ck + g ce)
      const aRe = d[k] * re + model.g * y[0]
      const aIm = d[k] * im + model.g * y[1]
      out[2 + 2 * k] = aIm
      out[3 + 2 * k] = -aRe
    }
    return out
  }
  let y = new Array(2 + 2 * n).fill(0)
  y[0] = 1
  const steps = Math.round(tEnd / h)
  for (let s = 0; s < steps; s += 1) {
    const k1 = deriv(y)
    const k2 = deriv(y.map((v, i) => v + (h / 2) * k1[i]))
    const k3 = deriv(y.map((v, i) => v + (h / 2) * k2[i]))
    const k4 = deriv(y.map((v, i) => v + h * k3[i]))
    y = y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
  }
  return y[0] * y[0] + y[1] * y[1]
}

/** The largest P_e(t) within ±w of the time t0: the size of a revival. */
export function peakNear(t0, w, model, steps = 400) {
  const spec = bathSpectrum(model)
  let best = 0
  for (let i = 0; i <= steps; i += 1) {
    const t = t0 - w + (2 * w * i) / steps
    best = Math.max(best, excitedFromSpectrum(spec, t))
  }
  return best
}

/** The lab's and figures' default bath: 41 modes 50 MHz apart, coupled at 10 MHz. */
export const DEFAULT_BATH = { N: 41, g: TAU * 0.01, spacing: TAU * 0.05 }

/** A bath given in MHz, as the model in rad/ns. */
export const bathFromMHz = ({ N, gMHz, spacingMHz }) => ({ N, g: (TAU * gMHz) / 1000, spacing: (TAU * spacingMHz) / 1000 })

// ── part 07: the damped cavity ─────────────────────────────────────────────

/** A coherent state in a cavity that leaks at κ stays coherent: α(t) = α e^(−κt/2). */
export const coherentAmplitude = (alpha, kappa, t) => alpha * Math.exp((-kappa * t) / 2)

/** Mean photon number of any state relaxing into a bath with n̄: n̄ + (n0 − n̄) e^(−κt). */
export const meanNumber = (n0, kappa, t, nbar = 0) => nbar + (n0 - nbar) * Math.exp(-kappa * t)

function choose(n, k) {
  let r = 1
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i
  return r
}

/**
 * A Fock state |n⟩ in a cavity leaking into a zero-temperature bath: each
 * photon has independently survived with p = e^(−κt), so the number is
 * binomial(n, p).
 */
export function fockDecay(n, kappa, t) {
  const p = Math.exp(-kappa * t)
  return Array.from({ length: n + 1 }, (_, m) => choose(n, m) * p ** m * (1 - p) ** (n - m))
}

/** A coherent state's photon numbers are Poisson with mean |α|². */
export function poisson(mean, mMax) {
  const out = []
  let term = Math.exp(-mean)
  for (let m = 0; m <= mMax; m += 1) {
    out.push(term)
    term *= mean / (m + 1)
  }
  return out
}

/**
 * The thermal-bath jump rates for a cavity: down κ(n̄ + 1), up κn̄. Their
 * ratio is (n̄ + 1)/n̄ = e^(hf/kT), detailed balance.
 */
export function thermalRates(kappa, fHz, tK) {
  const nbar = meanPhotons(fHz, tK)
  return { nbar, down: kappa * (nbar + 1), up: kappa * nbar, ratio: (nbar + 1) / nbar, boltzmann: Math.exp(hfOverKT(fHz, tK)) }
}

/** Mean, variance from a distribution over 0, 1, 2, .... */
export function moments(dist) {
  const mean = dist.reduce((s, p, m) => s + m * p, 0)
  const second = dist.reduce((s, p, m) => s + m * m * p, 0)
  return { mean, variance: second - mean * mean }
}

/** Format a number as a × 10ⁿ with a Unicode exponent, for prose and readouts. */
export function sci(v, digits = 2) {
  if (v === 0 || !Number.isFinite(v)) return String(v)
  const e = Math.floor(Math.log10(Math.abs(v)))
  const m = v / 10 ** e
  const sup = String(e).replace(/-/g, '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])
  return `${m.toFixed(digits)} × 10${sup}`
}
