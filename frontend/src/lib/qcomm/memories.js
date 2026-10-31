/**
 * Quantum Memories: the physics behind the lesson of that name in QTM 11
 * Introduction to Quantum Communication (AICTE: "No-cloning theorem; quantum
 * memories; quantum repeaters").
 *
 * Small closed-form models, each the textbook one, so every number the
 * chapter, the figures, the lab and the quiz quote can be checked by hand.
 *
 *  - Why a repeater waits: an elementary link of length L0 with a heralding
 *    station in the middle. Each attempt takes L0/c in fibre (the photon goes
 *    L0/2 out, the herald comes L0/2 back), and succeeds with probability
 *    p = η0 · 10^(−α L0 / 20): one photon crosses half the link. With M
 *    modes tried at once, the expected time to the first success is
 *    (L0/c) / (1 − (1 − p)^M). Two neighbouring links must both succeed;
 *    for small p the expected wait for the slower one is 3/2 of one link
 *    (the maximum of two geometric waits), so a memory must hold its half
 *    that long.
 *  - Figures of merit: efficiency after a storage time t, with exponential
 *    decay η0 e^(−t/τ) (a homogeneous loss of coherence) or Gaussian decay
 *    η0 e^(−σ²t²) (dephasing of an inhomogeneous ensemble whose detunings
 *    have standard deviation σ, in angular units: the coherence is
 *    e^(−σ²t²/2) and the efficiency its square). Fidelity of a stored
 *    polarisation qubit with uncorrelated noise counts.
 *  - EIT in a Λ system: the intensity transmission of a weak probe through a
 *    medium of resonant optical depth d is exp(−d Re χ̃), with
 *    χ̃ = γ(γ21 − iδ) / ((γ − iδ)(γ21 − iδ) + Ωc²/4), where γ is the optical
 *    coherence decay rate (half the excited state linewidth), γ21 the ground
 *    coherence decay rate, δ the probe detuning with the control on
 *    resonance and Ωc the control Rabi frequency. With Ωc = 0 this is a
 *    Lorentzian of depth e^(−d). The field phase is −(d/2) Im χ̃, and its
 *    slope at δ = 0 is the group delay, 2dγ/Ωc² when γ21 = 0. Conventions
 *    for d and Ω differ by factors of 2 between texts; these are ours.
 *  - Dark-state polariton: the photonic share is vg/c = cos²θ.
 *  - Atomic frequency comb (Afzelius et al. 2009): teeth spaced Δ (in Hz
 *    here, so the echo comes at t = 1/Δ, which is 2π/Δ for angular Δ),
 *    finesse F = Δ / tooth width, peak optical depth d, effective depth
 *    d/F. Forward recall (d/F)² e^(−d/F) e^(−7/F²); backward recall
 *    (1 − e^(−d/F))² e^(−7/F²). Background absorption d0 is set to zero.
 *  - DLCZ: a write pulse scatters a Stokes photon with probability p and
 *    leaves one spin excitation. Pairs follow thermal statistics with mean
 *    p, so of the attempts that create anything a share p/(1 + p) created
 *    two or more, and the Stokes, anti-Stokes cross-correlation of an ideal
 *    ensemble is 1 + 1/p.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * QuantumMemoriesChapter.test.jsx / QuantumMemoryLab.test.jsx pin them.
 */

import { RB87_D2, TAU, C_LIGHT } from '../optics/lightMatter.js'

/** Light in silica fibre, m/s (refractive index about 1.5). */
export const C_FIBRE = 2e8
/** Telecom fibre loss at 1550 nm, dB/km. */
export const ALPHA_DB = 0.2

// ── why a repeater waits ────────────────────────────────────────────────────

/** Time for one heralding round, L0/c, in seconds, for L0 in km. */
export const roundTime = (L0km) => (L0km * 1e3) / C_FIBRE

/** Fibre transmittance over a length in km. */
export const fibreEta = (km, alpha = ALPHA_DB) => 10 ** (-(alpha * km) / 10)

/** Success probability of one attempt: one photon over half the link. */
export const linkSuccess = (L0km, eta0, alpha = ALPHA_DB) => eta0 * fibreEta(L0km / 2, alpha)

/** Probability that at least one of M modes succeeds in a round. */
export const roundSuccess = (p, M = 1) => 1 - (1 - p) ** M

/** Expected time, s, for one elementary link to herald. */
export const linkWait = (L0km, eta0, M = 1, alpha = ALPHA_DB) =>
  roundTime(L0km) / roundSuccess(linkSuccess(L0km, eta0, alpha), M)

/**
 * Expected number of rounds until both of two independent links have
 * succeeded, each with probability q per round: E[max] = (3 − 2q)/(q(2 − q)).
 * For small q this is 3/(2q).
 */
export const bothRounds = (q) => (3 - 2 * q) / (q * (2 - q))

/** Expected time, s, until two neighbouring links have both heralded. */
export const pairWait = (L0km, eta0, M = 1, alpha = ALPHA_DB) =>
  roundTime(L0km) * bothRounds(roundSuccess(linkSuccess(L0km, eta0, alpha), M))

// ── figures of merit ────────────────────────────────────────────────────────

/** Efficiency after storage t with exponential decay of lifetime tau. */
export const expDecay = (t, tau, eta0 = 1) => eta0 * Math.exp(-t / tau)

/** Efficiency after storage t, Gaussian dephasing with spread sigma (rad/s). */
export const gaussDecay = (t, sigma, eta0 = 1) => eta0 * Math.exp(-((sigma * t) ** 2))

/** Time for the efficiency to fall to 1/e under Gaussian dephasing. */
export const gaussOneOverE = (sigma) => 1 / sigma

/**
 * Fidelity of a stored polarisation qubit. Signal photons s arrive in the
 * right state; noise counts n are unpolarised, so half of them land in the
 * wrong output: F = 1 − n / (2 (s + n)).
 */
export const qubitFidelity = (s, n) => 1 - n / (2 * (s + n))

// ── EIT ─────────────────────────────────────────────────────────────────────

/** Optical coherence decay rate of the Rb D2 line, rad/s (half of Γ). */
export const GAMMA_RB = RB87_D2.gamma / 2

/** Complex division and multiplication on [re, im] pairs. */
const mul = ([a, b], [c, e]) => [a * c - b * e, a * e + b * c]
const div = ([a, b], [c, e]) => {
  const m = c * c + e * e
  return [(a * c + b * e) / m, (b * c - a * e) / m]
}

/** The normalised susceptibility χ̃ as [re, im]. */
export function chi(delta, { gamma, gamma21 = 0, omegaC }) {
  // No control: the two-level Lorentzian γ/(γ − iδ), written out so that
  // δ = 0 with γ21 = 0 is not 0/0.
  if (!omegaC) return div([gamma, 0], [gamma, -delta])
  const num = [gamma * gamma21, -gamma * delta]
  const prod = mul([gamma, -delta], [gamma21, -delta])
  return div(num, [prod[0] + (omegaC * omegaC) / 4, prod[1]])
}

/** Intensity transmission of the probe at detuning delta. */
export const eitTransmission = (delta, d, opts) => Math.exp(-d * chi(delta, opts)[0])

/** Field phase, rad, at detuning delta. */
export const eitPhase = (delta, d, opts) => -(d / 2) * chi(delta, opts)[1]

/** Group delay, s, at delta = 0 by a centred difference of the phase. */
export function groupDelay(d, opts, h = 1) {
  return (eitPhase(h, d, opts) - eitPhase(-h, d, opts)) / (2 * h)
}

/** The closed form for γ21 = 0: τg = 2dγ / Ωc². */
export const groupDelayIdeal = (d, gamma, omegaC) => (2 * d * gamma) / (omegaC * omegaC)

/** Full width at half maximum of the transparency window, rad/s, γ21 = 0. */
export const windowFwhm = (d, gamma, omegaC) => (omegaC * omegaC * Math.sqrt(Math.LN2)) / (2 * gamma * Math.sqrt(d))

/** Delay times window width: √(d ln 2), independent of the control. */
export const delayBandwidth = (d) => Math.sqrt(d * Math.LN2)

/** Group velocity, m/s, through a medium of length L metres. */
export const groupVelocity = (L, tau) => L / tau

/** Photonic share of the dark-state polariton, cos²θ = vg / c. */
export const photonicShare = (vg) => vg / C_LIGHT

/** Length of a pulse of duration T inside the medium, metres. */
export const pulseLengthInside = (T, vg) => T * vg

// ── atomic frequency comb ───────────────────────────────────────────────────

/** Echo time, s, for teeth spaced Delta Hz apart. */
export const afcEchoTime = (DeltaHz) => 1 / DeltaHz

/** Effective optical depth of the comb. */
export const afcEffectiveDepth = (d, F) => d / F

/** Dephasing factor of finite tooth width, e^(−7/F²). */
export const afcToothFactor = (F) => Math.exp(-7 / (F * F))

/** Forward recall efficiency. */
export const afcForward = (d, F) => {
  const dt = d / F
  return dt * dt * Math.exp(-dt) * afcToothFactor(F)
}

/** Backward recall efficiency (phase matched by counter-propagating control). */
export const afcBackward = (d, F) => (1 - Math.exp(-d / F)) ** 2 * afcToothFactor(F)

/** The best forward efficiency over d at finesse F: d/F = 2. */
export const afcForwardMax = (F) => 4 * Math.exp(-2) * afcToothFactor(F)

/** Number of teeth across a comb of total width W Hz: about the number of temporal modes. */
export const afcTeeth = (WHz, DeltaHz) => Math.floor(WHz / DeltaHz)

// ── DLCZ ────────────────────────────────────────────────────────────────────

/** Stokes, anti-Stokes cross-correlation of an ideal ensemble. */
export const dlczCross = (p) => 1 + 1 / p

/** Thermal statistics with mean p: probability of exactly n pairs. */
export const thermal = (n, p) => p ** n / (1 + p) ** (n + 1)

/** Of the attempts that create at least one excitation, the share with two or more: p/(1 + p). */
export const dlczMultiShare = (p) => p / (1 + p)

/** Heralded write rate, per second, at attempt rate r and detection efficiency eta. */
export const dlczRate = (p, eta, r) => p * eta * r

// ── representative numbers ──────────────────────────────────────────────────

/** The lesson's worked repeater link: 100 km elementary links, η0 = 0.5. */
export const EXAMPLE = { L0: 100, eta0: 0.5 }

/** The lesson's EIT example: Rb D2, d = 20, Ωc = 2π × 5 MHz, 1 cm cloud. */
export const EIT_EXAMPLE = { d: 20, gamma: GAMMA_RB, omegaC: TAU * 5e6, L: 0.01 }

export { TAU, C_LIGHT }
