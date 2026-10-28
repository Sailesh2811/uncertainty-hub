// BB84 attacks and their price, for the BB84 chapter and its lab.
//
// lib/quantum/bb84.js is the protocol itself (prepare, measure, one qubit
// through the link, sifting and the sample check) and is shared with the BB84
// project, so it is imported here and never changed. This module adds the
// numbers the chapter argues with:
//
//   - the one-time pad, and what a reused key leaks;
//   - the spread of the sifted length, n/2 ± √n/2;
//   - intercept and resend as a probability tree, f/4;
//   - how many sampled bits catch an attack, (1 − f/4)^k;
//   - Eve measuring along any axis in the x-z plane (the intermediate, or
//     Breidbart, axis is the best guess and still leaves 25%);
//   - the optimal individual attack of Fuchs, Gisin, Griffiths, Niu and
//     Peres (1997), P_guess = 1/2 + √(D(1 − D)), and where Eve's information
//     equals Bob's, D = (1 − 1/√2)/2;
//   - the Shor and Preskill threshold, re-exported from bb84.js.
//
// Bloch angles here are in the x-z plane, measured from +z: |0⟩ is 0, |+⟩ is
// π/2, |1⟩ is π and |−⟩ is 3π/2. Measuring along an axis at angle θ gives the
// outcome "along θ" with probability cos²((α − θ)/2) for a state at α.

import {
  ABORT_QBER, binaryEntropy, secretFraction, predictedQber, probZero, prepare, BASES,
  runBB84, checkKey,
} from './bb84.js'
import { seededRng } from './tomography.js'

export { ABORT_QBER, binaryEntropy, secretFraction, predictedQber }

// ── one-time pad ────────────────────────────────────────────────────────────

/** Bitwise XOR of two equal-length bit arrays. */
export function xorBits(a, b) {
  if (a.length !== b.length) throw new Error('xorBits needs two strings of the same length')
  return a.map((x, i) => x ^ b[i])
}

/** '1011' to [1, 0, 1, 1]. */
export const bitsOf = (s) => [...s].map((c) => (c === '1' ? 1 : 0))
/** [1, 0, 1, 1] to '1011'. */
export const stringOf = (bits) => bits.join('')

// ── the four states ─────────────────────────────────────────────────────────

/** P(Bob reads Alice's bit) for a state prepared in one basis and read in another. */
export function readsBit(bit, prepBasis, measBasis) {
  const p0 = probZero(prepare(bit, prepBasis), measBasis)
  return bit ? 1 - p0 : p0
}

// ── sifting ─────────────────────────────────────────────────────────────────

/** Mean number of rounds kept after sifting: each basis guess matches with 1/2. */
export const siftedMean = (n) => n / 2
/** Standard deviation of the sifted length, √(n · ½ · ½) = √n/2. */
export const siftedSpread = (n) => Math.sqrt(n) / 2

// ── intercept and resend ────────────────────────────────────────────────────

/**
 * The probability tree for one sifted qubit when Eve intercepts a fraction f.
 * Leaves carry their probability and whether Bob's bit is wrong.
 */
export function interceptTree(f) {
  return [
    { path: 'Eve leaves it', p: 1 - f, error: false },
    { path: 'Eve, right basis', p: f / 2, error: false },
    { path: 'Eve, wrong basis, Bob right', p: f / 4, error: false },
    { path: 'Eve, wrong basis, Bob wrong', p: f / 4, error: true },
  ]
}

/** Error rate on the sifted key from intercept and resend on a fraction f. */
export const interceptError = (f) => interceptTree(f).filter((l) => l.error).reduce((s, l) => s + l.p, 0)

/** Eve's chance of guessing a sifted bit right after bases are announced. */
export const interceptGuess = (f) => (1 - f) * 0.5 + f * (0.5 * 1 + 0.5 * 0.5)

// ── the sample check ────────────────────────────────────────────────────────

/** Chance that k sampled sifted bits all agree although Eve attacked a fraction f. */
export const undetected = (f, k) => (1 - interceptError(f)) ** k

/** Smallest k with undetected(f, k) ≤ target. */
export function bitsToCatch(f, target) {
  const e = interceptError(f)
  if (e <= 0) return Infinity
  return Math.ceil(Math.log(target) / Math.log(1 - e) - 1e-12)
}

// ── Eve measuring along an axis ─────────────────────────────────────────────

const STATES = [
  { bit: 0, alpha: 0 }, // |0⟩
  { bit: 1, alpha: Math.PI }, // |1⟩
  { bit: 0, alpha: Math.PI / 2 }, // |+⟩
  { bit: 1, alpha: (3 * Math.PI) / 2 }, // |−⟩
]
const along = (alpha, axis) => Math.cos((alpha - axis) / 2) ** 2

/**
 * Eve measures every qubit along the Bloch axis θ in the x-z plane, reads the
 * outcome "along θ" as bit 0 and the other as bit 1, and resends the state
 * her outcome names. Returns her chance of guessing Alice's bit and the error
 * rate she leaves on the sifted key, each averaged over the four states.
 * θ = 0 is always Z; θ = π/4 is the intermediate (Breidbart) axis.
 */
export function axisAttack(theta) {
  let guess = 0
  let error = 0
  for (const { bit, alpha } of STATES) {
    const pPlus = along(alpha, theta)
    guess += (bit === 0 ? pPlus : 1 - pPlus) / 4
    // Bob measures in Alice's basis: wrong when he lands opposite α.
    const errPlus = 1 - along(theta, alpha)
    const errMinus = 1 - along(theta + Math.PI, alpha)
    error += (pPlus * errPlus + (1 - pPlus) * errMinus) / 4
  }
  return { guess, error }
}

/** The intermediate axis: guess cos²(π/8) ≈ 0.854, error still 1/4. */
export const BREIDBART = axisAttack(Math.PI / 4)

// ── the optimal individual attack ───────────────────────────────────────────

/**
 * Fuchs, Gisin, Griffiths, Niu and Peres (1997): the best guessing
 * probability any attack on single qubits can reach while leaving
 * disturbance D on the sifted key (0 ≤ D ≤ 1/2).
 */
export function optimalGuess(D) {
  const d = Math.min(Math.max(D, 0), 0.5)
  return 0.5 + Math.sqrt(d * (1 - d))
}

/** Eve's information per sifted bit, 1 − h(P_guess). */
export const eveInformation = (D) => 1 - binaryEntropy(optimalGuess(D))
/** Bob's information per sifted bit, 1 − h(D). */
export const bobInformation = (D) => 1 - binaryEntropy(D)

/** Where Eve's information equals Bob's. Found by bisection, not typed in. */
export const INFO_CROSSING = (() => {
  let lo = 0.001
  let hi = 0.5 - 1e-9
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (bobInformation(mid) > eveInformation(mid)) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
})()

// ── noise and the threshold ─────────────────────────────────────────────────

/**
 * The largest fraction Eve can intercept before the total error reaches the
 * abort threshold, given channel noise. Null when noise alone is over it.
 */
export function maxHiddenFraction(noise, threshold = ABORT_QBER) {
  if (predictedQber(0, noise) >= threshold) return null
  // Q = e + p − 2ep with e = f/4, so e = (Q − p)/(1 − 2p).
  const e = (threshold - noise) / (1 - 2 * noise)
  return Math.min(1, 4 * e)
}

export { BASES }

// ── one seeded run of the link, for the lab ─────────────────────────────────

/**
 * Send `rounds` qubits through bb84.js with Eve on a fraction f and channel
 * noise p, from a seeded generator, then sift and sample a fraction of the
 * sifted bits. The decision and the secret fraction follow from the sampled
 * error rate, the only one Alice and Bob can see.
 */
export function runLink({ rounds, f, noise, sample, seed }) {
  const records = runBB84(rounds, { intercept: f, noise }, seededRng(seed))
  return { records, ...summarise(records, sample) }
}

/** The check on records already sent: re-sampling needs no new run. */
export function summarise(records, sample) {
  const c = checkKey(records, sample)
  const abort = c.qber === null ? true : c.qber > ABORT_QBER
  return {
    ...c,
    abort,
    secret: abort ? 0 : secretFraction(c.qber),
    secretBits: abort ? 0 : Math.floor(c.kept * secretFraction(c.qber)),
  }
}
