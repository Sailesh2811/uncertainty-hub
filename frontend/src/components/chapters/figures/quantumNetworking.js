/**
 * The research chapter "Quantum Networking": its arithmetic.
 *
 * The teleportation chapter already built the machinery this one needs. It
 * showed how to move a state you cannot look at, and its part on entanglement
 * swapping showed how teleporting half of a pair makes two strangers
 * entangled. What it did not do, because it was a chapter about a protocol
 * rather than about a network, was ask what any of it costs over a real
 * distance.
 *
 * That is this module. Everything here follows from one fact the teleportation
 * chapter established and then set aside: you cannot copy a qubit, so you
 * cannot amplify a weak signal. A classical repeater reads a fading pulse and
 * sends out a fresh strong one. No-cloning forbids the reading step, and
 * without it the loss in an optical fibre is exponential in distance with
 * nothing to interrupt it.
 *
 * What each section computes:
 *
 *  - Fibre attenuation is Beer's law with the standard telecom figure of
 *    0.2 dB/km, and the detector dark count rate gives the signal a floor to
 *    fall through. The distance where those two cross is computed, not quoted,
 *    and it lands where the experimental records for repeaterless links sit.
 *  - The repeater rate uses the standard memory-based model: split the link,
 *    herald each segment separately, and wait for the slowest. The waiting
 *    factor is the harmonic number, which is where the polynomial rather than
 *    exponential scaling comes from.
 *  - Fidelity uses Werner states throughout, so swapping and purification are
 *    both closed forms with fixed points that can be checked: swapping two
 *    perfect pairs gives a perfect pair, and purification has its threshold at
 *    exactly F = 1/2.
 *  - The key rate is the one-way BB84 bound 1 - 2h(Q), with the quantum bit
 *    error rate built from optical misalignment and dark counts rather than
 *    assumed. Its ceiling is the repeaterless bound, which is what ties the
 *    application back to the repeater.
 *
 * Voice note: strings in this file reach the page, so they follow the
 * chapter's plain-voice rule and contain no em dashes.
 */

/* -- Part 1: the channel ------------------------------------ */

/** Standard telecom fibre at 1550 nm, in decibels of loss per kilometre. */
export const FIBRE_DB_PER_KM = 0.2

/** Attenuation choices worth comparing, all in dB/km. */
export const CHANNEL_OPTIONS = [
  { id: 'telecom', label: 'Telecom fibre, 1550 nm', db: 0.2, note: 'Standard silica fibre, and the wavelength the whole industry is built around.' },
  { id: 'oband', label: 'Fibre at 1310 nm', db: 0.35, note: 'Where many quantum emitters actually emit, which is why frequency conversion is a subfield.' },
  { id: 'ultralow', label: 'Ultra-low-loss fibre', db: 0.14, note: 'The best fibre ever drawn. Note how little it moves the answer: the problem is the exponent, not the constant.' },
]

/** Signal speed in fibre, about two thirds of c, in metres per second. */
export const FIBRE_C = 2.0e8

/**
 * Transmission through L kilometres of fibre.
 *
 * Loss in decibels is linear in distance, and decibels are logarithmic, so the
 * surviving fraction is exponential in distance. That one line is the entire
 * problem the rest of the chapter is solving.
 */
export function transmission(km, dbPerKm = FIBRE_DB_PER_KM) {
  return 10 ** (-(dbPerKm * km) / 10)
}

/** A bright source and a good detector, as the constants they are. */
export const SOURCE_RATE = 1e10 // pairs per second, a 10 GHz source
export const DARK_RATE = 100 // detector dark counts per second

/**
 * What arrives, and what the detector was going to report anyway.
 *
 * A photon detector clicks occasionally with nothing in front of it. Once the
 * signal rate falls below that dark rate the clicks are mostly noise, and no
 * amount of running for longer recovers the signal, because the noise
 * accumulates just as fast.
 */
export function linkRates(km, dbPerKm = FIBRE_DB_PER_KM, source = SOURCE_RATE) {
  const eta = transmission(km, dbPerKm)
  const signal = source * eta
  return { eta, signal, dark: DARK_RATE, usable: signal > DARK_RATE }
}

/**
 * The distance at which the signal rate falls to the dark count rate.
 *
 * Solved rather than searched: source * 10^(-dL/10) = dark gives
 * L = 10 log10(source / dark) / d.
 */
export function darkCountWall(dbPerKm = FIBRE_DB_PER_KM, source = SOURCE_RATE, dark = DARK_RATE) {
  return (10 * Math.log10(source / dark)) / dbPerKm
}

/** Seconds to wait for one photon at a given distance. */
export function secondsPerPhoton(km, dbPerKm = FIBRE_DB_PER_KM, source = SOURCE_RATE) {
  return 1 / (source * transmission(km, dbPerKm))
}

/* -- Part 2: cutting the link up ---------------------------- */

/**
 * The Nth harmonic number, which is the price of waiting for the slowest.
 *
 * A repeater node cannot swap until both of its segments are holding a pair,
 * and each segment succeeds independently with some small probability per
 * attempt. The expected number of attempt rounds before all N segments have
 * succeeded at least once is the expectation of the maximum of N geometric
 * variables, which for small success probability is H_N / p.
 *
 * That approximation is the honest one to use here: the exact expression is an
 * alternating binomial sum that loses all its precision by N = 20, and the
 * regime this chapter cares about has p far below 1 in every case.
 */
export function harmonic(n) {
  let sum = 0
  for (let k = 1; k <= n; k += 1) sum += 1 / k
  return sum
}

/** Swapping success probabilities worth comparing. */
export const SWAP_OPTIONS = [
  { id: 'ideal', label: 'Deterministic swap', p: 1, note: 'What a matter qubit with a deterministic Bell measurement would give. Nothing built today does this at scale.' },
  { id: 'linear', label: 'Linear optics, p = 0.5', p: 0.5, note: 'A Bell measurement with beam splitters and detectors can only ever identify two of the four outcomes, so it succeeds half the time at best.' },
  { id: 'lossy', label: 'With component losses, p = 0.25', p: 0.25, note: 'The same measurement once real detector efficiency and coupling losses are included.' },
]

/**
 * End-to-end entanglement distribution rate for a chain of N segments.
 *
 * Each segment is L/N long. Heralding means a classical signal has to travel
 * the segment before anyone knows whether the attempt worked, so one attempt
 * round costs L/(N c) seconds. The segment succeeds with probability equal to
 * its own transmission, all N have to be up at once, and then N-1 swaps have
 * to succeed in turn.
 *
 * Read the two competing terms. Cutting the link shortens the exponent in the
 * per-segment transmission, which helps enormously. Cutting it further
 * multiplies in another factor of the swap probability, which hurts. When the
 * swap is not deterministic those two cross, and the figure has an optimum.
 */
export function repeaterRate(km, segments, { dbPerKm = FIBRE_DB_PER_KM, swapP = 1 } = {}) {
  const segmentKm = km / segments
  const pSegment = transmission(segmentKm, dbPerKm)
  const attemptSeconds = (segmentKm * 1000) / FIBRE_C
  const rounds = harmonic(segments) / pSegment
  const swaps = swapP ** (segments - 1)
  return {
    segments,
    segmentKm,
    pSegment,
    attemptSeconds,
    rate: swaps / (attemptSeconds * rounds),
  }
}

/** Every segment count worth showing, which is the powers of two. */
export const SEGMENT_OPTIONS = [1, 2, 4, 8, 16, 32, 64]

/** The whole ladder, and which rung is best. */
export function repeaterLadder(km, options = {}) {
  const rows = SEGMENT_OPTIONS.map((n) => repeaterRate(km, n, options))
  const best = rows.reduce((a, b) => (b.rate > a.rate ? b : a), rows[0])
  return { rows, best }
}

/* -- Part 3: fidelity, and getting it back ------------------ */

/**
 * Entanglement swapping on Werner states.
 *
 * A Werner state is a Bell pair mixed with white noise, and one number, the
 * fidelity F against the ideal pair, describes it completely. Swapping two of
 * them gives another Werner state whose fidelity is below both inputs:
 *
 *   F = F1 F2 + (1 - F1)(1 - F2) / 3
 *
 * The two fixed points are worth checking and the test does check them. Two
 * perfect pairs give a perfect pair, and two fully mixed states (F = 1/4)
 * give a fully mixed state. Everything in between loses ground.
 */
export function swapFidelity(f1, f2) {
  return f1 * f2 + ((1 - f1) * (1 - f2)) / 3
}

/** Fidelity after swapping N segments together in a balanced tree. */
export function chainFidelity(f0, segments) {
  let f = f0
  let remaining = segments
  while (remaining > 1) {
    f = swapFidelity(f, f)
    remaining /= 2
  }
  return f
}

/**
 * One round of BBPSSW purification.
 *
 * Two pairs of fidelity F are consumed and, when the round succeeds, one pair
 * of higher fidelity comes out. The protocol is a local CNOT at each end
 * followed by a measurement, and the two ends compare results over the
 * classical channel: agreement keeps the surviving pair, disagreement throws
 * it away.
 *
 * The fixed point is at F = 1/2 exactly, which is the whole reason this is
 * usable. Above it every round improves the pair; below it every round makes
 * it worse, so a link too noisy to start with cannot be rescued.
 */
export const PURIFY_THRESHOLD = 0.5

export function purifyOnce(f) {
  const success = f * f + (2 * f * (1 - f)) / 3 + (5 * (1 - f) ** 2) / 9
  const out = (f * f + (1 - f) ** 2 / 9) / success
  return { success, fidelity: out }
}

/**
 * A ladder of purification rounds, with the cost carried along.
 *
 * Each round consumes two pairs and succeeds with its own probability, so the
 * expected number of raw pairs behind one output doubles and then some at
 * every step. That is the cost the fidelity is bought with.
 */
export function purifyLadder(f0, rounds = 4) {
  const rows = [{ round: 0, fidelity: f0, pairs: 1, success: 1 }]
  let f = f0
  let pairs = 1
  for (let r = 1; r <= rounds; r += 1) {
    const step = purifyOnce(f)
    f = step.fidelity
    pairs = (2 * pairs) / step.success
    rows.push({ round: r, fidelity: f, pairs, success: step.success })
  }
  return rows
}

/**
 * Fidelity a teleported qubit needs to beat any classical strategy. This is a
 * bar for the state that arrives, not for the pair it was sent through.
 */
export const CLASSICAL_TELEPORT_BOUND = 2 / 3

/**
 * Average fidelity of a qubit teleported through a Werner pair of fidelity F
 * (Horodecki, Horodecki and Horodecki 1999): (2F + 1)/3. It equals the
 * classical 2/3 at exactly F = 1/2, so for these pairs the line that decides
 * whether teleporting beats a classical strategy is the same F = 1/2 that
 * decides whether purification helps. Comparing F itself to 2/3 asks too much
 * of the pair.
 */
export function teleportFidelity(f) {
  return (2 * f + 1) / 3
}

/* -- Part 4: the one application that already works --------- */

/** Binary entropy in bits, with the endpoints defined. */
export function binaryEntropy(q) {
  if (q <= 0 || q >= 1) return 0
  return -q * Math.log2(q) - (1 - q) * Math.log2(1 - q)
}

/**
 * The one-way BB84 secret key fraction.
 *
 * Of every sifted bit, h(Q) has to be spent correcting errors and another
 * h(Q) has to be sacrificed to privacy amplification, because an eavesdropper
 * could in principle be responsible for every error observed. What is left is
 * secret. It reaches zero at a quantum bit error rate of about 11 percent,
 * which is not a hardware limit but the point at which Eve could hold as much
 * information as Bob.
 */
export function keyFraction(q) {
  return Math.max(0, 1 - 2 * binaryEntropy(q))
}

export const QBER_LIMIT = 0.11

/** A realistic detector and source, as the constants they are. */
export const OPTICAL_ERROR = 0.01 // misalignment and imperfect state preparation
export const DARK_PROBABILITY = 1e-8 // per detection gate, a superconducting nanowire
export const MEAN_PHOTON = 0.1 // per pulse, a weak coherent source with decoy states

/**
 * The quantum bit error rate at a distance.
 *
 * Two contributions. Real signal photons arrive and land in the wrong detector
 * a fixed fraction of the time, from misalignment. Dark counts arrive with no
 * photon at all and are right only half the time. Near the source the first
 * dominates and the error rate is flat; far away the signal has faded and the
 * second takes over, driving the error rate towards one half.
 */
export function qberAt(km, dbPerKm = FIBRE_DB_PER_KM) {
  const signal = transmission(km, dbPerKm) * MEAN_PHOTON
  const clicks = signal + DARK_PROBABILITY
  return (OPTICAL_ERROR * signal + 0.5 * DARK_PROBABILITY) / clicks
}

/**
 * Secret key rate in bits per second, and the bound nothing without a repeater
 * may exceed.
 *
 * The repeaterless bound of Pirandola, Laurenza, Ottaviani and Banchi is
 * -log2(1 - eta) secret bits per use of the channel. It is a statement about
 * the channel itself rather than about any protocol, so no better source, no
 * better detector and no cleverer post-processing gets past it. Only cutting
 * the channel into pieces does, which is the previous part.
 */
export function plobBound(eta) {
  // log1p, because at 1000 km eta is 1e-20, 1 - eta rounds to exactly 1, and
  // -log2(1 - eta) would return a bound of 0 that any key rate "beats".
  return -Math.log1p(-eta) / Math.LN2
}

export function keyRateAt(km, dbPerKm = FIBRE_DB_PER_KM, source = SOURCE_RATE) {
  const eta = transmission(km, dbPerKm)
  const q = qberAt(km, dbPerKm)
  // Half the sifted bits survive basis reconciliation.
  const sifted = source * eta * MEAN_PHOTON * 0.5
  return {
    km,
    eta,
    qber: q,
    rate: sifted * keyFraction(q),
    ceiling: source * plobBound(eta),
    secure: q < QBER_LIMIT,
  }
}

/** The distance at which the error rate reaches the security limit. */
export function qkdRange(dbPerKm = FIBRE_DB_PER_KM) {
  // qberAt is monotone in distance, so a bisection is exact enough and does
  // not depend on the grid the figure happens to plot.
  let lo = 0
  let hi = 2000
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (qberAt(mid, dbPerKm) < QBER_LIMIT) lo = mid
    else hi = mid
  }
  return lo
}

/* -- Part 5: what a quantum internet actually is ------------ */

/**
 * The stages of a quantum internet, after Wehner, Elkouss and Hanson.
 *
 * The value of this framework is that it is ordered by capability rather than
 * by hardware, and each stage is defined by something it can do that the one
 * below it cannot. It also makes the honest point that most of what is called
 * a quantum network today sits on the first two rungs.
 */
export const NETWORK_STAGES = [
  {
    id: 'trusted',
    name: 'Trusted repeater network',
    enables: 'Key exchange between any two users, provided every intermediate node is trusted.',
    why: 'No entanglement between the end points at all. Each link runs its own key exchange and the nodes relay by combining keys, which means a node that is compromised sees the plaintext key. This is what most deployed quantum networks are, including the long backbone links, and calling them a quantum internet oversells them by a lot.',
    built: true,
  },
  {
    id: 'prepare',
    name: 'Prepare and measure',
    enables: 'End to end key exchange with no trusted intermediary, over one channel.',
    why: 'The end points prepare and measure states directly, so no node in between has to be trusted. It needs no quantum memory, which is why it is deployable now, and it is bounded by the repeaterless limit, which is why it stops at a few hundred kilometres.',
    built: true,
  },
  {
    id: 'entangle',
    name: 'Entanglement distribution',
    enables: 'Device independent key exchange, where security rests on a Bell violation rather than on trusting the equipment.',
    why: 'The end points hold an entangled pair and can test it. If the correlations violate a Bell inequality then no local description explains them, so the key is secure even if the hardware came from the adversary. Demonstrated between nodes metres apart, not between cities.',
    built: true,
  },
  {
    id: 'memory',
    name: 'Quantum memory network',
    enables: 'Entanglement held long enough to swap and purify, so distance stops being exponential.',
    why: 'This is the first rung that needs a real quantum repeater: memories that store a pair while a neighbouring segment catches up. Three-node entanglement with memories has been demonstrated over a few tens of metres. Nothing at city scale exists.',
    built: false,
  },
  {
    id: 'fewqubit',
    name: 'Fault tolerant few qubit network',
    enables: 'Clock synchronisation, blind quantum computing, and distributed sensing beyond the classical limit.',
    why: 'Logical qubits at the nodes, so an operation can be applied to transmitted quantum data without the errors accumulating. Everything the fault tolerance chapter priced applies here, node by node.',
    built: false,
  },
  {
    id: 'computing',
    name: 'Quantum computing network',
    enables: 'Two separated processors running one computation, as though they were one machine.',
    why: 'The stage the phrase quantum internet usually conjures. It needs everything below it working at once, and it is the reason people are interested in the rungs that look unglamorous.',
    built: false,
  },
]

/* -- Part 6: the chapter on one page ------------------------ */

export const NET_CLAIMS = [
  {
    id: 'amplify',
    claim: 'A quantum signal can be boosted along the way, the same as any other signal.',
    holds: false,
    why: 'Amplifying means turning a weak signal into a strong copy of it, and no-cloning forbids the copy. This is not an engineering gap that better amplifiers close. It is why the loss in the first figure runs all the way to the far end with nothing interrupting it, and why every other part of this chapter exists.',
  },
  {
    id: 'faster',
    claim: 'Entanglement lets a network send information faster than light.',
    holds: false,
    why: 'Every protocol here needs a classical message to complete, and the classical message travels at the speed of light in fibre or slower. In this chapter that shows up as a cost rather than as a philosophical point: heralding a segment takes a classical round trip, and that latency is what sets the attempt rate and therefore the entanglement rate of every repeater in the second figure.',
  },
  {
    id: 'repeater',
    claim: 'Quantum repeaters turn an exponential problem into an easy one.',
    holds: false,
    why: 'They turn an exponential cost into a polynomial one, which is an enormous improvement and not the same as easy. The second figure shows the catch: every extra segment multiplies in another swap probability, so with a realistic Bell measurement the rate has an optimum and falls off past it. Cutting the link into more pieces is not free.',
  },
  {
    id: 'qkd',
    claim: 'Quantum key distribution makes communication unbreakable.',
    holds: false,
    why: 'It makes the key exchange secure against an adversary limited only by physics, given that the equipment behaves as modelled. Attacks on real systems target the equipment rather than the physics, by blinding detectors or exploiting the source. And it secures only the key exchange; the message is still encrypted classically, and the endpoints are still ordinary computers.',
  },
  {
    id: 'deployed',
    claim: 'Quantum networks are already deployed over thousands of kilometres.',
    holds: true,
    why: 'They are, and reading what kind matters. Long backbone links are trusted repeater networks, the first rung of the stage table, where every intermediate node holds the key in the clear. That is a real and useful piece of infrastructure, and it is not entanglement between the end points, which is what the phrase quantum internet is usually taken to mean.',
  },
  {
    id: 'memory',
    claim: 'The hard part of a quantum network is the photon source.',
    holds: false,
    why: 'Sources are good and getting better. The hard part is the memory: a repeater has to hold entanglement while a neighbouring segment keeps trying, which means a coherence time longer than the classical heralding latency of the link. That single requirement is what separates the three rungs of the stage table that have been demonstrated from the three that have not.',
  },
]
