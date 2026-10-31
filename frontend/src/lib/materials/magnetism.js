/**
 * Magnetism, magnetotransport, magneto-optics and the two-site Hubbard model,
 * for Correlated Systems and Magnetism (QTM 09).
 *
 * SI units throughout, energies in eV where a function says so. Follows
 * Blundell (Magnetism in Condensed Matter), Kittel (Introduction to Solid
 * State Physics: paramagnetism, ferromagnetic order, the Hall effect) and
 * Marder (Condensed Matter Physics, 2nd ed.: magnetism, correlated electrons).
 *
 * Plain JS with no imports, so the chapter, its figures, the lab and the
 * tests read one set of numbers.
 */

export const MU_B = 9.2740100783e-24 // Bohr magneton, J/T
export const K_B = 1.380649e-23 // J/K
export const E = 1.602176634e-19 // C
export const H_PLANCK = 6.62607015e-34 // J s
export const MU_0 = 1.25663706212e-6 // T m/A
export const MU_B_EV = MU_B / E // eV/T
export const KT_EV = (T) => (K_B * T) / E

/** Zeeman splitting of a g = 2, spin-1/2 moment: g μB B, in eV. */
export const zeemanSplitting = (B, g = 2) => g * MU_B_EV * B

/** The frequency of that splitting, in GHz. */
export const zeemanFrequency = (B, g = 2) => (g * MU_B * B) / H_PLANCK / 1e9

/** The ratio μB B / kT that decides how far a spin-1/2 moment lines up. */
export const curieX = (B, T) => (MU_B * B) / (K_B * T)

/** Spin-1/2 paramagnet: M/Ms = tanh(μB B / kT), the J = 1/2 Brillouin function. */
export const curieM = (B, T) => Math.tanh(curieX(B, T))

/** Curie susceptibility of spin-1/2, g = 2 moments at density n: μ0 n μB² / kT. */
export const curieChi = (n, T) => (MU_0 * n * MU_B ** 2) / (K_B * T)

/**
 * Pauli susceptibility of a free electron gas, μ0 μB² g(EF), with
 * g(EF) = 3n / (2 EF). EF in eV.
 */
export const pauliChi = (n, EF) => (MU_0 * MU_B ** 2 * 3 * n) / (2 * EF * E)

/** Pauli over Curie for the same electron density: (3/2) kT / EF. */
export const pauliOverCurie = (T, EF) => (1.5 * KT_EV(T)) / EF

/** Electron density of copper, per m³, and its Fermi energy, eV. */
export const CU = { n: 8.47e28, EF: 7.03 }

/**
 * Mean-field spin-1/2 ferromagnet. The reduced magnetisation m solves
 * m = tanh(μB B / kT + (Tc / T) m). Solved by bisection on the positive
 * branch (for B ≥ 0), so below Tc it returns the ordered solution.
 */
export function meanFieldM(T, Tc, B = 0) {
  if (T <= 0) return 1
  const h = curieX(B, T)
  const r = Tc / T
  const f = (m) => Math.tanh(h + r * m) - m
  // With no field and T ≥ Tc the only solution is m = 0.
  if (B === 0 && T >= Tc) return 0
  let lo = B === 0 ? 1e-12 : 0
  let hi = 1
  if (f(lo) < 0) return 0
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (f(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Iterate m ← tanh(r m) from m0 and return the sequence (for the figure). */
export function meanFieldIterates(T, Tc, m0 = 0.3, steps = 8) {
  const out = [m0]
  let m = m0
  for (let i = 0; i < steps; i += 1) {
    m = Math.tanh((Tc / T) * m)
    out.push(m)
  }
  return out
}

/** Curie-Weiss: above Tc the zero-field susceptibility is C / (T − Tc). */
export const curieWeissChi = (C, T, Tc) => C / (T - Tc)

/** Near Tc, mean field gives m ≈ √(3 (1 − T/Tc)). */
export const meanFieldNearTc = (T, Tc) => Math.sqrt(3 * (1 - T / Tc))

/** Curie temperatures, K (Kittel's table, quoted from memory). */
export const CURIE_T = {
  Fe: { name: 'Iron', Tc: 1043 },
  Co: { name: 'Cobalt', Tc: 1388 },
  Ni: { name: 'Nickel', Tc: 627 },
  Gd: { name: 'Gadolinium', Tc: 292 },
}

/** Iron: atoms per m³ and moment per atom in μB. */
export const IRON = { n: 8.49e28, moment: 2.22 }

/** Saturation magnetisation n μ μB, A/m; μ0 Ms in tesla. */
export const saturationM = (n, moment) => n * moment * MU_B

/** Hall coefficient of one carrier type: 1/(n q), sign from the carrier. */
export const hallCoefficient = (n, sign = -1) => sign / (n * E)

/** Hall voltage across a bar of thickness t: I B / (n e t), signed by carrier. */
export const hallVoltage = ({ I, B, n, t, sign = -1 }) => (sign * I * B) / (n * E * t)

/** The two Hall samples of the figure and the lab. */
export const HALL_SAMPLES = {
  cu: { label: 'Copper film', n: 8.47e28, t: 1e-4, I: 1, note: '0.1 mm thick, 1 A' },
  si: { label: 'Silicon plate', n: 1e22, t: 1e-6, I: 1e-3, note: '1 µm thick, 1 mA' },
}

/** Hall resistance of a sheet with density ns per m²: B / (ns e), in ohms. */
export const hallResistanceSheet = (B, ns) => B / (ns * E)

/** Density from a measured Hall voltage. */
export const densityFromHall = ({ I, B, V, t }) => (I * B) / (Math.abs(V) * E * t)

/**
 * Two-band Drude magnetotransport. Each band: density n (per m³), mobility mu
 * (m²/(V s)) and sign (+1 holes, −1 electrons). Adds the conductivity
 * tensors and inverts. Returns ρxx, ρxy and the magnetoresistance
 * (ρxx(B) − ρxx(0)) / ρxx(0).
 */
export function twoBand(bands, B) {
  let sxx = 0
  let sxy = 0
  for (const { n, mu, sign } of bands) {
    const s0 = n * E * mu
    const w = mu * B
    sxx += s0 / (1 + w * w)
    sxy += (sign * s0 * w) / (1 + w * w)
  }
  const d = sxx * sxx + sxy * sxy
  return { rxx: sxx / d, rxy: sxy / d }
}

export function magnetoresistance(bands, B) {
  return twoBand(bands, B).rxx / twoBand(bands, 0).rxx - 1
}

/** The two-band presets the lab offers. */
export const MR_PRESETS = {
  single: { label: 'One band', bands: [{ n: 1e24, mu: 1, sign: -1 }] },
  compensated: { label: 'Compensated', bands: [{ n: 1e24, mu: 1, sign: -1 }, { n: 1e24, mu: 1, sign: 1 }] },
  uneven: { label: 'Half as many holes', bands: [{ n: 1e24, mu: 1, sign: -1 }, { n: 0.5e24, mu: 1, sign: 1 }] },
}

/** Julliere's tunnelling magnetoresistance: 2 P1 P2 / (1 − P1 P2). */
export const julliereTMR = (P1, P2 = P1) => (2 * P1 * P2) / (1 - P1 * P2)

/** Faraday rotation θ = V B L, radians (V in rad/(T m)). */
export const faradayAngle = (V, B, L) => V * B * L

/** The length that turns light by 45°. */
export const isolatorLength = (V, B) => Math.PI / 4 / (Math.abs(V) * B)

/** Verdet constants of terbium gallium garnet, rad/(T m), magnitudes, from memory. */
export const VERDET = {
  tgg633: { label: 'TGG at 633 nm', V: 134 },
  tgg1064: { label: 'TGG at 1064 nm', V: 40 },
}

/**
 * An isolator built for 45° whose rotation is 45° + δ. Forward light through
 * the output polariser: cos² δ. Light coming back has turned 90° + 2δ, so the
 * input polariser passes sin²(2δ). Returns both and the isolation in dB.
 */
export function isolator(deltaDeg) {
  const d = (deltaDeg * Math.PI) / 180
  const forward = Math.cos(d) ** 2
  const back = Math.sin(2 * d) ** 2
  return { forward, back, isolationDb: back > 0 ? -10 * Math.log10(back) : Infinity }
}

/**
 * Kerr contrast with the analyser ε from extinction and a Kerr rotation ±θ
 * (magnetisation up and down): (I+ − I−)/(I+ + I−) =
 * sin 2ε sin 2θ / (1 − cos 2ε cos 2θ). Angles in degrees.
 */
export function kerrContrast(thetaDeg, epsDeg) {
  const t = (2 * thetaDeg * Math.PI) / 180
  const e = (2 * epsDeg * Math.PI) / 180
  return (Math.sin(e) * Math.sin(t)) / (1 - Math.cos(e) * Math.cos(t))
}

/**
 * Two electrons on two sites, hopping t and on-site repulsion U (eV). The
 * spin singlet sector mixes the covalent state (one electron per site) with
 * the ionic one (both on one site): H = [[0, −2t], [−2t, U]]. Returns the six
 * levels, the exchange J = E(triplet) − E(singlet), its large-U limit 4t²/U,
 * and the chance the ground state has both electrons on one site.
 */
export function hubbardDimer(t, U) {
  const root = Math.sqrt(U * U + 16 * t * t)
  const eS = (U - root) / 2
  const eHigh = (U + root) / 2
  const b = t === 0 ? 0 : -eS / (2 * t)
  return {
    levels: [
      { E: eS, label: 'singlet', degeneracy: 1 },
      { E: 0, label: 'triplet', degeneracy: 3 },
      { E: U, label: 'ionic', degeneracy: 1 },
      { E: eHigh, label: 'upper singlet', degeneracy: 1 },
    ],
    singlet: eS,
    J: -eS,
    Jlimit: t === 0 ? 0 : (4 * t * t) / U,
    double: (b * b) / (1 + b * b),
  }
}

/** Band picture against the Mott picture: bandwidth W = 2zt, gap about U − W. */
export const mottGap = (U, W) => Math.max(0, U - W)

/** Dipole energy scale of two Bohr magnetons r metres apart: μ0 μB² / (4π r³), in eV. */
export const dipoleEnergy = (r) => (MU_0 * MU_B ** 2) / (4 * Math.PI * r ** 3) / E

/** Mean-field exchange from a Curie temperature, spin 1/2: J = 4 k Tc / z, in eV. */
export const exchangeFromTc = (Tc, z) => (4 * KT_EV(Tc)) / z

/** Format a voltage in µV, mV or V with three significant figures and a real minus. */
export function volts(v) {
  const a = Math.abs(v)
  const [scale, unit] = a < 1e-3 ? [1e6, 'µV'] : a < 1 ? [1e3, 'mV'] : [1, 'V']
  const x = a * scale
  const d = x >= 100 ? 0 : x >= 10 ? 1 : x >= 1 ? 2 : 3
  return `${v < 0 ? '−' : ''}${x.toFixed(d)} ${unit}`
}
