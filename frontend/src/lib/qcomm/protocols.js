/**
 * B92, COW and DPS: the physics behind the "B92, COW and DPS" lesson of
 * QTM 11 Introduction to Quantum Communication (AICTE: "QKD: BB84, E91,
 * BBM92, B92, COW, DPS").
 *
 * Shared QTM 11 notation: μ is the mean photon number of a pulse, η the total
 * transmittance (fibre times Bob's detector), Y0 the dark click probability
 * per detection gate, e_d the misalignment (intrinsic) error, E the QBER and
 * R the key rate per time slot of the laser clock. The link model, the
 * detector and the decoy BB84 rate are lib/quantum/qkdPipeline.js (the GYS
 * experiment's parameters, as in qkd_in_practice), so the four protocols are
 * compared on the same fibre and the same detector.
 *
 *  - B92 (Bennett 1992): two nonorthogonal polarisation states an angle θ
 *    apart, overlap s = cos θ. Bob measures in the basis of one state or the
 *    other; a click on the orthogonal complement of ψ0 can only come from ψ1,
 *    so it is a conclusive result. Unambiguous state discrimination (USD,
 *    Ivanovic, Dieks, Peres) succeeds with probability 1 − s at best, and an
 *    Eve who does USD and resends over a lossless line is invisible once the
 *    channel transmits less than 1 − s.
 *  - COW (Stucki et al. 2005): a bit is two time bins, (μ, 0) or (0, μ), with
 *    a decoy (μ, μ); the data line reads arrival time, the monitoring line
 *    is an interferometer that checks the phase coherence between
 *    neighbouring non-empty pulses, including across bit boundaries.
 *  - DPS (Inoue, Waks, Yamamoto 2002): a train of pulses with phases 0 or π;
 *    a one-bit delay interferometer at Bob turns the phase difference of
 *    neighbours into which detector clicks.
 *
 * Rate formulas: decoy BB84 is the asymptotic rate of Lo, Ma and Chen
 * (general attacks). The others are simpler bounds against restricted
 * attacks and say so: DPS uses the individual attack bound of Waks, Takesue
 * and Yamamoto (2006), COW only the beam splitting attack, and B92 the ideal
 * single photon version with no leakage term, cut off where the USD attack
 * becomes invisible. These are upper bounds on what a full proof allows.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and MoreQkdProtocolsChapter.test.jsx / QkdProtocolsLab.test.jsx
 * pin them.
 */
import { binaryEntropy } from '../info/shannon.js'
import { seededRng } from '../quantum/densityMatrix.js'
import { GYS, linkObservables, decoyRate } from '../quantum/qkdPipeline.js'

export const h = (p) => (p <= 0 || p >= 1 ? 0 : binaryEntropy(p))
export { GYS }

const rad = (deg) => (deg * Math.PI) / 180

/** Fibre transmittance alone, 10^(−αL/10), with the GYS loss of 0.21 dB/km. */
export const fibre = (L, p = GYS) => 10 ** (-p.alpha * L / 10)

/** Loss in dB for a transmittance, and the fibre length that gives it. */
export const lossDb = (t) => -10 * Math.log10(t)
export const kmForLoss = (db, p = GYS) => db / p.alpha

// ── B92 ─────────────────────────────────────────────────────────────────────

/** Overlap s = |⟨ψ0|ψ1⟩| of two linear polarisations θ degrees apart. */
export const overlap = (thetaDeg) => Math.abs(Math.cos(rad(thetaDeg)))

/** Optimal unambiguous discrimination of two equally likely pure states: 1 − s. */
export const usdSuccess = (s) => 1 - s

/** Coherent states |α⟩ and |−α⟩ of mean photon number μ: overlap e^(−2μ). */
export const coherentOverlap = (mu) => Math.exp(-2 * mu)

/**
 * Bob's B92 measurement on one received photon, with misalignment e_d:
 * he picks the basis of ψ0 or of ψ1 at random, the outcome is flipped with
 * probability e_d, and only a click on the complement of the basis state
 * counts. Returns the right and wrong conclusive probabilities.
 */
export function b92Outcomes(thetaDeg, ed = 0) {
  const s2 = Math.sin(rad(thetaDeg)) ** 2
  const c2 = 1 - s2
  return {
    right: (s2 * (1 - ed) + c2 * ed) / 2,
    wrong: ed / 2,
  }
}

/** Fraction of received photons that give a conclusive (kept) result. */
export function b92Conclusive(thetaDeg, ed = 0) {
  const { right, wrong } = b92Outcomes(thetaDeg, ed)
  return right + wrong
}

/** QBER of the conclusive results. */
export function b92Qber(thetaDeg, ed = 0) {
  const { right, wrong } = b92Outcomes(thetaDeg, ed)
  return wrong / (right + wrong)
}

/**
 * The USD attack: Eve discriminates each photon next to Alice, resends the
 * state she identified over a lossless line, and sends nothing when USD
 * fails. Bob's received fraction becomes 1 − s, which is at least the honest
 * channel transmittance whenever η_ch ≤ 1 − s: Eve can then add loss to match
 * and is invisible. The critical transmittance, loss and fibre length.
 */
export function usdThreshold(thetaDeg, p = GYS) {
  const t = usdSuccess(overlap(thetaDeg))
  return { transmittance: t, db: lossDb(t), km: kmForLoss(lossDb(t), p) }
}

/** Is the USD attack invisible at distance L (channel only)? */
export const usdInvisible = (thetaDeg, L, p = GYS) => fibre(L, p) <= usdSuccess(overlap(thetaDeg))

/**
 * B92 with weak coherent pulses and no reference: Eve's USD success
 * 1 − e^(−2μ) against Bob's chance of any click, 1 − e^(−ημ). The first is
 * larger for every η ≤ 1, so Eve outruns Bob even on a lossless line.
 */
export function coherentB92(mu, eta) {
  return { eve: usdSuccess(coherentOverlap(mu)), bob: 1 - Math.exp(-eta * mu) }
}

/**
 * Seeded B92 run: n single photons, total transmittance eta (channel times
 * detector) without Eve; with `eve`, Eve does USD next to Alice and Bob's
 * photon arrives with probability (1 − s) times `detector`.
 */
export function simulateB92({ n = 10000, thetaDeg = 45, eta = 1, ed = 0, eve = false, detector = 1, seed = 11 } = {}) {
  const rng = seededRng(seed)
  const s = overlap(thetaDeg)
  const t = rad(thetaDeg)
  let received = 0
  let conclusive = 0
  let errors = 0
  let eveKnows = 0
  for (let i = 0; i < n; i += 1) {
    const bit = rng() < 0.5 ? 1 : 0
    const basisDraw = rng()
    const flipDraw = rng()
    const outDraw = rng()
    let arrives
    if (eve) {
      // USD succeeds with probability 1 − s and then Eve knows the bit.
      arrives = rng() < 1 - s && rng() < detector
    } else {
      arrives = rng() < eta
    }
    if (!arrives) continue
    received += 1
    // Bob measures in the basis of state b: ψ_b or its complement.
    const b = basisDraw < 0.5 ? 0 : 1
    const angle = bit === b ? 0 : t
    let complement = outDraw < Math.sin(angle) ** 2
    if (flipDraw < ed) complement = !complement
    if (!complement) continue
    conclusive += 1
    // A complement click in basis b says "not ψ_b", so the bit is 1 − b.
    const guess = 1 - b
    if (guess !== bit) errors += 1
    if (eve) eveKnows += 1
  }
  return {
    n,
    received,
    conclusive,
    errors,
    qber: conclusive ? errors / conclusive : 0,
    keptFraction: received ? conclusive / received : 0,
    eveKnows,
  }
}

// ── COW ────────────────────────────────────────────────────────────────────

/** COW defaults: decoy fraction, data line tap, intrinsic monitor visibility, μ. */
export const COW = { decoy: 0.1, tapData: 0.9, visibility: 0.98, mu: 0.5 }

/**
 * Seeded COW run over n slots (bit or decoy). Each slot is two time bins.
 * Data line: Bob reads the bin of a click (decoys and double clicks are
 * discarded), with error e_d. Monitoring line: every pair of neighbouring
 * non-empty pulses (inside a decoy, or across the boundary of a 1 followed
 * by a 0, or next to a decoy) interferes; DM1 clicks for an in-phase pair.
 * Eve attacks a fraction `attack` of slots: she reads the arrival time,
 * resends a fresh pulse (unrelated phase) where she saw a photon and nothing
 * where she saw none.
 */
export function simulateCOW({ n = 200000, mu = 0.5, eta = 0.1, ed = 0.01, attack = 0, seed = 5, params = COW } = {}) {
  const rng = seededRng(seed)
  // Pulses as [present, phaseTag]; phaseTag is a fresh id for Eve's pulses.
  const bins = []
  const kinds = []
  let fresh = 1
  for (let i = 0; i < n; i += 1) {
    const r = rng()
    const kind = r < params.decoy ? 'decoy' : rng() < 0.5 ? 0 : 1
    kinds.push(kind)
    let pair = kind === 'decoy' ? [1, 1] : kind === 0 ? [1, 0] : [0, 1]
    let tags = [0, 0]
    if (rng() < attack) {
      const seen = pair.map((x) => (x && rng() < 1 - Math.exp(-mu) ? 1 : 0))
      pair = seen
      tags = seen.map((x) => (x ? fresh++ : 0))
    }
    bins.push([pair[0], tags[0]], [pair[1], tags[1]])
  }
  const etaData = eta * params.tapData
  const etaMon = eta * (1 - params.tapData)
  let dataClicks = 0
  let dataErrors = 0
  for (let i = 0; i < n; i += 1) {
    if (kinds[i] === 'decoy') continue
    const c0 = Boolean(bins[2 * i][0]) && rng() < 1 - Math.exp(-mu * etaData)
    const c1 = Boolean(bins[2 * i + 1][0]) && rng() < 1 - Math.exp(-mu * etaData)
    if (c0 === c1) continue
    let bit = c0 ? 0 : 1
    if (rng() < ed) bit = 1 - bit
    dataClicks += 1
    if (bit !== kinds[i]) dataErrors += 1
  }
  // Monitoring: neighbouring bins both non-empty interfere. The pair keeps
  // its phase only when both pulses are Alice's (tag 0).
  let dm1 = 0
  let dm2 = 0
  const m = (mu * etaMon) / 2
  for (let k = 1; k < bins.length; k += 1) {
    const [a, ta] = bins[k - 1]
    const [b, tb] = bins[k]
    if (!a || !b) continue
    const coherent = ta === 0 && tb === 0
    const v = coherent ? params.visibility : 0
    if (rng() < 1 - Math.exp(-m * (1 + v))) dm1 += 1
    if (rng() < 1 - Math.exp(-m * (1 - v))) dm2 += 1
  }
  return {
    n,
    dataClicks,
    dataErrors,
    qber: dataClicks ? dataErrors / dataClicks : 0,
    dm1,
    dm2,
    visibility: dm1 + dm2 ? (dm1 - dm2) / (dm1 + dm2) : 0,
  }
}

// ── DPS ────────────────────────────────────────────────────────────────────

/** Which detector a phase difference sends the photon to: 0 → D1 (bit 0), π → D2 (bit 1). */
export const dpsDetector = (phiA, phiB) => (Math.abs(Math.cos((phiB - phiA) / 2)) > 0.5 ? 'D1' : 'D2')

/** Bits Bob reads from a phase train: one per neighbouring pair. */
export const dpsBits = (phases) => phases.slice(1).map((p, i) => (dpsDetector(phases[i], p) === 'D1' ? 0 : 1))

/**
 * The intercept-resend attack on DPS: Eve resends a two-pulse block with the
 * right phase difference. In Bob's delay interferometer the photon lands in
 * the middle slot (right detector) with probability 1/2 and in an edge slot,
 * where it meets an empty slot and picks a detector at random, with 1/2.
 * QBER for an attacked fraction a.
 */
export const dpsAttackQber = (a, ed = 0) => (1 - a) * ed + a * (0.5 * ed + 0.25)

/** Seeded DPS run over n pulses with Eve attacking a fraction of Bob's detections. */
export function simulateDPS({ n = 200000, mu = 0.2, eta = 0.1, ed = 0.01, attack = 0, seed = 9 } = {}) {
  const rng = seededRng(seed)
  const phases = Array.from({ length: n }, () => (rng() < 0.5 ? 0 : Math.PI))
  const bits = dpsBits(phases)
  let clicks = 0
  let errors = 0
  const p = 1 - Math.exp(-mu * eta)
  for (let k = 0; k < bits.length; k += 1) {
    if (rng() >= p) continue
    clicks += 1
    let bit = bits[k]
    if (rng() < attack && rng() < 0.5) {
      // An edge slot: a random detector.
      bit = rng() < 0.5 ? 0 : 1
    }
    if (rng() < ed) bit = 1 - bit
    if (bit !== bits[k]) errors += 1
  }
  return { n, clicks, errors, qber: clicks ? errors / clicks : 0, sifted: clicks }
}

// ── rates against distance ─────────────────────────────────────────────────

/** Decoy BB84 rate per pulse (general attacks), from qkdPipeline. */
export const bb84Rate = (L, mu, p = GYS) => decoyRate(L, mu, p)

/**
 * DPS against individual attacks (Waks, Takesue, Yamamoto 2006):
 * R = Q[−(1 − 2μ) log2 P_c − f h(E)], P_c = 1 − E² − (1 − 6E)²/2. Every
 * click gives a bit, so there is no sifting factor.
 */
export function dpsCollision(e) {
  return 1 - e * e - Math.max(0, 1 - 6 * e) ** 2 / 2
}
export function dpsRate(L, mu, p = GYS) {
  if (mu >= 0.5) return -Infinity
  const { Q, E } = linkObservables(L, mu, p)
  return Q * (-(1 - 2 * mu) * Math.log2(dpsCollision(E)) - p.f * h(E))
}

/**
 * COW against the beam splitting attack only: Eve keeps the fraction 1 − η_ch
 * the fibre loses and learns the bit when it holds a photon, 1 − e^(−μ(1−η_ch)).
 * Per time slot: (1 − decoy) bits, two time slots each, data tap 0.9.
 */
export function cowRate(L, mu, p = GYS, params = COW) {
  const tap = { ...p, etaBob: p.etaBob * params.tapData }
  const { Q, E } = linkObservables(L, mu, tap)
  const leak = 1 - Math.exp(-mu * (1 - fibre(L, p)))
  return ((1 - params.decoy) / 2) * Q * (1 - leak - p.f * h(E))
}

/**
 * B92 with an ideal single photon source, no leakage term (an upper bound),
 * cut to zero where the USD attack is invisible.
 */
export function b92Rate(L, thetaDeg = 45, p = GYS) {
  if (usdInvisible(thetaDeg, L, p)) return 0
  const eta = fibre(L, p) * p.etaBob
  const { right, wrong } = b92Outcomes(thetaDeg, p.ed)
  const Q = eta * (right + wrong) + p.y0 / 2
  const E = (eta * wrong + p.e0 * p.y0 / 2) / Q
  return Q * (1 - p.f * h(E))
}

export const PROTOCOLS = {
  bb84: { name: 'Decoy BB84', attacks: 'all attacks', rate: bb84Rate },
  dps: { name: 'DPS', attacks: 'individual attacks only', rate: dpsRate },
  cow: { name: 'COW', attacks: 'beam splitting attack only', rate: cowRate },
  b92: { name: 'B92, single photons', attacks: 'USD cut off, no leakage term', rate: null },
}

/** Maximise R(μ) on a log grid then golden section, as qkdPipeline.optimalMu. */
export function bestMu(rateFn, L, p = GYS, muMax = 1.5) {
  const lo = Math.log(1e-4)
  const hi = Math.log(muMax)
  const N = 200
  let best = lo
  let bestR = -Infinity
  for (let i = 0; i <= N; i += 1) {
    const x = lo + ((hi - lo) * i) / N
    const r = rateFn(L, Math.exp(x), p)
    if (r > bestR) { bestR = r; best = x }
  }
  let a = Math.max(lo, best - (hi - lo) / N)
  let b = Math.min(hi, best + (hi - lo) / N)
  const g = (Math.sqrt(5) - 1) / 2
  for (let i = 0; i < 60; i += 1) {
    const c = b - g * (b - a)
    const d = a + g * (b - a)
    if (rateFn(L, Math.exp(c), p) > rateFn(L, Math.exp(d), p)) b = d
    else a = c
  }
  const mu = Math.exp((a + b) / 2)
  return { mu, rate: Math.max(0, rateFn(L, mu, p)) }
}

/** Rate of a protocol key at distance L, at its own best μ (B92 has none). */
export function rateAt(key, L, p = GYS) {
  if (key === 'b92') return { mu: null, rate: Math.max(0, b92Rate(L, 45, p)) }
  // COW systems run at a fixed μ near 0.5; with only the beam splitting
  // attack to pay for, an optimiser would push μ up without limit.
  if (key === 'cow') return { mu: COW.mu, rate: Math.max(0, cowRate(L, COW.mu, p)) }
  // The DPS bound holds only below μ = 1/2, where its (1 − 2μ) factor ends.
  return bestMu(PROTOCOLS[key].rate, L, p, key === 'dps' ? 0.5 : 1.5)
}

/** Longest distance with a positive rate, by bisection. */
export function reach(key, p = GYS) {
  let lo = 0
  let hi = 400
  if (rateAt(key, lo, p).rate <= 0) return 0
  for (let i = 0; i < 50; i += 1) {
    const mid = (lo + hi) / 2
    if (rateAt(key, mid, p).rate > 0) lo = mid
    else hi = mid
  }
  return lo
}
