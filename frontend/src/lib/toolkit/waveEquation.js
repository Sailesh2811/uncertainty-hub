/**
 * The Wave Equation: the teaching module behind the QTM 01 lesson on partial
 * differential equations and boundary value problems.
 *
 * Follows Kreyszig, Advanced Engineering Mathematics (10th ed.), Sections 12.2
 * to 12.4 (the vibrating string, separation of variables with a Fourier sine
 * series, d'Alembert's solution) and Arfken and Weber, Mathematical Methods
 * for Physicists (7th ed.), Chapter 9 (partial differential equations,
 * separation of variables). SI units throughout.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * WaveEquationChapter.test.jsx / WaveLab.test.jsx pin them.
 */

// ── constants (CODATA 2018) ─────────────────────────────────────────────────

export const MU0 = 1.25663706212e-6 // vacuum permeability, H/m
export const EPS0 = 8.8541878128e-12 // vacuum permittivity, F/m
export const C_LIGHT = 299792458 // speed of light, m/s (exact)
export const H_PLANCK = 6.62607015e-34 // J s (exact)
export const M_ELECTRON = 9.1093837015e-31 // kg
export const EV = 1.602176634e-19 // J per electronvolt (exact)

// ── the string ──────────────────────────────────────────────────────────────

/** Wave speed on a string of tension T (N) and mass per length mu (kg/m): √(T/μ). */
export const stringSpeed = (T, mu) => Math.sqrt(T / mu)

/** The worked string of the chapter and the lab: 90 N, 1 g/m, 0.6 m long. */
export const STRING = { T: 90, mu: 0.001, L: 0.6 }

/** f = c/λ for any travelling wave. */
export const frequencyOf = (c, lambda) => c / lambda

/** Normal mode n of a string fixed at both ends: f_n = n c / 2L. */
export const modeFrequency = (n, c, L) => (n * c) / (2 * L)

/** Its wavelength, λ_n = 2L/n: n half wavelengths fit between the ends. */
export const modeWavelength = (n, L) => (2 * L) / n

/** Angular frequency ω_n = nπc/L. */
export const modeOmega = (n, c, L) => (n * Math.PI * c) / L

/** Mode shape sin(nπx/L). */
export const modeShape = (n, x, L) => Math.sin((n * Math.PI * x) / L)

/** Interior nodes of mode n: x = kL/n for k = 1 .. n − 1. */
export function modeNodes(n, L) {
  const out = []
  for (let k = 1; k < n; k += 1) out.push((k * L) / n)
  return out
}

// ── d'Alembert ──────────────────────────────────────────────────────────────

/**
 * d'Alembert's solution for a string released from rest with shape f:
 * u(x, t) = [f(x − ct) + f(x + ct)] / 2. On an infinite string f is used as
 * given; for a string fixed at 0 and L, pass `L` and f is extended as an odd
 * function of period 2L, which is what makes the ends stay still.
 */
export function dalembert(f, x, t, c, L = null) {
  const g = L == null ? f : oddPeriodic(f, L)
  return (g(x - c * t) + g(x + c * t)) / 2
}

/** The odd, 2L-periodic extension of a shape given on [0, L]. */
export function oddPeriodic(f, L) {
  return (x) => {
    const P = 2 * L
    let y = ((x % P) + P) % P
    if (y <= L) return f(y)
    y = P - y
    return -f(y)
  }
}

/** A smooth bump of height h and half width w centred at x0 (a raised cosine). */
export function bump(x0, w, h = 1) {
  return (x) => (Math.abs(x - x0) < w ? (h * (1 + Math.cos((Math.PI * (x - x0)) / w))) / 2 : 0)
}

/** Centres of the two halves of a released bump after time t: x0 ∓ ct. */
export const splitCentres = (x0, c, t) => [x0 - c * t, x0 + c * t]

// ── Fourier sine series ─────────────────────────────────────────────────────

/** The triangle a string makes when pulled to height h at x = a and held. */
export function pluckShape(a, L, h = 1) {
  return (x) => {
    if (x <= 0 || x >= L) return 0
    return x <= a ? (h * x) / a : (h * (L - x)) / (L - a)
  }
}

/**
 * Fourier sine coefficient of the plucked triangle, in closed form:
 * b_n = 2hL² sin(nπa/L) / (n²π² a(L − a)). Values below 1e-12 are set to 0,
 * so a mode with a node at the pluck point reads exactly 0.
 */
export function pluckCoefficient(n, a, L, h = 1) {
  const b = (2 * h * L * L * Math.sin((n * Math.PI * a) / L)) / (n * n * Math.PI * Math.PI * a * (L - a))
  return Math.abs(b) < 1e-12 ? 0 : b
}

export function pluckCoefficients(N, a, L, h = 1) {
  return Array.from({ length: N }, (_, i) => pluckCoefficient(i + 1, a, L, h))
}

/**
 * Fourier sine coefficient of any shape f on [0, L], by Simpson's rule:
 * b_n = (2/L) ∫ f(x) sin(nπx/L) dx. `samples` must be even.
 */
export function sineCoefficient(f, n, L, samples = 2000) {
  const dx = L / samples
  let s = 0
  for (let i = 0; i <= samples; i += 1) {
    const x = i * dx
    const w = i === 0 || i === samples ? 1 : i % 2 ? 4 : 2
    s += w * f(x) * Math.sin((n * Math.PI * x) / L)
  }
  return (2 / L) * (s * dx) / 3
}

/**
 * The string at time t: Σ b_n sin(nπx/L) cos(ω_n t), released from rest.
 * `coeffs[0]` is b_1.
 */
export function modeSum(coeffs, x, t, c, L) {
  let u = 0
  for (let i = 0; i < coeffs.length; i += 1) {
    const n = i + 1
    if (coeffs[i] !== 0) u += coeffs[i] * modeShape(n, x, L) * Math.cos(modeOmega(n, c, L) * t)
  }
  return u
}

/**
 * Share of the string's energy in each mode. A mode's energy is proportional
 * to (n b_n)², because its speed of motion carries a factor ω_n ∝ n.
 */
export function energyShares(coeffs) {
  const e = coeffs.map((b, i) => ((i + 1) * b) ** 2)
  const s = e.reduce((p, q) => p + q, 0)
  return s === 0 ? e : e.map((x) => x / s)
}

/**
 * Exact share of a plucked string's energy in mode n, summed over every mode
 * rather than a truncated list. Σ (n b_n)² has the closed form
 * 2h²L / (a(L − a)) times the constant below, so this uses that total.
 */
export function pluckEnergyShare(n, a, L) {
  // Σ_n sin²(nπa/L)/n² = π² (a/L)(1 − a/L) / 2 (a Fourier series identity).
  const s = (a / L) * (1 - a / L)
  const total = (Math.PI ** 2 * s) / 2
  return Math.sin((n * Math.PI * a) / L) ** 2 / (n * n) / total
}

// ── electromagnetic waves ───────────────────────────────────────────────────

/** c = 1/√(μ0 ε0). */
export const lightSpeed = (mu0 = MU0, eps0 = EPS0) => 1 / Math.sqrt(mu0 * eps0)

/** Field amplitude of B for a plane wave in vacuum: B0 = E0 / c. */
export const bFromE = (E0) => E0 / C_LIGHT

/** Time-averaged intensity of a plane wave: I = ½ c ε0 E0², in W/m². */
export const intensity = (E0) => 0.5 * C_LIGHT * EPS0 * E0 * E0

/** Field amplitude for a given intensity, the inverse of `intensity`. */
export const fieldFromIntensity = (I) => Math.sqrt((2 * I) / (C_LIGHT * EPS0))

/** Speed of light in a non-magnetic medium of relative permittivity εr. */
export const speedInMedium = (epsR) => C_LIGHT / Math.sqrt(epsR)

/** Malus's law: share of intensity a polariser at angle θ passes. */
export const malus = (theta) => Math.cos(theta) ** 2

// ── resonators ──────────────────────────────────────────────────────────────

/**
 * Effective permittivity of a coplanar waveguide on a thick substrate, the
 * usual first estimate: half the field is in the substrate, half in vacuum.
 */
export const cpwEffective = (epsR) => (1 + epsR) / 2

/** Silicon at room temperature; the chapter's worked resonator uses it. */
export const SILICON_EPS = 11.7

/** Half-wave resonator of length L: f_n = n c / (2 L √ε_eff), in Hz. */
export const halfWaveFrequency = (n, L, epsEff) => (n * C_LIGHT) / (2 * L * Math.sqrt(epsEff))

/** The length that puts mode 1 at f: L = c / (2 f √ε_eff). */
export const halfWaveLength = (f, epsEff) => C_LIGHT / (2 * f * Math.sqrt(epsEff))

/** Spacing of an optical cavity's modes (free spectral range): c / 2L. */
export const freeSpectralRange = (L) => C_LIGHT / (2 * L)

/** Which mode number of a cavity of length L sits at wavelength λ: 2L/λ. */
export const cavityModeNumber = (L, lambda) => (2 * L) / lambda

// ── the particle in a box, as a preview ─────────────────────────────────────

/** E_n = n²h² / (8 m L²): the same sin(nπx/L) shapes, energies growing as n². */
export const boxEnergy = (n, m, L) => (n * n * H_PLANCK * H_PLANCK) / (8 * m * L * L)

export const deg = (d) => (d * Math.PI) / 180
