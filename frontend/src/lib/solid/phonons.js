/**
 * Phonons: the physics behind the Phonons lesson of the Solid State Physics
 * elective (lattice vibrations, Kittel's phonon chapters, Ashcroft and
 * Mermin on the harmonic crystal).
 *
 * Notation shared with the other Solid State lessons: lattice constant a,
 * wavevector k, first Brillouin zone −π/a to π/a, spring constant C, masses
 * M (M1 and M2 for the diatomic chain). Dimensionless worked examples use
 * C = M = a = 1, so a frequency is in units of √(C/M).
 *
 * The closed forms here are checked against direct diagonalisation of the
 * dynamical matrix of a finite ring (lib/solid/phonons.test.js), so the
 * chapter's curves and the lab's allowed points come from one place.
 */
import { H, KB, meanPhotons } from '../toolkit/statisticsNoise.js'

export { meanPhotons }

export const HBAR = H / (2 * Math.PI)
export const AMU = 1.66053906660e-27
export const R_GAS = 8.314462618

// ── the monatomic chain ─────────────────────────────────────────────────────

/** ω(k) = 2√(C/M)|sin(ka/2)| for a chain of masses M and springs C. */
export function monoOmega(k, { C = 1, M = 1, a = 1 } = {}) {
  return 2 * Math.sqrt(C / M) * Math.abs(Math.sin((k * a) / 2))
}

/** The top of the band, at the zone edge: 2√(C/M). */
export const omegaMax = ({ C = 1, M = 1 } = {}) => 2 * Math.sqrt(C / M)

/** Group velocity dω/dk = a√(C/M) cos(ka/2) for k ≥ 0 (odd in k). */
export function groupVelocity(k, { C = 1, M = 1, a = 1 } = {}) {
  return a * Math.sqrt(C / M) * Math.cos((k * a) / 2) * Math.sign(k || 1)
}

/** Phase velocity ω/k; at k → 0 it is the speed of sound. */
export function phaseVelocity(k, p = {}) {
  if (Math.abs(k) < 1e-12) return soundSpeed(p)
  return monoOmega(k, p) / Math.abs(k)
}

/** The long-wavelength speed of sound, a√(C/M). */
export const soundSpeed = ({ C = 1, M = 1, a = 1 } = {}) => a * Math.sqrt(C / M)

/** Fold any k into the first Brillouin zone, [−π/a, π/a). */
export function foldToZone(k, a = 1) {
  const g = (2 * Math.PI) / a
  let q = ((k + Math.PI / a) % g + g) % g - Math.PI / a
  if (Math.abs(q - Math.PI / a) < 1e-12) q = -Math.PI / a
  return q
}

/** Displacement of atom n in the travelling wave cos(kna − ωt). */
export const displacement = (n, k, { a = 1, omega = 0, t = 0, amp = 1 } = {}) => amp * Math.cos(k * n * a - omega * t)

// ── linear algebra: symmetric eigenvalues by Jacobi rotation ────────────────

/** Eigenvalues of a real symmetric matrix, sorted ascending. */
export function symmetricEigenvalues(A, { tol = 1e-12, maxSweeps = 100 } = {}) {
  const n = A.length
  const a = A.map((r) => r.slice())
  for (let sweep = 0; sweep < maxSweeps; sweep += 1) {
    let off = 0
    for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) off += a[i][j] * a[i][j]
    if (off < tol * tol) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(a[p][q]) < 1e-300) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = a[k][p]
          const akq = a[k][q]
          a[k][p] = c * akp - s * akq
          a[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = a[p][k]
          const aqk = a[q][k]
          a[p][k] = c * apk - s * aqk
          a[q][k] = s * apk + c * aqk
        }
      }
    }
  }
  return a.map((r, i) => r[i]).sort((x, y) => x - y)
}

// ── a finite ring: allowed k and the dynamical matrix ───────────────────────

/** The N allowed wavevectors of a ring of N atoms: k = 2πm/(Na), m from −N/2 + 1 to N/2. */
export function allowedK(N, a = 1) {
  const out = []
  for (let m = -Math.floor((N - 1) / 2); m <= Math.floor(N / 2); m += 1) out.push((2 * Math.PI * m) / (N * a))
  return out
}

/**
 * The mass-weighted dynamical matrix of a ring of atoms with masses `masses`
 * joined by springs C: D_ij = K_ij/√(m_i m_j). Its eigenvalues are ω².
 */
export function ringDynamicalMatrix(masses, C = 1) {
  const n = masses.length
  const D = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i += 1) {
    D[i][i] += (2 * C) / masses[i]
    const j = (i + 1) % n
    const off = -C / Math.sqrt(masses[i] * masses[j])
    D[i][j] += off
    D[j][i] += off
  }
  return D
}

/** Every normal-mode frequency of a ring, ascending, from the dynamical matrix. */
export function ringFrequencies(masses, C = 1) {
  return symmetricEigenvalues(ringDynamicalMatrix(masses, C)).map((w2) => Math.sqrt(Math.max(0, w2)))
}

/** The ring's modes: from the formula at the allowed k, and from the matrix. */
export function ringCheck(N, kind, { M1 = 2, M2 = 1 } = {}) {
  const ks = allowedK(N)
  const masses = kind === 'mono' ? new Array(N).fill(1) : Array.from({ length: 2 * N }, (_, i) => (i % 2 ? M2 : M1))
  const dots = kind === 'mono'
    ? ks.map((k) => ({ k, w: monoOmega(k) }))
    : ks.flatMap((k) => {
      const o = diatomicOmega(k, { M1, M2 })
      return [{ k, w: o.acoustic }, { k, w: o.optical }]
    })
  const exact = ringFrequencies(masses)
  const formula = dots.map((d) => d.w).sort((a, b) => a - b)
  const maxDiff = Math.max(...exact.map((w, i) => Math.abs(w - formula[i])))
  return { dots, modes: exact.length, maxDiff }
}

// ── the diatomic chain ──────────────────────────────────────────────────────

/**
 * The two branches of a chain with masses M1 and M2 alternating, every spring
 * C, and a unit cell of length a (two atoms per cell):
 * ω² = C(1/M1 + 1/M2) ∓ C√((1/M1 + 1/M2)² − 4 sin²(ka/2)/(M1 M2)).
 */
export function diatomicOmega(k, { C = 1, M1 = 2, M2 = 1, a = 1 } = {}) {
  const s = 1 / M1 + 1 / M2
  const root = Math.sqrt(Math.max(0, s * s - (4 * Math.sin((k * a) / 2) ** 2) / (M1 * M2)))
  return {
    acoustic: Math.sqrt(Math.max(0, C * (s - root))),
    optical: Math.sqrt(C * (s + root)),
  }
}

/** The zone-edge frequencies √(2C/M1) and √(2C/M2), and the gap between them. */
export function zoneEdge({ C = 1, M1 = 2, M2 = 1 } = {}) {
  const w1 = Math.sqrt((2 * C) / M1)
  const w2 = Math.sqrt((2 * C) / M2)
  return { low: Math.min(w1, w2), high: Math.max(w1, w2), gap: Math.abs(w2 - w1) }
}

/** The optical frequency at k = 0, √(2C(1/M1 + 1/M2)). */
export const opticalTop = ({ C = 1, M1 = 2, M2 = 1 } = {}) => Math.sqrt(2 * C * (1 / M1 + 1 / M2))

/** The acoustic sound speed of the diatomic chain, a√(C/(2(M1 + M2))). */
export const diatomicSound = ({ C = 1, M1 = 2, M2 = 1, a = 1 } = {}) => a * Math.sqrt(C / (2 * (M1 + M2)))

/**
 * The mode of one branch at wavevector k: the amplitudes of atom 1 (u) and
 * atom 2 (v) in a cell, as complex numbers [re, im], from the 2 × 2
 * mass-weighted dynamical matrix
 *   D = [[2C/M1, −C(1 + e^(−ika))/√(M1M2)], [conj, 2C/M2]].
 * Normalised so the larger |amplitude| is 1 and atom 1's phase is real when it
 * moves at all. `ratio` is v/u when u ≠ 0.
 */
export function diatomicMode(k, branch, { C = 1, M1 = 2, M2 = 1, a = 1 } = {}) {
  const d11 = (2 * C) / M1
  const d22 = (2 * C) / M2
  const offRe = (-C * (1 + Math.cos(k * a))) / Math.sqrt(M1 * M2)
  const offIm = (C * Math.sin(k * a)) / Math.sqrt(M1 * M2) // −C(1 + e^(−ika)) = −C(1 + cos ka) + iC sin ka
  const tr = d11 + d22
  const det = d11 * d22 - (offRe * offRe + offIm * offIm)
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det))
  const w2 = branch === 'optical' ? tr / 2 + disc : Math.max(0, tr / 2 - disc)
  // Eigenvector: (D12, w2 − D11) unless D12 vanishes.
  let e1
  let e2
  const offMag = Math.hypot(offRe, offIm)
  if (offMag < 1e-12) {
    const firstIsBranch = Math.abs(w2 - d11) < Math.abs(w2 - d22)
    e1 = firstIsBranch ? [1, 0] : [0, 0]
    e2 = firstIsBranch ? [0, 0] : [1, 0]
  } else {
    e1 = [offRe, offIm]
    e2 = [w2 - d11, 0]
  }
  // Undo the mass weighting: u = e1/√M1, v = e2/√M2.
  let u = [e1[0] / Math.sqrt(M1), e1[1] / Math.sqrt(M1)]
  let v = [e2[0] / Math.sqrt(M2), e2[1] / Math.sqrt(M2)]
  // Make u real and non-negative where it is nonzero.
  const um = Math.hypot(u[0], u[1])
  if (um > 1e-12) {
    const c = u[0] / um
    const s = -u[1] / um
    u = [um, 0]
    v = [v[0] * c - v[1] * s, v[0] * s + v[1] * c]
  }
  const big = Math.max(Math.hypot(...u), Math.hypot(...v)) || 1
  u = u.map((x) => x / big)
  v = v.map((x) => x / big)
  const ratio = um > 1e-12 ? v[0] / u[0] : null
  return { omega: Math.sqrt(w2), u, v, ratio }
}

/**
 * Positions and displacements of the atoms of `cells` cells for a mode of the
 * diatomic chain at time t (phase ωt). Atom 1 sits at s·a, atom 2 at s·a + a/2.
 */
export function diatomicPattern(k, branch, { cells = 6, t = 0, ...p } = {}) {
  const a = p.a ?? 1
  const { omega, u, v } = diatomicMode(k, branch, p)
  const out = []
  for (let s = 0; s < cells; s += 1) {
    const ph = k * s * a - omega * t
    out.push({ x: s * a, kind: 1, d: u[0] * Math.cos(ph) - u[1] * Math.sin(ph) })
    out.push({ x: s * a + a / 2, kind: 2, d: v[0] * Math.cos(ph) - v[1] * Math.sin(ph) })
  }
  return out
}

/** Branches for p atoms per primitive cell in 3D: 3 acoustic and 3p − 3 optical. */
export const branchCount = (p) => ({ acoustic: 3, optical: 3 * p - 3, total: 3 * p })

// ── density of states ───────────────────────────────────────────────────────

/** The 1D chain's density of states per atom, g(ω) = (2/π)/√(ωmax² − ω²). */
export function dos1d(omega, p = {}) {
  const wm = omegaMax(p)
  if (omega <= 0 || omega >= wm) return 0
  return 2 / (Math.PI * Math.sqrt(wm * wm - omega * omega))
}

/** Fraction of a chain's modes below ω: (2/π) arcsin(ω/ωmax). */
export function modesBelow(omega, p = {}) {
  const wm = omegaMax(p)
  if (omega <= 0) return 0
  if (omega >= wm) return 1
  return (2 / Math.PI) * Math.asin(omega / wm)
}

/** The Debye density of states per atom in 3D, 9ω²/ωD³ below ωD. */
export const dosDebye = (omega, omegaD) => (omega > 0 && omega < omegaD ? (9 * omega * omega) / omegaD ** 3 : 0)

// ── heat capacity ───────────────────────────────────────────────────────────

function simpson(f, a, b, n = 400) {
  if (b <= a) return 0
  const m = n % 2 ? n + 1 : n
  const h = (b - a) / m
  let s = f(a) + f(b)
  for (let i = 1; i < m; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}

const debyeIntegrand = (x) => (x < 1e-8 ? x * x : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2)

/** Debye heat capacity as a fraction of the Dulong-Petit value 3NkB. */
export function debyeFraction(T, thetaD) {
  if (T <= 0) return 0
  const xD = Math.min(thetaD / T, 60)
  return 3 * (T / thetaD) ** 3 * simpson(debyeIntegrand, 0, xD, 2000)
}

/** Einstein heat capacity as a fraction of 3NkB. */
export function einsteinFraction(T, thetaE) {
  if (T <= 0) return 0
  const x = thetaE / T
  if (x > 700) return 0
  return (x * x * Math.exp(x)) / Math.expm1(x) ** 2
}

/** The Debye T³ law as a fraction of 3NkB: (4π⁴/5)(T/θD)³. */
export const debyeT3Fraction = (T, thetaD) => ((4 * Math.PI ** 4) / 5) * (T / thetaD) ** 3

/** Molar heat capacity in J/(mol K) from a fraction of 3R. */
export const molar = (fraction) => fraction * 3 * R_GAS

/**
 * Debye temperatures in kelvin, from Kittel's table (flagged for checking
 * against the source): approximate, low-temperature values.
 */
export const DEBYE_TEMPERATURES = {
  lead: { label: 'Lead', theta: 105 },
  copper: { label: 'Copper', theta: 343 },
  aluminium: { label: 'Aluminium', theta: 428 },
  silicon: { label: 'Silicon', theta: 645 },
  diamond: { label: 'Diamond', theta: 2230 },
}

/** ħω/kB in kelvin for a frequency f in hertz. */
export const kelvinOf = (fHz) => (H * fHz) / KB

/** The Debye cutoff frequency f_D = kB θD / h in hertz. */
export const debyeFrequency = (thetaD) => (KB * thetaD) / H

// ── an illustrative 1D model of copper ──────────────────────────────────────

/**
 * A 1D chain with copper's mass and nearest-neighbour spacing and a spring
 * chosen to give the right order of magnitude. Illustrative, not a fit.
 */
export const COPPER_CHAIN = { C: 25, M: 63.546 * AMU, a: 0.256e-9 }

/** The lab's chain presets in dimensionless units. */
export const CHAIN_PRESETS = {
  mono: { label: 'Monatomic', M1: 1, M2: 1 },
  diatomic: { label: 'Diatomic', M1: 2, M2: 1 },
}
