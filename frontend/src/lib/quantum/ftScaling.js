// The three scaling laws the Fault Tolerant Quantum Computing lab plots.
//
// Every formula is the chapter's own, imported from
// components/chapters/figures/faultTolerance.js so the lab and the chapter
// cannot disagree about a constant:
//
//   * Surface code: p_L = A (p / p_th)^((d + 1) / 2) per patch per cycle, with
//     A = 0.1 and p_th = 1e-2. This is the standard near-threshold heuristic,
//     not a decoder simulation, and the lab labels it so.
//   * Concatenated Steane code: p_(k+1) = p_k^2 / p_th, which unrolls to
//     p_th (p / p_th)^(2^k), with p_th = 1e-4 and 7^k qubits per logical qubit.
//   * 15-to-1 magic state distillation: p_out = 35 p_in^3, 15^r raw states
//     per output after r rounds, useless above p = 1 / sqrt(35).
//
// What this file adds is only the "smallest code that reaches a target"
// searches the lab needs, and a deterministic answer when none exists.

import {
  SURFACE_THRESHOLD,
  CONCAT_THRESHOLD,
  DISTILL_FIXED_POINT,
  patchErrorRate,
  patchQubits,
  concatLogicalRate,
  concatQubits,
  levelsNeeded,
  distillLadder,
  distillRoundsNeeded,
  DISTILL_INPUTS,
} from '../../components/chapters/figures/faultTolerance.js'

export {
  SURFACE_THRESHOLD,
  CONCAT_THRESHOLD,
  DISTILL_FIXED_POINT,
  DISTILL_INPUTS,
  patchErrorRate,
  patchQubits,
  concatLogicalRate,
  concatQubits,
  levelsNeeded,
  distillLadder,
  distillRoundsNeeded,
}

/** The prefactor A in the surface code heuristic, as faultTolerance.js uses it. */
export const SURFACE_PREFACTOR = 0.1

/** Distances the lab draws as bars. */
export const LAB_DISTANCES = [3, 5, 7, 9, 11, 13, 15]

/** Physical error rates the slider steps through. */
export const P_STEPS = [1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 3e-3, 5e-3, 7e-3, 1e-2, 1.5e-2, 2e-2]

/** Target logical error rates to aim the codes at. */
export const TARGETS = [1e-6, 1e-9, 1e-12, 1e-15]

/** Surface code logical error rate, capped at 1 so it stays a probability. */
export function surfaceRate(p, d) {
  return Math.min(1, patchErrorRate(p, d))
}

/** The whole row of distances at one physical error rate. */
export function surfaceLadder(p, distances = LAB_DISTANCES) {
  return distances.map((d) => ({ d, rate: surfaceRate(p, d), qubits: patchQubits(d) }))
}

/**
 * The smallest odd distance whose per-cycle logical error rate is at or
 * below `target`, or null when p is at or above threshold (where a bigger
 * patch only makes things worse) or no distance up to `maxD` reaches it.
 */
export function distanceForTarget(p, target, maxD = 201) {
  if (p >= SURFACE_THRESHOLD) return null
  for (let d = 3; d <= maxD; d += 2) {
    if (patchErrorRate(p, d) <= target) return d
  }
  return null
}

/** Concatenation levels 0..maxLevel, with the qubit bill. */
export function concatRows(p, maxLevel = 4) {
  const rows = []
  for (let k = 0; k <= maxLevel; k += 1) {
    rows.push({ level: k, rate: Math.min(1, concatLogicalRate(p, k)), qubits: concatQubits(k) })
  }
  return rows
}

/** Compact scientific notation for a rate, without a unicode minus. */
export function sci(x) {
  if (x === 0) return '0'
  if (x >= 1) return '1'
  if (x >= 0.01) return x.toFixed(3)
  const exp = Math.floor(Math.log10(x))
  const mant = x / 10 ** exp
  return `${mant.toFixed(1)}e${exp}`
}
