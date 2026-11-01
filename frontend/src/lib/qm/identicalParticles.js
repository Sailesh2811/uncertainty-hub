/**
 * Identical Particles: the teaching module behind the QTM 02 lesson.
 *
 * Two particles in an infinite square well of width L = 1 (the one-particle
 * states are ψn(x) = √2 sin(nπx) on 0 ≤ x ≤ 1), built three ways:
 * distinguishable (a plain product), bosons (symmetric) and fermions
 * (antisymmetric). Then filling levels, the three occupation laws, and the
 * Hong-Ou-Mandel coincidence rate at a beam splitter.
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 5.1 (two-particle systems, exchange forces) and 5.4 (quantum statistical
 * mechanics). Every number the chapter, the figures, the lab and the quiz
 * quote comes from here, and the tests pin them.
 */

export const KINDS = ['dist', 'boson', 'fermion']
export const KIND_NAMES = { dist: 'Distinguishable', boson: 'Bosons', fermion: 'Fermions' }

// ── one particle in a box (L = 1) ──────────────────────────────────────────

/** ψn(x) = √2 sin(nπx), zero outside the box. */
export function psi(n, x) {
  if (x < 0 || x > 1) return 0
  return Math.SQRT2 * Math.sin(n * Math.PI * x)
}

/** Simpson's rule on [a, b] with an even number of intervals. */
export function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}

/** ⟨x⟩ in state n: always ½, because |ψn|² is symmetric about the centre. */
export const meanX = () => 0.5

/** ⟨x²⟩ in state n: 1/3 − 1/(2n²π²). */
export const meanX2 = (n) => 1 / 3 - 1 / (2 * n * n * Math.PI * Math.PI)

/**
 * The overlap integral ⟨x⟩ab = ∫ x ψa ψb dx. Zero when a − b is even;
 * −8ab/(π²(a² − b²)²) when a − b is odd. For a = b it is ⟨x⟩ = ½.
 */
export function xab(a, b) {
  if (a === b) return 0.5
  if ((a - b) % 2 === 0) return 0
  return (-8 * a * b) / (Math.PI ** 2 * (a * a - b * b) ** 2)
}

// ── two particles ──────────────────────────────────────────────────────────

/**
 * The two-particle wavefunction at (x1, x2). Distinguishable: ψa(x1)ψb(x2).
 * Bosons and fermions: (ψa(x1)ψb(x2) ± ψb(x1)ψa(x2))/√2 for a ≠ b. For
 * a = b the boson state is the product ψa(x1)ψa(x2) and the fermion state
 * does not exist (it is zero): returns null.
 */
export function twoParticle(a, b, kind, x1, x2) {
  const direct = psi(a, x1) * psi(b, x2)
  if (kind === 'dist') return direct
  if (a === b) return kind === 'boson' ? direct : null
  const swapped = psi(b, x1) * psi(a, x2)
  return (direct + (kind === 'boson' ? 1 : -1) * swapped) / Math.SQRT2
}

/** |ψ(x1, x2)|², or null when the state does not exist. */
export function jointDensity(a, b, kind, x1, x2) {
  const v = twoParticle(a, b, kind, x1, x2)
  return v == null ? null : v * v
}

/** True when the state can be built: two fermions may not share a level. */
export const exists = (a, b, kind) => !(kind === 'fermion' && a === b)

/**
 * ⟨(x1 − x2)²⟩ (Griffiths eq. 5.21):
 *   ⟨x²⟩a + ⟨x²⟩b − 2⟨x⟩a⟨x⟩b ∓ 2|⟨x⟩ab|²,
 * minus for bosons, plus for fermions, no exchange term for distinguishable
 * particles. Null when the state does not exist.
 */
export function separation2(a, b, kind) {
  if (!exists(a, b, kind)) return null
  const base = meanX2(a) + meanX2(b) - 2 * meanX() * meanX()
  if (kind === 'dist' || a === b) return base
  const ex = 2 * xab(a, b) ** 2
  return kind === 'boson' ? base - ex : base + ex
}

/** The exchange term 2|⟨x⟩ab|² alone (zero for a = b). */
export const exchangeTerm = (a, b) => (a === b ? 0 : 2 * xab(a, b) ** 2)

/** The root-mean-square separation √⟨(x1 − x2)²⟩. */
export function rmsSeparation(a, b, kind) {
  const s = separation2(a, b, kind)
  return s == null ? null : Math.sqrt(s)
}

/** ∫ from 0 to ½ of ψa ψb dx: how much the two states overlap in the left half. */
export function leftOverlap(a, b) {
  const s = (k) => (k === 0 ? 0.5 : Math.sin((k * Math.PI) / 2) / (k * Math.PI))
  return s(a - b) - s(a + b)
}

/**
 * The probability that both particles are in the same half of the box. Each
 * one-particle state puts ½ in each half, so distinguishable particles give
 * ½. Symmetrising adds ±2 × leftOverlap², which is how bunching and
 * anti-bunching show up in a measurement you could actually make.
 */
export function sameHalf(a, b, kind) {
  if (!exists(a, b, kind)) return null
  if (kind === 'dist' || a === b) return 0.5
  const I2 = leftOverlap(a, b) ** 2
  return kind === 'boson' ? 0.5 + 2 * I2 : 0.5 - 2 * I2
}

/** The same quantities by brute-force integration, used by the tests. */
export function numericSeparation2(a, b, kind, n = 160) {
  if (!exists(a, b, kind)) return null
  const inner = (x1) => simpson((x2) => (x1 - x2) ** 2 * jointDensity(a, b, kind, x1, x2), 0, 1, n)
  return simpson(inner, 0, 1, n)
}

export function numericNorm(a, b, kind, n = 160) {
  const inner = (x1) => simpson((x2) => jointDensity(a, b, kind, x1, x2) ?? 0, 0, 1, n)
  return simpson(inner, 0, 1, n)
}

// ── the exchange operator ──────────────────────────────────────────────────

/** P12 applied to a two-particle function: swap the arguments. */
export const exchange = (f) => (x1, x2) => f(x2, x1)

// ── Slater determinants ─────────────────────────────────────────────────────

/** Determinant of a small square matrix by Laplace expansion. */
export function det(m) {
  const n = m.length
  if (n === 1) return m[0][0]
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0]
  let s = 0
  for (let j = 0; j < n; j += 1) {
    const minor = m.slice(1).map((r) => r.filter((_, k) => k !== j))
    s += (j % 2 ? -1 : 1) * m[0][j] * det(minor)
  }
  return s
}

const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1))

/**
 * The Slater determinant: N fermions in box levels `levels` at positions
 * `xs`, det[ψ_levels[j](xs[i])]/√N!.
 */
export function slater(levels, xs) {
  const m = xs.map((x) => levels.map((n) => psi(n, x)))
  return det(m) / Math.sqrt(factorial(levels.length))
}

// ── filling levels ─────────────────────────────────────────────────────────

/** How many particles one level of the box can hold. */
export const CAPACITY = { boson: Infinity, fermion: 2, spinless: 1 }
export const FILL_NAMES = { boson: 'Bosons', fermion: 'Spin-½ fermions', spinless: 'Spinless fermions' }

/**
 * The ground state of N non-interacting particles in the box: fill the
 * lowest levels, each up to its capacity. Returns the occupation of each
 * level, the total energy and the top filled level (the Fermi level for
 * fermions), with energies in units of E1, since En = n²E1.
 */
export function fill(N, kind) {
  const cap = CAPACITY[kind]
  const occ = []
  let left = N
  for (let n = 1; left > 0; n += 1) {
    const k = Math.min(cap, left)
    occ.push(k)
    left -= k
  }
  const total = occ.reduce((s, k, i) => s + k * (i + 1) ** 2, 0)
  return { occ, total, top: occ.length, topEnergy: occ.length ** 2 }
}

// CODATA 2018 exact and recommended values.
export const HBAR = 1.054571817e-34
export const ME = 9.1093837015e-31
export const EV = 1.602176634e-19

/** E1 = π²ħ²/(2mL²) in eV for a box of width L nanometres (an electron by default). */
export function e1eV(Lnm, m = ME) {
  const L = Lnm * 1e-9
  return (Math.PI ** 2 * HBAR ** 2) / (2 * m * L * L) / EV
}

// ── occupation laws ────────────────────────────────────────────────────────

export const OCC_NAMES = { be: 'Bose-Einstein', fd: 'Fermi-Dirac', mb: 'Maxwell-Boltzmann' }

/**
 * The mean number of particles in a state of energy E, with u = (E − μ)/kT:
 * Bose-Einstein 1/(eᵘ − 1), Fermi-Dirac 1/(eᵘ + 1), Maxwell-Boltzmann e⁻ᵘ.
 * Bose-Einstein needs u > 0.
 */
export function occupation(u, law) {
  if (law === 'be') return u > 0 ? 1 / Math.expm1(u) : Infinity
  if (law === 'fd') return 1 / (Math.exp(u) + 1)
  return Math.exp(-u)
}

// ── Hong-Ou-Mandel ─────────────────────────────────────────────────────────

/**
 * The overlap |⟨φ1|φ2⟩|² of two single-photon wavepackets: exp(−(τ/τc)²)
 * for Gaussian packets offset in time by τ, where τc is defined as the
 * delay at which the overlap falls to 1/e, times cos²θ for polarisations
 * at an angle θ.
 */
export function overlap({ tau = 0, tauC = 1, thetaDeg = 0 }) {
  const c = Math.cos((thetaDeg * Math.PI) / 180)
  return Math.exp(-((tau / tauC) ** 2)) * c * c
}

/**
 * The chance of a coincidence (one particle at each output) when one
 * particle enters each port of a beam splitter with reflectivity R:
 * R² + T² − 2RTM for bosons, R² + T² + 2RTM for fermions and R² + T² for
 * distinguishable particles, with T = 1 − R and M the overlap.
 */
export function coincidence({ R = 0.5, M = 1, kind = 'boson' }) {
  const T = 1 - R
  const base = R * R + T * T
  if (kind === 'dist') return base
  return kind === 'boson' ? base - 2 * R * T * M : base + 2 * R * T * M
}

/** Dip visibility (Pdist − Pmin)/Pdist. At a 50:50 splitter it equals M. */
export function visibility({ R = 0.5, M = 1 }) {
  const far = coincidence({ R, M: 0, kind: 'boson' })
  return (far - coincidence({ R, M, kind: 'boson' })) / far
}
