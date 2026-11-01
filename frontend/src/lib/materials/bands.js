/**
 * Band Theory: the maths behind the first lesson of QTM 09, Introduction to
 * Quantum Materials (metals, semiconductors and insulators, carriers and
 * doping, the p-n junction, heterostructures and quantum wells, and the
 * semiconductor devices quantum labs use).
 *
 * Units follow semiconductor practice: energies in eV, carrier densities per
 * cm³, lengths in nm or µm as each function says, temperatures in kelvin.
 * For band curvature and wells, C = ħ²/2m in eV nm² (C_E from
 * lib/qm/potentials1d.js, about 0.0381 for a free electron), so a band with
 * effective mass m* has E = (C_E/m*) k².
 *
 * Material numbers are 300 K textbook values (Sze and Ng, Physics of
 * Semiconductor Devices, 3rd ed., Appendix; Varshni coefficients as quoted
 * there). They are flagged for checking in the chapter's report. Effective
 * masses are held fixed with temperature, a simplification the chapter
 * states.
 *
 * Every number the chapter, the figures and BandStructureLab quote comes from
 * here; BandTheoryChapter.test.jsx and BandStructureLab.test.jsx pin them.
 */
import { C_E, finiteWellStates } from '../qm/potentials1d.js'

export { C_E }

// ── constants (CODATA 2018) ────────────────────────────────────────────────
export const Q = 1.602176634e-19 // C
export const M_E = 9.1093837015e-31 // kg
export const H = 6.62607015e-34 // J s
export const K_B = 1.380649e-23 // J/K
export const K_B_EV = K_B / Q // eV/K
export const EPS0 = 8.8541878128e-12 // F/m
/** hc in eV nm, so a photon of energy E eV has wavelength HC_EV_NM/E nm. */
export const HC_EV_NM = 1239.84198

/** kT in eV. */
export const kT = (T) => K_B_EV * T

// ── materials ──────────────────────────────────────────────────────────────

/**
 * Eg0, alpha, beta: the Varshni fit Eg(T) = Eg0 − αT²/(T + β).
 * me, mh: density-of-states effective masses in units of the free mass.
 * eps: relative permittivity. Ed: donor ionisation energy (P in Si, As in Ge,
 * Si in GaAs), eV.
 */
export const MATERIALS = {
  Si: { name: 'Silicon', Eg0: 1.17, alpha: 4.73e-4, beta: 636, me: 1.08, mh: 0.81, eps: 11.9, Ed: 0.045 },
  Ge: { name: 'Germanium', Eg0: 0.7437, alpha: 4.774e-4, beta: 235, me: 0.56, mh: 0.29, eps: 16.0, Ed: 0.0127 },
  GaAs: { name: 'Gallium arsenide', Eg0: 1.519, alpha: 5.405e-4, beta: 204, me: 0.067, mh: 0.47, eps: 12.9, Ed: 0.0058 },
}

/** Band gap in eV at temperature T (Varshni). */
export function bandGap(mat, T) {
  const m = MATERIALS[mat]
  return m.Eg0 - (m.alpha * T * T) / (T + m.beta)
}

// ── effective mass ─────────────────────────────────────────────────────────

/** Energy in eV above a band edge for wavevector k (per nm) and mass ratio m. */
export const parabolicEnergy = (k, m) => (C_E / m) * k * k

/**
 * Effective mass in free-electron masses from a band E(k) by curvature,
 * m* = ħ²/(d²E/dk²), using a centred second difference at k (per nm).
 */
export function curvatureMass(E, k, h = 1e-3) {
  const d2 = (E(k + h) - 2 * E(k) + E(k - h)) / (h * h)
  return (2 * C_E) / d2
}

// ── intrinsic carriers ─────────────────────────────────────────────────────

/** Effective density of states 2(2π m kT/h²)^(3/2), per cm³, for mass ratio m. */
export function effectiveDos(m, T) {
  return 2 * ((2 * Math.PI * m * M_E * K_B * T) / (H * H)) ** 1.5 / 1e6
}

/** Nc and Nv per cm³. */
export function bandDos(mat, T) {
  const { me, mh } = MATERIALS[mat]
  return { Nc: effectiveDos(me, T), Nv: effectiveDos(mh, T) }
}

/** Intrinsic carrier density ni = √(Nc Nv) exp(−Eg/2kT), per cm³. */
export function intrinsicDensity(mat, T) {
  const { Nc, Nv } = bandDos(mat, T)
  return Math.sqrt(Nc * Nv) * Math.exp(-bandGap(mat, T) / (2 * kT(T)))
}

/** Intrinsic level above midgap, (3/4) kT ln(mh/me), eV. */
export function intrinsicOffset(mat, T) {
  const { me, mh } = MATERIALS[mat]
  return 0.75 * kT(T) * Math.log(mh / me)
}

// ── doping and the Fermi level ─────────────────────────────────────────────

/**
 * Solve charge neutrality p + Nd⁺ = n + Na⁻ for the Fermi level, with Boltzmann
 * statistics for the bands and a donor (or acceptor) level Ed below Ec (above
 * Ev) whose ionised fraction is 1/(1 + 2 exp((EF − Ed)/kT)) (degeneracy 2;
 * acceptors use 4). Energies are measured from the valence band top, Ev = 0.
 *
 * Returns EF and Ec − EF in eV, n and p per cm³, the ionised fraction of
 * the majority dopant, and EF − Ei.
 */
export function fermiLevel(mat, T, { Nd = 0, Na = 0 } = {}) {
  const Eg = bandGap(mat, T)
  const { Nc, Nv } = bandDos(mat, T)
  const kt = kT(T)
  const Ei = Eg / 2 + intrinsicOffset(mat, T)
  if (!Nd && !Na) {
    // Pure crystal: EF is Ei exactly. Solved directly, because at a few
    // kelvin n and p both underflow to zero and leave nothing to bisect on.
    const ni = intrinsicDensity(mat, T)
    return { EF: Ei, Eg, belowEc: Eg - Ei, n: ni, p: ni, ionised: 1, fromEi: 0 }
  }
  const Ed = Eg - MATERIALS[mat].Ed
  const Ea = MATERIALS[mat].Ed // a shallow acceptor taken as deep as the donor, a stated simplification
  const parts = (EF) => {
    const n = Nc * Math.exp(-(Eg - EF) / kt)
    const p = Nv * Math.exp(-EF / kt)
    const NdPlus = Nd / (1 + 2 * Math.exp((EF - Ed) / kt))
    const NaMinus = Na / (1 + 4 * Math.exp((Ea - EF) / kt))
    return { n, p, NdPlus, NaMinus }
  }
  // Net positive charge falls as EF rises, so bisect on its sign in log form.
  const net = (EF) => {
    const { n, p, NdPlus, NaMinus } = parts(EF)
    return Math.log(p + NdPlus + 1e-300) - Math.log(n + NaMinus + 1e-300)
  }
  let lo = -0.5
  let hi = Eg + 0.5
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (net(mid) > 0) lo = mid
    else hi = mid
  }
  const EF = (lo + hi) / 2
  const { n, p, NdPlus, NaMinus } = parts(EF)
  return {
    EF,
    Eg,
    belowEc: Eg - EF,
    n,
    p,
    ionised: Nd > 0 ? NdPlus / Nd : Na > 0 ? NaMinus / Na : 1,
    fromEi: EF - Ei,
  }
}

// ── the p-n junction ───────────────────────────────────────────────────────

/**
 * An abrupt p-n junction with full ionisation (Na on the p side, Nd on the n
 * side, per cm³) at temperature T and forward bias V (volts, negative for
 * reverse). Returns the built-in potential (V), depletion width W and its
 * two sides xn, xp (µm), and the peak field (kV/cm).
 */
export function pnJunction(mat, T, { Na, Nd, V = 0 }) {
  const ni = intrinsicDensity(mat, T)
  const Vbi = (kT(T)) * Math.log((Na * Nd) / (ni * ni))
  const eps = MATERIALS[mat].eps * EPS0
  const NaM = Na * 1e6
  const NdM = Nd * 1e6
  const drop = Math.max(Vbi - V, 0)
  const W = Math.sqrt(((2 * eps * drop) / Q) * ((NaM + NdM) / (NaM * NdM)))
  const xn = (W * NaM) / (NaM + NdM)
  const xp = (W * NdM) / (NaM + NdM)
  const Emax = (Q * NdM * xn) / eps
  return { Vbi, W: W * 1e6, xn: xn * 1e6, xp: xp * 1e6, Emax: Emax / 1e5, ni, drop }
}

/**
 * The band diagram of the same junction: Ec(x) and Ev(x) in eV with the p
 * side's valence band edge far from the junction at 0, for x in µm (p side
 * negative). In the depletion region the potential is two parabolas, sharing
 * the drop in the ratio xp : xn. Also returns the Fermi levels far from the
 * junction on each side, which differ by the applied bias V.
 */
export function pnBands(mat, T, opts) {
  const j = pnJunction(mat, T, opts)
  const Eg = bandGap(mat, T)
  const { Nc, Nv } = bandDos(mat, T)
  const Vp = j.W > 0 ? (j.drop * j.xp) / j.W : 0
  const Vn = j.drop - Vp
  const phi = (x) => {
    if (x <= -j.xp) return 0
    if (x <= 0) return Vp * ((x + j.xp) / j.xp) ** 2
    if (x < j.xn) return j.drop - Vn * ((j.xn - x) / j.xn) ** 2
    return j.drop
  }
  const Ec = (x) => Eg - phi(x)
  const Ev = (x) => -phi(x)
  const EFp = kT(T) * Math.log(Nv / opts.Na)
  const EFn = Eg - j.drop - kT(T) * Math.log(Nc / opts.Nd)
  return { ...j, Ec, Ev, EFp, EFn, Eg }
}

// ── heterostructures and quantum wells ─────────────────────────────────────

/** Gap of AlxGa(1−x)As at 300 K for x below 0.45, eV (direct gap fit). */
export const algaasGap = (x) => 1.424 + 1.247 * x

/** Share of the gap difference that falls in the conduction band. */
export const CB_SHARE = 0.65

/** Conduction and valence band offsets of a GaAs well in AlxGa(1−x)As, eV. */
export function bandOffsets(x) {
  const dEg = algaasGap(x) - 1.424
  return { dEg, dEc: CB_SHARE * dEg, dEv: (1 - CB_SHARE) * dEg }
}

/** GaAs conduction band mass, used in the well and (a simplification) the barrier. */
export const M_WELL = MATERIALS.GaAs.me

/** Levels of an infinite well of width L nm for mass ratio m, eV. */
export const infiniteWellLevel = (n, L, m = M_WELL) => (n * n * Math.PI * Math.PI * C_E) / (m * L * L)

/**
 * Electron levels of a GaAs well L nm wide between AlxGa(1−x)As barriers,
 * measured up from the GaAs conduction band edge, eV.
 */
export function quantumWell(L, x, m = M_WELL) {
  const { dEc } = bandOffsets(x)
  const states = finiteWellStates(dEc, L / 2, C_E / m)
  return { depth: dEc, levels: states.map((s) => s.E), states }
}

// ── devices ────────────────────────────────────────────────────────────────

/** Longest wavelength a detector of gap Eg can absorb, nm. */
export const cutoffWavelength = (Eg) => HC_EV_NM / Eg

/** Detector materials and their 300 K gaps, eV. InGaAs is In0.53Ga0.47As. */
export const DETECTORS = {
  Si: { name: 'Silicon', Eg: 1.12 },
  GaAs: { name: 'Gallium arsenide', Eg: 1.42 },
  InGaAs: { name: 'Indium gallium arsenide', Eg: 0.75 },
  Ge: { name: 'Germanium', Eg: 0.66 },
}

/**
 * Charging energy e²/C of a disc-shaped dot of radius r (nm) in a medium of
 * relative permittivity eps, with the self-capacitance of a disc, C = 8 ε r.
 * Returns meV.
 */
export function chargingEnergy(r, eps) {
  const C = 8 * eps * EPS0 * r * 1e-9
  return (Q / C) * 1e3
}
