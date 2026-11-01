/**
 * Quantising the Field: the teaching module behind the first lesson of the
 * Quantum Optics elective.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here, in SI units with the exact 2019 SI constants (h, c, k, e) and
 * the CODATA 2022 value of ε0. FieldQuantisationChapter.test.jsx and
 * FieldModesLab.test.jsx pin them.
 *
 * Conventions. A mode's field is E = √2 E1 (x cos ωt + p sin ωt) u(r) with
 * the shared quadratures x = (a + a†)/√2, p = (a − a†)/(i√2), and a mode
 * function u whose square averages to 1 over the cavity volume V. Then the
 * vacuum, with Var(x) = Var(p) = ½, has ⟨E²⟩ = E1² averaged over the cavity,
 * and E1 = √(ħω/(2 ε0 V)) follows from half the zero-point energy ħω/2 being
 * electric. Mode counts use all three indices at least 1 and two
 * polarisations each; the smooth formula 8π f³ V/(3c³) is their large-f limit.
 */

export const C = 299792458
export const H = 6.62607015e-34
export const HBAR = H / (2 * Math.PI)
export const KB = 1.380649e-23
export const E_CHARGE = 1.602176634e-19
export const EPS0 = 8.8541878188e-12
/** The Bohr radius, for a dipole of size e·a0. */
export const A0 = 5.29177210544e-11

const TWO_PI = 2 * Math.PI

// ── modes of a cavity ─────────────────────────────────────────────────────

/** Frequency of standing-wave mode n between mirrors a distance L apart. */
export const mode1D = (L, n) => (n * C) / (2 * L)

/** The first `count` mode frequencies of a 1D cavity. */
export const modeLadder = (L, count) => Array.from({ length: count }, (_, i) => mode1D(L, i + 1))

/** Spacing between neighbouring modes, the free spectral range c/2L. */
export const freeSpectralRange = (L) => C / (2 * L)

/** Mode number n of the standing wave at wavelength λ: 2L/λ. */
export const modeNumber = (L, lambda) => (2 * L) / lambda

/** Modes of a 1D cavity at or below fMax. */
export const count1D = (L, fMax) => Math.floor((2 * L * fMax) / C + 1e-12)

/**
 * Modes of a cube of side L at or below fMax: integer triples, each index at
 * least 1, with √(nx² + ny² + nz²) ≤ 2L fMax / c, times two polarisations.
 */
export function count3D(L, fMax) {
  const R = (2 * L * fMax) / C
  const R2 = R * R * (1 + 1e-12)
  const m = Math.floor(R)
  let n = 0
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const rest = R2 - i * i - j * j
      if (rest < 1) continue
      n += Math.floor(Math.sqrt(rest))
    }
  }
  return 2 * n
}

/** The smooth count, the large-f limit: 8π f³ V / (3 c³). */
export const countFormula = (V, fMax) => (8 * Math.PI * fMax ** 3 * V) / (3 * C ** 3)

/** Mode density per unit volume and unit frequency, 8π ν²/c³. */
export const modeDensity = (nu) => (8 * Math.PI * nu * nu) / C ** 3

/** Modes in volume V between ν and ν + Δν. */
export const modesInBand = (V, nu, dNu) => modeDensity(nu) * V * dNu

/** Frequency width of a wavelength band λ to λ + Δλ: c Δλ / λ². */
export const bandWidthHz = (lambda, dLambda) => (C * dLambda) / (lambda * lambda)

// ── one mode as an oscillator ─────────────────────────────────────────────

/** Energy of |n⟩ in a mode of frequency f: (n + ½) h f. */
export const levelEnergy = (f, n) => (n + 0.5) * H * f

/** Zero-point energy of one mode, h f / 2. */
export const zeroPoint = (f) => (H * f) / 2

/**
 * Classical mode energy over a cycle, for unit amplitude: the electric part
 * goes as cos² ωt and the magnetic part as sin² ωt, and the sum is constant.
 */
export const energySplit = (phase) => ({ electric: Math.cos(phase) ** 2, magnetic: Math.sin(phase) ** 2 })

// ── the field of one photon ───────────────────────────────────────────────

/** Vacuum rms field averaged over the cavity, E1 = √(ħω/(2 ε0 V)), in V/m. */
export const fieldPerPhoton = (f, V) => Math.sqrt((HBAR * TWO_PI * f) / (2 * EPS0 * V))

/** ⟨E²⟩ in |n⟩ averaged over the cavity, in units of E1²: 2n + 1. */
export const meanSquareField = (n) => 2 * n + 1

/** Coupling g/2π, in Hz, for a dipole d (C·m) in a field E1: d E1 / h. */
export const couplingHz = (d, E1) => (d * E1) / H

/**
 * Example cavities for the field-per-photon panel. Volumes are illustrative
 * orders of magnitude, not one device: a 3D aluminium cavity of a few cm³, a
 * photonic crystal microcavity near (λ/n)³, and the region a coplanar
 * resonator's field fills, about (10 µm)² by half a wavelength.
 */
export const CAVITIES = [
  { key: 'box', label: '3D microwave cavity', f: 7e9, V: 6.25e-6, note: '2.5 cm × 2.5 cm × 1 cm' },
  { key: 'micro', label: 'Optical microcavity', f: C / 1.55e-6, V: 1e-19, note: 'about 0.1 µm³' },
  { key: 'cpw', label: 'Coplanar resonator', f: 7e9, V: 8.5e-13, note: 'about (10 µm)² × 8.5 mm' },
]

// ── many modes: Planck ────────────────────────────────────────────────────

/** Mean photon number of a mode at temperature T, 1/(e^(hf/kT) − 1). */
export function occupation(f, T) {
  if (T <= 0) return 0
  const x = (H * f) / (KB * T)
  return x > 700 ? 0 : 1 / Math.expm1(x)
}

/** Planck's spectral energy density u(ν, T) = ρ(ν) h ν n̄, in J m⁻³ Hz⁻¹. */
export const planck = (nu, T) => modeDensity(nu) * H * nu * occupation(nu, T)

/** Rayleigh-Jeans: every mode holds kT, u = ρ(ν) k T. */
export const rayleighJeans = (nu, T) => modeDensity(nu) * KB * T

/** Peak of u(ν) in frequency, Wien's law: ν = 2.8214 kT/h. */
export const WIEN_X = 2.821439372122079
export const peakFrequency = (T) => (WIEN_X * KB * T) / H

/** Total energy density, a T⁴ with a = 8π⁵k⁴/(15 h³ c³). */
export const radiationConstant = () => (8 * Math.PI ** 5 * KB ** 4) / (15 * H ** 3 * C ** 3)

// ── the vacuum between plates: Casimir ────────────────────────────────────

/** Casimir pressure between ideal parallel plates d apart, π² ħ c / (240 d⁴), in Pa. */
export const casimirPressure = (d) => (Math.PI ** 2 * HBAR * C) / (240 * d ** 4)

/** Force on plates of area A, in N. */
export const casimirForce = (d, A) => casimirPressure(d) * A

/** Sum of ħω/2 over the 1D modes up to a cut-off: grows without bound. */
export const zeroPointSum1D = (L, fMax) => {
  const n = count1D(L, fMax)
  return (H * C * n * (n + 1)) / (8 * L)
}
