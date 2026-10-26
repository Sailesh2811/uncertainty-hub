// Entanglement-based key distribution for the entanglement_based_qkd chapter
// (E91 and Device Independence), its figures and its lab. Built on
// lib/quantum/bellInequality.js and densityMatrix.js with their conventions:
// Bloch angles in the x-z plane, in degrees (angle a is cos a · Z + sin a · X,
// so Z is 0° and X is 90°), A is the left tensor factor, and for Φ+ the
// correlator is E(a, b) = cos(a − b).
//
// What it computes:
//   * BBM92: Bob's conditional state after Alice measures her half, and the
//     sifted error Q = (1 − v)/2 of a Werner pair;
//   * the untrusted-source example (|00⟩ or |11⟩ at random);
//   * the CHSH monogamy bound S_AB² + S_AC² ≤ 8 (Toner and Verstraete 2006);
//   * the device-independent rate of Acín, Brunner, Gisin, Massar, Pironio and
//     Scarani (2007) against collective attacks,
//       r = 1 − h(Q) − h((1 + √((S/2)² − 1))/2),
//     and the BB84 rate 1 − 2h(Q) for comparison;
//   * the thresholds of both, for Werner noise and for lossy detectors (a
//     silent detector answers +1, the model of bellInequality.js);
//   * a seeded batch of E91 rounds, split into key and test rounds, with S
//     and Q estimated from the counts.

import {
  KETS, PAIRS, densityOf, kron, identity, matMul, partialTrace, binaryEntropy, matAdd, matScale,
  ketFromAngles,
} from './densityMatrix.js'
import {
  correlator, chsh, lossyCorrelator, lossyChsh, noisyBell, marginalA, marginalB, CHSH_ANGLES, TSIRELSON,
} from './bellInequality.js'

export { CHSH_ANGLES, TSIRELSON, noisyBell }

const DEG = Math.PI / 180

/** E91 settings: the key pair (both 0°) and the CHSH test angles. */
export const KEY_ANGLES = { a: 0, b: 0 }

/** The ket at Bloch angle θ (degrees) in the x-z plane, outcome +1 (x = 0) or −1 (x = 1). */
export function ketAt(angle, x = 0) {
  return ketFromAngles((angle + 180 * x) * DEG, 0)
}

/** The BB84 state for bit x in basis 'Z' (0°) or 'X' (90°). */
export const bb84Ket = (x, basis) => ketAt(basis === 'Z' ? 0 : 90, x)

/**
 * Alice measures her half of ρ along `angle` and gets outcome x (0 for +1, 1
 * for −1). Returns the probability p of that outcome and Bob's state after
 * it, Tr_A[(P ⊗ I) ρ (P ⊗ I)] / p.
 */
export function bobConditional(rho, angle, x) {
  const P = kron(densityOf(ketAt(angle, x)), identity(2))
  const post = matMul(matMul(P, rho), P)
  const unnorm = partialTrace(post, 'B')
  const p = unnorm[0][0][0] + unnorm[1][1][0]
  return { p, rho: matScale(unnorm, 1 / p) }
}

/** P(Bob's result differs from Alice's) when both measure along the same angle. */
export function siftedError(rho, angle = 0) {
  return Math.max(0, (1 - correlator(rho, angle, angle)) / 2)
}

/** Q = (1 − v)/2 for a Werner pair of visibility v in any matched basis. */
export const wernerQber = (v) => (1 - v) / 2

/** The untrusted-source example: |00⟩ or |11⟩, each with probability ½. */
export const CLASSICAL_SOURCE = matAdd(
  matScale(densityOf([[1, 0], [0, 0], [0, 0], [0, 0]]), 0.5),
  matScale(densityOf([[0, 0], [0, 0], [0, 0], [1, 0]]), 0.5),
)

/** The largest S_AC allowed by S_AB² + S_AC² ≤ 8 (Toner and Verstraete 2006). */
export const monogamyBound = (sAB) => Math.sqrt(Math.max(0, 8 - sAB * sAB))

/**
 * The fraction of the key Eve can learn is bounded through
 * h((1 + √((S/2)² − 1))/2); for S ≤ 2 the square root is 0 and the bound is
 * one bit (Eve may know everything).
 */
export function eveBound(S) {
  const s = Math.min(Math.abs(S), TSIRELSON)
  const root = Math.sqrt(Math.max(0, (s / 2) ** 2 - 1))
  return binaryEntropy((1 + root) / 2)
}

/** r = 1 − h(Q) − h((1 + √((S/2)² − 1))/2), unclamped (negative means no key). */
export const diRateRaw = (S, Q) => 1 - binaryEntropy(Q) - eveBound(S)
/** The device-independent key rate, never below 0. */
export const diRate = (S, Q) => Math.max(0, diRateRaw(S, Q))

/** BB84's Shor-Preskill rate 1 − 2h(Q), unclamped. */
export const bb84RateRaw = (Q) => 1 - 2 * binaryEntropy(Q)
export const bb84Rate = (Q) => Math.max(0, bb84RateRaw(Q))

/** Werner pair of visibility v: S = 2√2 v and Q = (1 − v)/2. */
export const wernerPoint = (v) => ({ v, S: TSIRELSON * v, Q: wernerQber(v) })

/** Bisection for the root of a function that is negative at lo and positive at hi. */
function bisect(f, lo, hi) {
  let a = lo
  let b = hi
  for (let i = 0; i < 80; i += 1) {
    const m = (a + b) / 2
    if (f(m) > 0) b = m
    else a = m
  }
  return (a + b) / 2
}

/** The visibility below which the DI rate is zero for Werner noise. */
export const DI_WERNER_V = bisect((v) => {
  const { S, Q } = wernerPoint(v)
  return diRateRaw(S, Q)
}, 1 / Math.SQRT2, 1)
/** The matching error rate, about 7.1%. */
export const DI_WERNER_Q = wernerQber(DI_WERNER_V)

/** BB84's threshold, where 1 − 2h(Q) = 0: about 11.0%. */
export const BB84_THRESHOLD_Q = bisect((q) => -bb84RateRaw(q), 0.01, 0.4999)

/**
 * S, Q and the DI rate for a Werner pair of visibility v whose detectors each
 * click with probability η, a silent detector answering +1. The key round is
 * Alice 0°, Bob 0°; S is measured at `angles`.
 */
export function lossyPoint(v, eta, angles = CHSH_ANGLES) {
  const rho = noisyBell(v)
  const S = lossyChsh(rho, angles, eta)
  const Q = Math.max(0, (1 - lossyCorrelator(rho, KEY_ANGLES.a, KEY_ANGLES.b, eta)) / 2)
  return { S, Q, rate: diRate(S, Q), raw: diRateRaw(S, Q) }
}

/** The detector efficiency below which the DI rate is zero for a perfect pair. */
export const DI_ETA_THRESHOLD = bisect((eta) => lossyPoint(1, eta).raw, 0.83, 1)

/**
 * Play `rounds` E91 rounds. Alice picks 0° or 90° with equal chance; Bob picks
 * his key setting 0° with probability `bobKey`, else 45° or −45° equally. A
 * round where both chose 0° is a key round; a round where Bob chose ±45° is a
 * test round; Alice 90° with Bob 0° is discarded. Outcomes follow
 * P(a, b) = (1 + a⟨A⟩ + b⟨B⟩ + ab E)/4, then a silent detector answers +1.
 * Returns the counts and the estimates of S and Q.
 */
export function playE91(rho, { angles = CHSH_ANGLES, eta = 1, rounds = 2000, bobKey = 1 / 3, rng = Math.random } = {}) {
  const tests = { '00': [0, 0], '01': [0, 0], '10': [0, 0], '11': [0, 0] } // [same, different]
  let key = 0
  let keyErrors = 0
  let discarded = 0
  const cache = new Map()
  for (let i = 0; i < rounds; i += 1) {
    const x = rng() < 0.5 ? 0 : 1
    const r = rng()
    const y = r < bobKey ? 'k' : (r < bobKey + (1 - bobKey) / 2 ? 0 : 1)
    const a = x === 0 ? angles.a0 : angles.a1
    const b = y === 'k' ? KEY_ANGLES.b : (y === 0 ? angles.b0 : angles.b1)
    const ck = `${a},${b}`
    if (!cache.has(ck)) cache.set(ck, [marginalA(rho, a), marginalB(rho, b), correlator(rho, a, b)])
    const [mA, mB, E] = cache.get(ck)
    const u = rng()
    let acc = 0
    let outA = 1
    let outB = 1
    for (const [oa, ob] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      acc += (1 + oa * mA + ob * mB + oa * ob * E) / 4
      if (u < acc) { outA = oa; outB = ob; break }
    }
    if (rng() >= eta) outA = 1
    if (rng() >= eta) outB = 1
    if (y === 'k') {
      if (x === 0 && a === KEY_ANGLES.a) {
        key += 1
        if (outA !== outB) keyErrors += 1
      } else discarded += 1
    } else {
      tests[`${x}${y}`][outA === outB ? 0 : 1] += 1
    }
  }
  const est = (k) => {
    const [s, d] = tests[k]
    return s + d ? (s - d) / (s + d) : 0
  }
  const S = est('00') + est('01') + est('10') - est('11')
  const Q = key ? keyErrors / key : 0
  const testCount = Object.values(tests).reduce((t, [s, d]) => t + s + d, 0)
  return { key, keyErrors, discarded, testCount, tests, S, Q, rate: diRate(S, Q) }
}

/** The exact (infinite-round) values the batch estimates. */
export function expectedE91(rho, angles = CHSH_ANGLES, eta = 1) {
  return {
    S: lossyChsh(rho, angles, eta),
    Q: Math.max(0, (1 - lossyCorrelator(rho, KEY_ANGLES.a, KEY_ANGLES.b, eta)) / 2),
  }
}

export { chsh, correlator, KETS, PAIRS }
