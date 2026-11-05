// A toy repeater chain for the Quantum Networking lab.
//
// The chapter (components/chapters/QuantumNetworkingChapter.jsx) teaches two
// budgets and this module is those two budgets put on one set of controls:
//
//   * Rate. Cutting the link into N segments shortens each segment's fibre,
//     so each one is heralded far more often. The rate model is the chapter's
//     own `repeaterRate` (wait for the slowest segment, H_N / p rounds, then
//     N - 1 swaps that each succeed with probability p_swap). Nothing here
//     re-derives it.
//   * Fidelity. Every pair is a Werner state of fidelity F. A pair held in a
//     memory relaxes towards F = 1/4 with the memory's coherence time, and a
//     swap combines two pairs as F1 F2 + (1 - F1)(1 - F2) / 3, which is below
//     both inputs. So fidelity FALLS at every swap; the previous lab added a
//     "repeater gain" that made it rise, the opposite of the chapter. The one
//     honest way a repeater can raise end to end fidelity here is through the
//     memory: shorter segments mean a shorter wait, so each link decoheres
//     less. With a long memory that effect is small and the swaps dominate,
//     which the tests pin.
//
// What the model ignores, and the UI says so: purification (which buys
// fidelity back at two pairs a round, and only above F = 1/2), multiplexing
// (many memories per node attempting in parallel), the classical latency of
// the swap outcome itself, and detector dark counts on the segments.
//
// Plain voice: strings here reach the page, so no em dashes.

import {
  repeaterRate,
  harmonic,
  swapFidelity,
  keyFraction,
  plobBound,
  transmission,
  SOURCE_RATE,
  PURIFY_THRESHOLD,
  CLASSICAL_TELEPORT_BOUND,
  QBER_LIMIT,
} from '../../components/chapters/figures/quantumNetworking.js'

export { PURIFY_THRESHOLD, CLASSICAL_TELEPORT_BOUND, QBER_LIMIT }

/** Memory coherence times the slider steps through, in milliseconds. */
export const MEMORY_STEPS_MS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]

/**
 * A Werner pair stored for `seconds` in a memory with coherence time `T`.
 * Depolarising noise pulls it towards the fully mixed value F = 1/4.
 */
export function wernerDecay(f, seconds, T) {
  if (!(T > 0)) return 0.25
  return 0.25 + (f - 0.25) * Math.exp(-seconds / T)
}

/**
 * Fidelity along the chain, swap by swap.
 *
 * Starts with one segment's pair and swaps in the next segment's pair N - 1
 * times. For Werner states the order of swaps does not matter (the Werner
 * parameter (4F - 1) / 3 just multiplies), so this sequential trace ends at
 * the same number as the chapter's balanced tree `chainFidelity`.
 */
export function swapTrace(linkFidelity, segments) {
  const trace = [linkFidelity]
  let f = linkFidelity
  for (let i = 1; i < segments; i += 1) {
    f = swapFidelity(f, linkFidelity)
    trace.push(f)
  }
  return trace
}

/**
 * Quantum bit error rate of a Werner pair measured in a shared basis.
 * The noise part, weight 1 - p with p = (4F - 1) / 3, gives a random result,
 * so the error rate is (1 - p) / 2 = 2 (1 - F) / 3.
 */
export function qberFromFidelity(f) {
  return Math.min(0.5, Math.max(0, (2 * (1 - f)) / 3))
}

/**
 * The whole chain at one setting.
 *
 * `waitSeconds` is how long a finished segment's pair sits in memory while
 * the slowest segment is still trying: the expected time for the last of N
 * segments, H_N / p attempt rounds, minus the expected time for the first,
 * about 1 / (N p). With no repeater there is no memory and no wait.
 */
export function repeaterChain({
  km,
  repeaters,
  dbPerKm = 0.2,
  swapP = 0.5,
  f0 = 0.98,
  memoryMs = 100,
}) {
  const segments = repeaters + 1
  const r = repeaterRate(km, segments, { dbPerKm, swapP })
  const waitSeconds = segments === 1
    ? 0
    : ((harmonic(segments) - 1 / segments) / r.pSegment) * r.attemptSeconds
  const linkFidelity = wernerDecay(f0, waitSeconds, memoryMs / 1000)
  const trace = swapTrace(linkFidelity, segments)
  const fidelity = trace[trace.length - 1]
  const qber = qberFromFidelity(fidelity)
  const fraction = keyFraction(qber)
  // Half of the measured pairs survive basis sifting, as in the chapter.
  const keyRate = r.rate * 0.5 * fraction
  const eta = transmission(km, dbPerKm)
  const repeaterless = SOURCE_RATE * plobBound(eta)
  return {
    segments,
    segmentKm: r.segmentKm,
    segmentLossDb: r.segmentKm * dbPerKm,
    pSegment: r.pSegment,
    pairRate: r.rate,
    waitSeconds,
    linkFidelity,
    trace,
    fidelity,
    qber,
    fraction,
    keyRate,
    repeaterless,
    beatsBound: keyRate > repeaterless,
    // Judged on the teleported state, (2F + 1)/3 against the classical 2/3,
    // not on the pair: a Werner pair is worth teleporting through above F = 1/2.
    usable: (2 * fidelity + 1) / 3 > CLASSICAL_TELEPORT_BOUND,
    repairable: fidelity > PURIFY_THRESHOLD,
    secure: qber < QBER_LIMIT,
  }
}
