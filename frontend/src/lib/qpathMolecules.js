// The numbers behind the Q-Path track "Molecules and drugs", kept apart
// from the widgets so a test can hold them.
//
// Every chemistry number comes from lib/quantum/h2Vqe.js (the H2 molecule
// in a minimal basis, integrals evaluated at whatever bond length is asked
// for) and every machine-size number from lib/quantum/ftScaling.js (the
// surface code heuristic). This module only turns those into the shapes
// the chapters draw: a pair of bars on the half circle, a dial whose angle
// is half the ansatz angle, a bond curve with the binding taken from it,
// the Boltzmann fold factor, and a qubit bill for a given code distance.
//
// The pair state. After the symmetry reduction H2 is one qubit: |0> is the
// pair of electrons in the low (bonding) orbital and |1> the pair in the
// high one. The track draws it as two orbital qubits instead, one per
// orbital, "on" for a pair in it, so pattern 10 is the pair in the low
// orbital and 01 the pair in the high one, and 00 and 11 never appear
// (they are not two-electron states). The ansatz RY(theta)|0> has
// amplitudes cos(theta/2) and sin(theta/2), so a dial at phi degrees is
// the ansatz at theta = 2 phi, and the unit 1 half circle (phi in (-90, 90])
// covers every state once.

import {
  CHEMICAL_ACCURACY,
  dissociation,
  energyAt,
  h2Terms,
  noisyEnergy,
  optimalTheta,
  paulis,
} from './quantum/h2Vqe'
import { distanceForTarget, patchQubits } from './quantum/ftScaling'

export { CHEMICAL_ACCURACY, h2Terms, noisyEnergy }

const RAD = Math.PI / 180

/** kT at room temperature (298 K) in hartree: 0.593 kcal/mol. */
export const KT_ROOM = 9.44e-4

/** One hartree in kcal/mol. */
export const KCAL_PER_HARTREE = 627.509

/** The bond length the chapters pin their H2 numbers at, in angstrom. */
export const H2_BOND = 0.735

/** The measured H2 bond length, in angstrom, for the caption. */
export const H2_BOND_MEASURED = 0.741

export const kcal = (hartree) => hartree * KCAL_PER_HARTREE
export const mHa = (hartree) => hartree * 1000

/** The two orbital qubits as four real bars in qpathTwoQubits order: 00, 01, 10, 11. */
export function pairState(phi) {
  return [0, Math.sin(phi * RAD), Math.cos(phi * RAD), 0]
}

/** The energy of the pair state at dial angle phi (degrees). */
export function dialEnergy(terms, phi) {
  return energyAt(terms, 2 * phi * RAD)
}

/** The dial angle, in degrees, that reaches the exact ground state. */
export function groundPhi(terms) {
  return (optimalTheta(terms) / 2) / RAD
}

/** Every whole-degree dial setting whose energy is within chemical accuracy of exact. */
export function chemicalWindow(terms, from = -89, to = 90) {
  const out = []
  for (let phi = from; phi <= to; phi++) {
    if (dialEnergy(terms, phi) - terms.exact <= CHEMICAL_ACCURACY) out.push(phi)
  }
  return out
}

/** The energy from the two measured averages: gI + gZ <Z> + gX <X>. */
export function energyFromAverages(terms, z, x) {
  return terms.gI + terms.gZ * z + terms.gX * x
}

/**
 * The two averages a machine reads for the dial at phi: `shots` copies asked
 * up or down (the Z question) and `shots` asked front or back (the X
 * question), each answer +1 or -1, averaged. Returns the counts too so the
 * chapter can draw them as measured answers.
 */
export function sampleAverages(phi, shots, random = Math.random) {
  const { z, x } = paulis(2 * phi * RAD)
  const ask = (mean) => {
    const p = (1 + mean) / 2
    let plus = 0
    for (let i = 0; i < shots; i++) if (random() < p) plus++
    return { plus, minus: shots - plus, average: (2 * plus) / shots - 1 }
  }
  return { z: ask(z), x: ask(x) }
}

/** The bond curve from 0.3 to 2.5 angstrom, with the binding measured from the far end. */
export function bondCurve(from = 0.3, to = 2.5, step = 0.05) {
  const rows = dissociation(from, to, step)
  const apart = rows.at(-1).exact
  return rows.map((r) => ({ ...r, binding: r.exact - apart }))
}

/** The row of the curve nearest a bond length. */
export function curveAt(curve, R) {
  return curve.reduce((best, r) => (Math.abs(r.R - R) < Math.abs(best.R - R) ? r : best))
}

/** The row with the lowest exact energy. */
export function curveMinimum(curve) {
  return curve.reduce((best, r) => (r.exact < best.exact ? r : best))
}

/** How many times more often the lower of two states is found, for a gap in hartree. */
export function foldFactor(dHa) {
  return Math.exp(dHa / KT_ROOM)
}

/** The same for a gap in kcal/mol. */
export function foldFactorKcal(dKcal) {
  return foldFactor(dKcal / KCAL_PER_HARTREE)
}

/** The pattern count of n orbitals: one qubit per orbital, so 2^n. */
export function patternCount(n) {
  return 2 ** n
}

/** Orbital counts the chapters mark on their sliders. */
export const MOLECULES = [
  { key: 'h2', label: 'Hydrogen', orbitals: 2 },
  { key: 'water', label: 'Water', orbitals: 7 },
  { key: 'benzene', label: 'Benzene', orbitals: 36 },
  { key: 'femoco', label: 'FeMoco', orbitals: 54 },
]

/* ── The machine ───────────────────────────────────────────── */

/**
 * The published resource estimates the last chapter compares, as orders
 * of magnitude. `orbitals` are spatial orbitals (two qubits each).
 */
export const ESTIMATES = {
  /** Reiher, Wiebe, Svore, Wecker and Troyer, PNAS 2017: the FeMoco active space of 54 orbitals. */
  reiher2017: { orbitals: 54, gates: 1e14, physical: 1e7 },
  /** Lee, Berry, Gidney, Motta, McClean and Babbush, PRX Quantum 2021: a 76-orbital FeMoco active space. */
  lee2021: { orbitals: 76, logical: 2196, gates: 1e10 },
  /** Chips of 2023 to 2025: a hundred to a thousand physical qubits. */
  today: { physical: 1000, distance: 7 },
}

/** The workspace the 2021 plan needs beyond its molecule register. */
export const WORKSPACE_2021 = ESTIMATES.lee2021.logical - 2 * ESTIMATES.lee2021.orbitals

/** Logical qubits for n orbitals: two per orbital, plus the workspace. */
export function logicalQubits(orbitals, workspace = WORKSPACE_2021) {
  return { register: 2 * orbitals, workspace, total: 2 * orbitals + workspace }
}

/** The physical qubit bill for `logical` qubits at physical error p and a per-cycle target. */
export function machineBill(logical, p, target) {
  const d = distanceForTarget(p, target)
  if (d === null) return { d: null, each: null, total: null }
  const each = patchQubits(d)
  return { d, each, total: logical * each }
}

/** The chance that `gates` gates all go right when each fails with chance p. */
export function cleanRun(p, gates) {
  return (1 - p) ** gates
}

/** The gate count at which a clean run is a coin toss. */
export function halfLifeGates(p) {
  return Math.log(0.5) / Math.log(1 - p)
}

/** How long `gates` gates take at `seconds` each, in seconds. */
export function runSeconds(gates, seconds = 1e-6) {
  return gates * seconds
}

/** A duration in seconds said in the nearest plain unit. */
export function sayDuration(seconds) {
  if (seconds < 60) {
    const s = Math.round(seconds)
    return `${s} second${s === 1 ? '' : 's'}`
  }
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`
  if (seconds < 86400) return `${(seconds / 3600).toFixed(1)} hours`
  if (seconds < 365.25 * 86400) return `${Math.round(seconds / 86400)} days`
  return `${(seconds / (365.25 * 86400)).toFixed(1)} years`
}

/** A count said as a short number: 1,058 or 2.1 million. */
export function sayCount(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} billion`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million`
  return n.toLocaleString('en-GB')
}
