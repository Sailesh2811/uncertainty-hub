/**
 * Electrons in Solids: the maths behind the last lesson of the Solid State
 * Physics elective (Drude, the free electron gas, Bloch's theorem,
 * Kronig-Penney, nearly free electrons, tight binding, band filling).
 *
 * Units. SI for the Drude and Fermi-gas numbers; for the one-dimensional band
 * models, energies in eV and lengths in nm, with C = ħ²/2m for a free
 * electron in eV nm² (C_E from lib/qm/potentials1d.js, about 0.0381), so a
 * free electron has E = C k².
 *
 * Every number the chapter, the figures and BandLab quote comes from here;
 * ElectronsInSolidsChapter.test.jsx and BandLab.test.jsx pin them.
 */
import { C_E } from '../qm/potentials1d.js'
import { eigSym } from '../qm/approximation.js'
import { seededRng } from '../quantum/densityMatrix.js'

export { C_E }

// ── constants (CODATA 2018, exact where defined) ───────────────────────────
export const E_CHARGE = 1.602176634e-19 // C
export const M_E = 9.1093837015e-31 // kg
export const HBAR = 1.054571817e-34 // J s
export const K_B = 1.380649e-23 // J/K
export const K_B_EV = K_B / E_CHARGE // eV/K, 8.617e-5

// Free-electron densities from Kittel's table of conduction electron
// densities (room temperature, flag for checking), and copper's room
// temperature resistivity.
export const METALS = {
  Na: { name: 'Sodium', n: 2.65e28, valence: 1 },
  Cu: { name: 'Copper', n: 8.47e28, valence: 1 },
  Al: { name: 'Aluminium', n: 18.1e28, valence: 3 },
}
export const RHO_CU = 1.68e-8 // Ω m at about 295 K

// ── the Drude model ────────────────────────────────────────────────────────

/** Relaxation time τ = m / (ρ n e²) from a measured resistivity. */
export const relaxationTime = (rho, n) => M_E / (rho * n * E_CHARGE * E_CHARGE)

/** Conductivity σ = n e² τ / m. */
export const conductivity = (n, tau) => (n * E_CHARGE * E_CHARGE * tau) / M_E

/** Mobility μ = e τ / m, in m²/(V s). */
export const mobility = (tau) => (E_CHARGE * tau) / M_E

/** Drift speed v = j / (n e) for a current density j in A/m². */
export const driftSpeed = (j, n) => j / (n * E_CHARGE)

/** Hall coefficient R_H = −1/(n e) for electrons, in m³/C. */
export const hallCoefficient = (n) => -1 / (n * E_CHARGE)

/** Classical rms speed √(3kT/m), the speed Drude gave the electrons. */
export const classicalSpeed = (T) => Math.sqrt((3 * K_B * T) / M_E)

/** Mean free path ℓ = v τ. */
export const meanFreePath = (v, tau) => v * tau

/** Lorenz number L = κ/(σT): classical (3/2)(k/e)², quantum (π²/3)(k/e)². */
export const LORENZ_CLASSICAL = 1.5 * (K_B / E_CHARGE) ** 2
export const LORENZ_SOMMERFELD = ((Math.PI * Math.PI) / 3) * (K_B / E_CHARGE) ** 2

/**
 * One electron's velocity along the field in a Drude gas: it gains
 * a = eE/m between collisions and forgets its drift at each collision.
 * Free times are exponential with mean τ (seeded). Velocities in units of
 * eEτ/m, times in units of τ; the long-run mean is 1.
 */
export function drudeTrace(seed = 1, duration = 12, steps = 600) {
  const rng = seededRng(seed)
  const collisions = []
  let t = 0
  while (t < duration) {
    t += -Math.log(1 - rng())
    if (t < duration) collisions.push(t)
  }
  const pts = []
  let last = 0
  let ci = 0
  let area = 0
  for (let i = 0; i <= steps; i += 1) {
    const ti = (duration * i) / steps
    while (ci < collisions.length && collisions[ci] <= ti) { last = collisions[ci]; ci += 1 }
    pts.push([ti, ti - last])
  }
  // The exact time average of the sawtooth: Σ (free time)² / 2 over the run.
  let prev = 0
  for (const c of [...collisions, duration]) { area += ((c - prev) ** 2) / 2; prev = c }
  return { points: pts, collisions, mean: area / duration }
}

// ── the free electron (Sommerfeld) gas ─────────────────────────────────────

/** Fermi wavevector k_F = (3π² n)^(1/3), in 1/m. */
export const fermiWavevector = (n) => Math.cbrt(3 * Math.PI * Math.PI * n)

/** Fermi energy E_F = ħ² k_F² / 2m, in eV. */
export const fermiEnergy = (n) => (HBAR * HBAR * fermiWavevector(n) ** 2) / (2 * M_E) / E_CHARGE

/** Fermi velocity v_F = ħ k_F / m, in m/s. */
export const fermiVelocity = (n) => (HBAR * fermiWavevector(n)) / M_E

/** Fermi temperature T_F = E_F / k_B, in K. */
export const fermiTemperature = (n) => fermiEnergy(n) / K_B_EV

/** Everything the Fermi-gas bench reads, for one density. */
export function fermiGas(n) {
  return {
    kF: fermiWavevector(n),
    EF: fermiEnergy(n),
    vF: fermiVelocity(n),
    TF: fermiTemperature(n),
  }
}

/**
 * Density of states per unit volume and energy in 3D, with spin:
 * g(E) = (1/2π²)(2m/ħ²)^(3/2) √E. E in eV, result in states/(eV m³).
 */
export function dos3d(E) {
  if (E <= 0) return 0
  const EJ = E * E_CHARGE
  return ((1 / (2 * Math.PI * Math.PI)) * ((2 * M_E) / (HBAR * HBAR)) ** 1.5 * Math.sqrt(EJ)) * E_CHARGE
}

/** The shape of g(E) in d dimensions, normalised to 1 at E = 1: E^(d/2 − 1). */
export const dosShape = (E, d) => (E <= 0 ? 0 : E ** (d / 2 - 1))

/** Fermi-Dirac occupation 1/(e^((E − μ)/kT) + 1); a step at T = 0. */
export function fermiDirac(E, mu, T) {
  if (T <= 0) return E < mu ? 1 : E === mu ? 0.5 : 0
  const x = (E - mu) / (K_B_EV * T)
  if (x > 700) return 0
  if (x < -700) return 1
  return 1 / (Math.exp(x) + 1)
}

/** Electronic heat capacity per electron in units of k: Drude 3/2, Sommerfeld (π²/2)(T/T_F). */
export const heatCapacityDrude = () => 1.5
export const heatCapacitySommerfeld = (T, TF) => ((Math.PI * Math.PI) / 2) * (T / TF)

/** Number of free-electron states in a 2D k-grid disc, for the Fermi-sphere figure. */
export function filledGrid(radius, half = 7) {
  const pts = []
  for (let i = -half; i <= half; i += 1) {
    for (let j = -half; j <= half; j += 1) pts.push({ i, j, filled: i * i + j * j <= radius * radius })
  }
  return pts
}

// ── Kronig-Penney ──────────────────────────────────────────────────────────

/**
 * The Kronig-Penney right-hand side F(E) for wells of width b (V = 0) and
 * barriers of width c and height V0, period a = b + c. Allowed energies
 * have |F(E)| ≤ 1 and then cos(ka) = F(E).
 *
 *   E < V0:  F = cos(αb) cosh(βc) + ((β² − α²)/(2αβ)) sin(αb) sinh(βc)
 *   E > V0:  F = cos(αb) cos(γc) − ((α² + γ²)/(2αγ)) sin(αb) sin(γc)
 *
 * with α = √(E/C), β = √((V0 − E)/C), γ = √((E − V0)/C).
 */
export function kpF(E, { V0, b, c }, C = C_E) {
  const alpha = Math.sqrt(Math.max(E, 1e-12) / C)
  if (E < V0) {
    const beta = Math.sqrt((V0 - E) / C)
    return Math.cos(alpha * b) * Math.cosh(beta * c)
      + ((beta * beta - alpha * alpha) / (2 * alpha * beta)) * Math.sin(alpha * b) * Math.sinh(beta * c)
  }
  if (E === V0) return Math.cos(alpha * b) - (alpha * c / 2) * Math.sin(alpha * b)
  const gamma = Math.sqrt((E - V0) / C)
  return Math.cos(alpha * b) * Math.cos(gamma * c)
    - ((alpha * alpha + gamma * gamma) / (2 * alpha * gamma)) * Math.sin(alpha * b) * Math.sin(gamma * c)
}

function bisect(f, lo, hi, iters = 80) {
  let flo = f(lo)
  for (let i = 0; i < iters; i += 1) {
    const mid = (lo + hi) / 2
    const fm = f(mid)
    if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm } else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * The allowed bands below Emax: [{ bottom, top }] in eV, found by scanning
 * |F(E)| ≤ 1 and bisecting each edge on F = ±1.
 */
export function kpBands(params, Emax = 12, C = C_E, n = 6000) {
  const allowed = (E) => Math.abs(kpF(E, params, C)) <= 1
  const bands = []
  let prev = allowed(1e-9)
  let start = prev ? 0 : null
  for (let i = 1; i <= n; i += 1) {
    const E = (Emax * i) / n
    const now = allowed(E)
    if (now !== prev) {
      const Elo = (Emax * (i - 1)) / n
      const sign = Math.sign(kpF(now ? E : Elo, params, C)) || 1
      const edge = bisect((x) => kpF(x, params, C) - sign, Elo, E)
      if (now) start = edge
      else bands.push({ bottom: start, top: edge, open: false })
      prev = now
    }
  }
  // A band still allowed at Emax runs past the window: clip it and say so.
  if (prev) bands.push({ bottom: start, top: Emax, open: true })
  return bands
}

/** The gaps between successive bands, below the window's top: [{ lower, upper, width }]. */
export function kpGaps(bands) {
  const gaps = []
  for (let i = 0; i + 1 < bands.length; i += 1) {
    gaps.push({ lower: bands[i].top, upper: bands[i + 1].bottom, width: bands[i + 1].bottom - bands[i].top })
  }
  return gaps
}

/** k(E) in the reduced zone, 0 to π/a, for an allowed energy (null in a gap). */
export function kpWavevector(E, params, C = C_E) {
  const F = kpF(E, params, C)
  if (Math.abs(F) > 1) return null
  return Math.acos(F) / (params.b + params.c)
}

/** Sampled E(k) curves for each band, for plotting: [[k, E], ...] per band. */
export function kpDispersion(params, Emax = 12, C = C_E, samples = 80) {
  return kpBands(params, Emax, C).map(({ bottom, top }) => {
    const pts = []
    for (let i = 0; i <= samples; i += 1) {
      const E = bottom + ((top - bottom) * i) / samples
      const k = kpWavevector(Math.min(Math.max(E, bottom + 1e-9), top - 1e-9), params, C)
      if (k != null) pts.push([k, E])
    }
    return pts
  })
}

/** Free-electron energy C k² folded into the reduced zone, branch m (0, 1, 2, ...). */
export function foldedFree(k, m, a, C = C_E) {
  const G = (2 * Math.PI) / a
  // Branches alternate: k + G·⌈m/2⌉·(±1) to stay ordered in energy.
  const shift = Math.ceil(m / 2) * G * (m % 2 === 1 ? -1 : 1)
  return C * (k + shift) ** 2
}

/** The default Kronig-Penney crystal: 0.4 nm wells, 0.1 nm barriers of 4 eV. */
export const KP_DEFAULT = { V0: 4, b: 0.4, c: 0.1 }

// ── nearly free electrons: plane waves in a weak cosine potential ─────────

/**
 * Bands of V(x) = 2U cos(2πx/a), which has Fourier components U at ±G,
 * by diagonalising H on the plane waves e^(i(k + mG)x), m = −M..M.
 * Returns { values, vectors } at one k (eigSym, ascending).
 */
export function nfeAtK(k, { U, a }, M = 6, C = C_E) {
  const G = (2 * Math.PI) / a
  const size = 2 * M + 1
  const H = Array.from({ length: size }, () => new Array(size).fill(0))
  for (let i = 0; i < size; i += 1) {
    const m = i - M
    H[i][i] = C * (k + m * G) ** 2
    if (i + 1 < size) { H[i][i + 1] = U; H[i + 1][i] = U }
  }
  return eigSym(H)
}

/** The lowest `count` bands of the cosine crystal on 0 ≤ k ≤ π/a. */
export function nfeBands(params, count = 3, samples = 40, M = 6, C = C_E) {
  const bands = Array.from({ length: count }, () => [])
  for (let i = 0; i <= samples; i += 1) {
    const k = (Math.PI / params.a) * (i / samples)
    const { values } = nfeAtK(k, params, M, C)
    for (let n = 0; n < count; n += 1) bands[n].push([k, values[n]])
  }
  return bands
}

/** The gap at the zone edge k = π/a between bands 1 and 2. */
export function nfeGap(params, M = 6, C = C_E) {
  const { values } = nfeAtK(Math.PI / params.a, params, M, C)
  return values[1] - values[0]
}

/**
 * A Bloch state of the cosine crystal: band n at wavevector k, sampled on
 * [0, cells·a]. Returns { re, prob } arrays of [x, value], and u(x) periodic.
 * ψ(x) = Σ c_m e^(i(k + mG)x) = e^(ikx) u(x).
 */
export function blochState(k, params, { band = 0, cells = 4, samples = 400, M = 6, C = C_E } = {}) {
  const { vectors } = nfeAtK(k, params, M, C)
  const c = vectors[band]
  const G = (2 * Math.PI) / params.a
  const psiAt = (x) => {
    let re = 0
    let im = 0
    for (let i = 0; i < c.length; i += 1) {
      const ph = (k + (i - M) * G) * x
      re += c[i] * Math.cos(ph)
      im += c[i] * Math.sin(ph)
    }
    return [re, im]
  }
  const re = []
  const prob = []
  for (let i = 0; i <= samples; i += 1) {
    const x = (cells * params.a * i) / samples
    const [r, m] = psiAt(x)
    re.push([x, r])
    prob.push([x, r * r + m * m])
  }
  return { re, prob, psiAt }
}

/** The ratio ψ(x + a)/ψ(x) as [re, im]; Bloch's theorem says e^(ika). */
export function blochRatio(k, params, x, opts = {}) {
  const { psiAt } = blochState(k, params, { ...opts, samples: 1 })
  const [ar, ai] = psiAt(x + params.a)
  const [br, bi] = psiAt(x)
  const d = br * br + bi * bi
  return [(ar * br + ai * bi) / d, (ai * br - ar * bi) / d]
}

export const NFE_DEFAULT = { U: 0.3, a: 0.5 }

// ── tight binding ──────────────────────────────────────────────────────────

/** E(k) = E0 − 2t cos(ka) for one orbital per atom. */
export const tbEnergy = (k, { E0 = 0, t, a }) => E0 - 2 * t * Math.cos(k * a)

/** Bandwidth 4t. */
export const tbBandwidth = (t) => 4 * t

/** Effective mass at the band bottom over m: ħ²/(2 t a² m) = C/(t a²). */
export const tbEffectiveMass = (t, a, C = C_E) => C / (t * a * a)

/**
 * Filling a tight-binding band with ν electrons per atom (0 ≤ ν ≤ 2): each k
 * state holds two (spin), so the filled states are |k| ≤ k_F = νπ/(2a) and
 * E_F = E0 − 2t cos(k_F a). ν = 2 fills the band.
 */
export function tbFilling(nu, { E0 = 0, t, a }) {
  const kF = (Math.min(Math.max(nu, 0), 2) * Math.PI) / (2 * a)
  return { kF, EF: E0 - 2 * t * Math.cos(kF * a), full: nu >= 2, empty: nu <= 0 }
}

/** Metal or insulator from electrons per atom, for one isolated band. */
export function tbVerdict(nu) {
  if (nu <= 0) return 'Empty band: insulator'
  if (nu >= 2) return 'Full band: insulator'
  return 'Partly filled band: metal'
}

export const TB_DEFAULT = { E0: 0, t: 1, a: 0.3 }

// ── band gaps and carriers ─────────────────────────────────────────────────

// Room temperature band gaps in eV (Kittel's table; flag for checking).
export const GAPS = {
  Ge: { name: 'Germanium', Eg: 0.66 },
  Si: { name: 'Silicon', Eg: 1.12 },
  GaAs: { name: 'Gallium arsenide', Eg: 1.42 },
  C: { name: 'Diamond', Eg: 5.5 },
}

/** kT in eV. */
export const kT = (T) => K_B_EV * T

/** The Boltzmann factor exp(−Eg/2kT) that sets the intrinsic carrier density. */
export const intrinsicFactor = (Eg, T) => Math.exp(-Eg / (2 * kT(T)))

/** n_i(T2)/n_i(T1) with the T^(3/2) prefactor: (T2/T1)^1.5 exp(−Eg/2k (1/T2 − 1/T1)). */
export const intrinsicRatio = (Eg, T1, T2) => (T2 / T1) ** 1.5 * Math.exp((-Eg / (2 * K_B_EV)) * (1 / T2 - 1 / T1))
