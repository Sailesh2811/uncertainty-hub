/**
 * Two-dimensional materials: graphene and the transition metal
 * dichalcogenides. The physics behind TwoDMaterialsChapter and GrapheneLab.
 *
 * Lengths are in nm, wavevectors in 1/nm, energies in eV, speeds in m/s and
 * densities per m² unless a name says otherwise.
 *
 *  - Light through stacked layers: each layer absorbs πα (Nair et al. 2008).
 *  - Honeycomb lattice: bond A_CC, lattice constant a = √3 A_CC, two atoms
 *    (sublattices A and B) per cell, the high-symmetry points Γ, K, M.
 *  - Nearest-neighbour tight binding with a sublattice mass Δ:
 *    E = ±√(Δ² + t²|f(k)|²), f(k) = 1 + exp(ik·a1) + exp(ik·a2).
 *  - The Dirac cone: v = 3 t A_CC / (2ħ), and the linear density of states.
 *  - Bilayer graphene with interlayer hopping γ1 and bias U (McCann and
 *    Fal'ko 2006; McCann 2006).
 *  - Twisted bilayer: moiré period a / (2 sin(θ/2)) and the dimensionless
 *    coupling α = w / (ħ v k_θ) of the Bistritzer-MacDonald model, whose
 *    first magic angle is at α ≈ 0.586 (Bistritzer and MacDonald 2011).
 *  - Excitons: the hydrogen series in three and in two dimensions.
 *
 * Two velocities are kept apart on purpose. V_TB is what t = 2.7 eV gives,
 * about 8.7 × 10⁵ m/s; V_F is the measured 1.0 × 10⁶ m/s, which interactions
 * push up. The chapter uses V_TB for the band and the twist, V_F for
 * carriers, gating and the bilayer mass, and says which each time.
 */

export const HBAR = 6.582119569e-16 // eV s
export const ALPHA = 1 / 137.035999
export const E_CHARGE = 1.602176634e-19 // C
export const EPS0 = 8.8541878128e-12 // F/m
export const ME = 9.1093837015e-31 // kg
export const RYDBERG = 13.605693 // eV
export const BOHR = 0.0529177 // nm
export const HC = 1239.84198 // eV nm

export const A_CC = 0.142 // carbon-carbon bond, nm
export const A_LAT = Math.sqrt(3) * A_CC // lattice constant, nm
export const T_HOP = 2.7 // nearest-neighbour hopping, eV
export const INTERLAYER = 0.335 // graphite layer spacing, nm
export const GAMMA1 = 0.39 // bilayer interlayer hopping, eV
export const V_F = 1.0e6 // measured Fermi velocity, m/s
export const BM_W = 0.11 // Bistritzer-MacDonald interlayer tunnelling, eV
export const ALPHA_MAGIC = 0.586 // first magic value of α in the BM model

/* ── Light ── */

/** Fraction of light one graphene layer absorbs: πα. */
export const ABSORPTION = Math.PI * ALPHA

/** Fraction transmitted through N layers, each absorbing πα. */
export const transmission = (N) => (1 - ABSORPTION) ** N

/* ── The honeycomb ── */

/** Primitive vectors, nm. */
export function latticeVectors(a = A_LAT) {
  return { a1: [a, 0], a2: [a / 2, (Math.sqrt(3) * a) / 2] }
}

/** The three bonds from an A atom to its B neighbours, nm. */
export function bondVectors(acc = A_CC) {
  return [
    [0, acc],
    [(Math.sqrt(3) * acc) / 2, -acc / 2],
    [(-Math.sqrt(3) * acc) / 2, -acc / 2],
  ]
}

/** Area of one cell, nm². */
export const cellArea = (a = A_LAT) => (Math.sqrt(3) / 2) * a * a

/** High-symmetry points of the hexagonal zone, 1/nm. */
export function points(a = A_LAT) {
  return {
    G: [0, 0],
    K: [(4 * Math.PI) / (3 * a), 0],
    Kp: [(-4 * Math.PI) / (3 * a), 0],
    M: [Math.PI / a, Math.PI / (Math.sqrt(3) * a)],
  }
}

/** |f(k)| for nearest-neighbour hopping. */
export function fAbs(kx, ky, a = A_LAT) {
  const { a1, a2 } = latticeVectors(a)
  const p1 = kx * a1[0] + ky * a1[1]
  const p2 = kx * a2[0] + ky * a2[1]
  const s = 3 + 2 * Math.cos(p1) + 2 * Math.cos(p2) + 2 * Math.cos(p1 - p2)
  return Math.sqrt(Math.max(0, s))
}

/** Upper band energy, eV: √(Δ² + t²|f|²). The lower band is its negative. */
export function bandEnergy(kx, ky, { t = T_HOP, delta = 0, a = A_LAT } = {}) {
  const f = fAbs(kx, ky, a)
  return Math.sqrt(delta * delta + t * t * f * f)
}

/** The path Γ → K → M → Γ sampled at n points per leg, with tick positions. */
export function pathGKMG(n = 80, a = A_LAT) {
  const P = points(a)
  const legs = [[P.G, P.K], [P.K, P.M], [P.M, P.G]]
  const out = []
  const ticks = [{ s: 0, label: 'Γ' }]
  const names = ['K', 'M', 'Γ']
  let s0 = 0
  legs.forEach(([p, q], j) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    for (let i = j === 0 ? 0 : 1; i <= n; i += 1) {
      const u = i / n
      out.push({ s: s0 + u * len, kx: p[0] + u * (q[0] - p[0]), ky: p[1] + u * (q[1] - p[1]) })
    }
    s0 += len
    ticks.push({ s: s0, label: names[j] })
  })
  return { samples: out, ticks, length: s0 }
}

/** Leg lengths of Γ-K-M-Γ, 1/nm. */
export function legLengths(a = A_LAT) {
  const P = points(a)
  const d = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
  return { GK: d(P.G, P.K), KM: d(P.K, P.M), MG: d(P.M, P.G) }
}

/* ── The Dirac cone ── */

/** Velocity of the cone from tight binding, m/s: 3 t A_CC / (2ħ). */
export const coneVelocity = (t = T_HOP, acc = A_CC) => (3 * t * acc * 1e-9) / (2 * HBAR)
export const V_TB = coneVelocity()

/** ħv in eV nm. */
export const hbarV = (v) => HBAR * v * 1e9

/** Cone energy ħ v q for q in 1/nm, eV. */
export const coneEnergy = (q, v = V_TB) => hbarV(v) * q

/** Exact band energy a distance q (1/nm) from K, in the direction at angle phi (radians from the K → Γ line, which points along −x). */
export function nearK(q, phi = 0, opts = {}) {
  const K = points(opts.a ?? A_LAT).K
  return bandEnergy(K[0] - q * Math.cos(phi), K[1] + q * Math.sin(phi), opts)
}

/** Massive cone: √(Δ² + (ħ v q)²). */
export const massiveCone = (q, delta, v = V_TB) => Math.sqrt(delta * delta + coneEnergy(q, v) ** 2)

/* ── Density of states and carriers ── */

/** Cone density of states per eV per m², spin and valley included: 2|E| / (π (ħv)²). */
export const dosCone = (E, v = V_F) => (2 * Math.abs(E)) / (Math.PI * (hbarV(v) * 1e-9) ** 2)

/** Carrier density per m² with the Fermi level E_F above the Dirac point. */
export const densityFromEF = (EF, v = V_F) => (EF * EF) / (Math.PI * (hbarV(v) * 1e-9) ** 2)

/** Fermi level (eV) for a carrier density n per m². */
export const efFromDensity = (n, v = V_F) => hbarV(v) * 1e-9 * Math.sqrt(Math.PI * n)

/** Carriers per m² per volt of gate through a dielectric d nm thick, εr. */
export const gatePerVolt = (d = 300, epsR = 3.9) => (EPS0 * epsR) / (d * 1e-9 * E_CHARGE)

/**
 * The tight-binding density of states per cell per spin per eV, by sampling
 * the zone on an N × N grid and binning both bands. Integrates to 2.
 */
export function dosTB({ t = T_HOP, delta = 0, N = 360, bins = 120 } = {}) {
  const P = latticeVectors()
  const b = 2 * Math.PI
  // Reciprocal vectors: b1·a1 = 2π, b1·a2 = 0, etc.
  const det = P.a1[0] * P.a2[1] - P.a1[1] * P.a2[0]
  const b1 = [(b * P.a2[1]) / det, (-b * P.a2[0]) / det]
  const b2 = [(-b * P.a1[1]) / det, (b * P.a1[0]) / det]
  const Emax = Math.sqrt(delta * delta + 9 * t * t) * 1.0001
  const width = (2 * Emax) / bins
  const counts = new Array(bins).fill(0)
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j < N; j += 1) {
      const u = (i + 0.5) / N
      const w = (j + 0.5) / N
      const E = bandEnergy(u * b1[0] + w * b2[0], u * b1[1] + w * b2[1], { t, delta })
      counts[Math.floor((E + Emax) / width)] += 1
      counts[Math.floor((-E + Emax) / width)] += 1
    }
  }
  return counts.map((c, k) => ({ E: -Emax + (k + 0.5) * width, g: c / (N * N * width) }))
}

/** The cone's density of states per cell per spin per eV, for comparison with dosTB. */
export const dosConeCell = (E, v = V_TB) => (cellArea() * 1e-18 * dosCone(E, v)) / 2

/* ── Bilayer graphene ── */

/** The four bilayer bands at ħvk = eps (eV) and bias U: the low and high positive energies. */
export function bilayerBands(eps, U = 0, g1 = GAMMA1) {
  const base = (g1 * g1) / 2 + (U * U) / 4 + eps * eps
  const root = Math.sqrt((g1 ** 4) / 4 + eps * eps * (g1 * g1 + U * U))
  return { low: Math.sqrt(Math.max(0, base - root)), high: Math.sqrt(base + root) }
}

/** Gap of biased bilayer graphene: U γ1 / √(γ1² + U²). */
export const bilayerGap = (U, g1 = GAMMA1) => (U * g1) / Math.sqrt(g1 * g1 + U * U)

/** Effective mass of unbiased bilayer graphene, in electron masses: γ1 / (2 v²). */
export const bilayerMass = (g1 = GAMMA1, v = V_F) => (g1 * E_CHARGE) / (2 * v * v) / ME

/* ── Twisted bilayer ── */

const rad = (deg) => (deg * Math.PI) / 180

/** Moiré period, nm, for a twist θ in degrees. */
export const moirePeriod = (thetaDeg, a = A_LAT) => a / (2 * Math.sin(rad(thetaDeg) / 2))

/** Atoms in one moiré cell of the bilayer: two layers × two atoms × (L/a)². */
export const moireAtoms = (thetaDeg, a = A_LAT) => 4 * (moirePeriod(thetaDeg, a) / a) ** 2

/** The BM coupling α = w / (ħ v k_θ), with k_θ = 2 |K| sin(θ/2). */
export function bmAlpha(thetaDeg, { w = BM_W, v = V_TB, a = A_LAT } = {}) {
  const kTheta = 2 * points(a).K[0] * Math.sin(rad(thetaDeg) / 2)
  return w / (hbarV(v) * kTheta)
}

/** The twist (degrees) at which α reaches ALPHA_MAGIC. */
export function magicAngle({ w = BM_W, v = V_TB, a = A_LAT } = {}) {
  const s = w / (ALPHA_MAGIC * hbarV(v) * 2 * points(a).K[0])
  return (2 * Math.asin(s) * 180) / Math.PI
}

/* ── Transition metal dichalcogenides ── */

/**
 * Representative values, rounded. Monolayer gaps are the optical (A exciton)
 * energies; reported numbers vary with substrate and temperature.
 */
export const TMDS = {
  MoS2: { name: 'MoS₂', a: 0.316, bulkGap: 1.29, monoOptical: 1.88, socVB: 0.15 },
  WSe2: { name: 'WSe₂', a: 0.328, bulkGap: 1.2, monoOptical: 1.65, socVB: 0.46 },
}

/** Photon wavelength (nm) for an energy in eV. */
export const wavelength = (E) => HC / E

/** Thermal energy kT in eV. */
export const kT = (T) => 8.617333262e-5 * T

/* ── Excitons ── */

/**
 * Hydrogen-like exciton with reduced mass mu (electron masses) in a medium
 * of dielectric constant eps. Returns the 3D Rydberg R and Bohr radius, and
 * the ideal 2D binding 4R with radius half the 3D one.
 */
export function exciton(mu, eps) {
  const R = (RYDBERG * mu) / (eps * eps)
  const aB = (BOHR * eps) / mu
  return { R3: R, a3: aB, E2: 4 * R, a2: aB / 2 }
}

/** Level n below the band edge: R/n² in 3D, R/(n − 1/2)² in 2D. */
export const level3D = (R, n) => R / (n * n)
export const level2D = (R, n) => R / ((n - 0.5) ** 2)

export const EXCITON_CASES = {
  GaAs: { label: 'GaAs, bulk', mu: 0.058, eps: 12.9 },
  TMD: { label: 'Monolayer TMD in hBN', mu: 0.25, eps: 4.5 },
}
