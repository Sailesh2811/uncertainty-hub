/**
 * Polarisation Optics and Detectors: the module behind the first lesson of
 * QTM 11 Introduction to Quantum Communication (AICTE: "Polarisation optics:
 * quarter and half wave plates, polarising beam splitters; linear and
 * square-law detectors: QAM, homodyne and heterodyne, photomultipliers,
 * APDs").
 *
 * What is reused, not redefined.
 *  - Jones vectors, wave plates and polarisers: lib/lab/optics.js (the
 *    Optical Bench lesson). Same convention: a wave plate of retardance δ
 *    with its fast axis at θ is R(−θ) diag(1, e^{iδ}) R(θ).
 *  - Homodyne and heterodyne statistics, the vacuum variance ½ and dead
 *    time: lib/sensing/photodetection.js (Quantum Photodetection).
 *  - Constellations: lib/comm/transmitters.js; erfc: lib/comm/receivers.js.
 *  - The BB84 link model (GYS parameters, gain Q and error E):
 *    lib/quantum/qkdPipeline.js (QKD in Practice).
 *
 * Conventions shared by the four QTM 11 lessons: μ mean photon number per
 * pulse, η total transmittance (channel × detector), Y0 the probability of a
 * dark or background click per gate, e_d the misalignment error, E the QBER.
 *
 * Polarisation qubit labels. |H⟩ = |0⟩ and |V⟩ = |1⟩. |D⟩ = (|H⟩ + |V⟩)/√2,
 * |A⟩ = (|H⟩ − |V⟩)/√2, |R⟩ = (|H⟩ + i|V⟩)/√2, |L⟩ = (|H⟩ − i|V⟩)/√2.
 * Which circular state is called right-handed differs between textbooks;
 * this lesson fixes R by the formula above. The Bloch vector of
 * α|H⟩ + β|V⟩ is (x, y, z) = (2 Re(α*β), 2 Im(α*β), |α|² − |β|²), and the
 * Poincaré sphere is the same sphere with axes S1 = z (H/V), S2 = x (D/A),
 * S3 = y (R/L). With these labels a quarter wave plate at 0° turns D into R,
 * and one at −45° turns H into R.
 *
 * Detector numbers are typical orders of magnitude for each technology, not
 * any one datasheet, and the lesson says so.
 *
 * Every number the chapter, the figures, the lab and the quiz quote comes
 * from here, and PolarisationDetectorsChapter.test.jsx and
 * PolarisationQubitLab.test.jsx pin them.
 */
import { H, V, apply, halfWave, quarterWave, polariser, deg, toDeg } from '../lab/optics.js'
import { measuredRate, homodyne, heterodyne, VACUUM_VAR } from '../sensing/photodetection.js'
import { erfc } from '../comm/receivers.js'
import { GYS, transmittance } from '../quantum/qkdPipeline.js'

export { H, V, apply, deg, toDeg, measuredRate, VACUUM_VAR, GYS, transmittance }

// ── states ──────────────────────────────────────────────────────────────────

const c = (re, im = 0) => [re, im]
const s2 = Math.SQRT1_2

/** The six polarisation states as Jones vectors. */
export const STATES = {
  H: [c(1), c(0)],
  V: [c(0), c(1)],
  D: [c(s2), c(s2)],
  A: [c(s2), c(-s2)],
  R: [c(s2), c(0, s2)],
  L: [c(s2), c(0, -s2)],
}
export const STATE_KEYS = ['H', 'V', 'D', 'A', 'R', 'L']

/** Bloch vector (x, y, z) of a Jones vector, normalised. */
export function bloch(v) {
  const [a, b] = v
  const n = a[0] ** 2 + a[1] ** 2 + b[0] ** 2 + b[1] ** 2
  if (n < 1e-15) return [0, 0, 0]
  // α*β = (a0 − i a1)(b0 + i b1)
  const re = a[0] * b[0] + a[1] * b[1]
  const im = a[0] * b[1] - a[1] * b[0]
  const z = (a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2) / n
  return [(2 * re) / n, (2 * im) / n, z]
}

/** Poincaré coordinates (S1, S2, S3) of a Jones vector: (z, x, y) of its Bloch vector. */
export function poincare(v) {
  const [x, y, z] = bloch(v)
  return [z, x, y]
}

/** Linear polarisation at angle θ (degrees) as a Jones vector. */
export const linearAt = (thetaDeg) => [c(Math.cos(deg(thetaDeg))), c(Math.sin(deg(thetaDeg)))]

/** The nearest of the six named states, or null when none is within 1e-6. */
export function nameOf(v) {
  const b = bloch(v)
  for (const k of STATE_KEYS) {
    const t = bloch(STATES[k])
    if (Math.hypot(b[0] - t[0], b[1] - t[1], b[2] - t[2]) < 1e-6) return k
  }
  return null
}

/** Probability that state v is found as state u: |⟨u|v⟩|² = (1 + bu·bv)/2. */
export function overlap(u, v) {
  const a = bloch(u)
  const b = bloch(v)
  return (1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / 2
}

// ── wave plates as rotations of the sphere ──────────────────────────────────

/** An element on the bench: { type: 'hwp' | 'qwp' | 'polariser', angle } with angle in degrees. */
export function matrixOf(el) {
  const t = deg(el.angle || 0)
  if (el.type === 'hwp') return halfWave(t)
  if (el.type === 'qwp') return quarterWave(t)
  if (el.type === 'polariser') return polariser(t)
  return [[c(1), c(0)], [c(0), c(1)]]
}

/** Send a Jones vector through elements, first to last. */
export const through = (v, elements) => elements.reduce((acc, el) => apply(matrixOf(el), acc), v)

/**
 * The rotation a wave plate performs on the Poincaré sphere: a turn by its
 * retardance (180° for a half wave plate, 90° for a quarter) about the axis
 * in the S1, S2 plane at twice the fast-axis angle.
 */
export const plateRotation = (type, angleDeg) => ({
  turn: type === 'hwp' ? 180 : 90,
  axisAngle: ((2 * angleDeg) % 360 + 360) % 360,
})

/** Angle in degrees between two states on the sphere. */
export function sphereAngle(u, v) {
  const a = bloch(u)
  const b = bloch(v)
  const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))
  return toDeg(Math.acos(d))
}

// ── the polarising beam splitter ────────────────────────────────────────────

/**
 * A PBS transmits H and reflects V. With extinction ratio ER (power ratio of
 * the right port to the wrong one, e.g. 1000 for 30 dB), a fraction
 * 1/(1 + ER) of each pure input leaks to the wrong port.
 */
export function pbs(v, erDb = Infinity) {
  const b = bloch(v)
  const pH = (1 + b[2]) / 2
  const leak = Number.isFinite(erDb) ? 1 / (1 + 10 ** (erDb / 10)) : 0
  return { transmit: pH * (1 - leak) + (1 - pH) * leak, reflect: (1 - pH) * (1 - leak) + pH * leak }
}

/** The error a PBS with extinction ratio ER (dB) adds on its own: 1/(1 + ER). */
export const extinctionError = (erDb) => 1 / (1 + 10 ** (erDb / 10))

/**
 * Plates that turn each measurement basis onto H/V in front of a PBS:
 * nothing for H/V, a half wave plate at 22.5° for D/A, a quarter wave plate
 * at 45° for R/L. The transmitted port is then H, D or R.
 */
export const BASIS_PLATES = {
  HV: [],
  DA: [{ type: 'hwp', angle: 22.5 }],
  RL: [{ type: 'qwp', angle: 45 }],
}

/** Probability that state v leaves the transmitted port when measured in a basis. */
export const measureIn = (v, basis) => pbs(through(v, BASIS_PLATES[basis])).transmit

/**
 * The passive BB84 receiver: a 50:50 beam splitter picks the basis, the
 * transmitted arm a PBS in H/V, the reflected arm a half wave plate at
 * 22.5° and a PBS in D/A. Ideal optics; returns the probability of each of
 * the four detectors for one photon in state v.
 */
export function passiveReceiver(v) {
  const hv = measureIn(v, 'HV')
  const da = measureIn(v, 'DA')
  return { H: hv / 2, V: (1 - hv) / 2, D: da / 2, A: (1 - da) / 2 }
}

// ── fibre drift ─────────────────────────────────────────────────────────────

/** QBER from a frame mismatch of Δ degrees on the sphere: sin²(Δ/2). */
export const misalignment = (deltaDeg) => Math.sin(deg(deltaDeg) / 2) ** 2

/** The sphere angle that gives misalignment error e: 2 asin(√e). */
export const angleForError = (e) => 2 * toDeg(Math.asin(Math.sqrt(e)))

/**
 * A fibre that rotates every state by `turn` degrees about the sphere axis
 * S1 (a birefringent stretch with its fast axis along H): the error in the
 * H/V basis and in the D/A basis. H/V states sit on the axis and are
 * untouched; D/A states are carried round by the full turn.
 */
export function driftErrors(turnDeg) {
  const out = (v) => apply(retarder(deg(turnDeg)), v)
  return {
    HV: 1 - overlap(STATES.H, out(STATES.H)),
    DA: 1 - overlap(STATES.D, out(STATES.D)),
  }
}

/** A retarder with its fast axis along H: diag(1, e^{iδ}), a turn by δ about S1. */
export function retarder(delta) {
  return [[c(1), c(0)], [c(0), c(Math.cos(delta), Math.sin(delta))]]
}

// ── linear against square-law detection ─────────────────────────────────────

/**
 * Square-law detection gives power, |E|². Mixing a weak signal Ps with a
 * strong local oscillator PLO gives the beat term 2√(Ps PLO) cos(Δφ), which
 * carries the signal's phase and is larger than Ps by 2√(PLO/Ps).
 */
export const beatGain = (pSignal, pLO) => 2 * Math.sqrt(pLO / pSignal)

/** The beat term itself, 2√(Ps PLO) cos φ. */
export const beatTerm = (pSignal, pLO, phiDeg = 0) => 2 * Math.sqrt(pSignal * pLO) * Math.cos(deg(phiDeg))

/**
 * Homodyne and heterodyne of a coherent state |α⟩ with |α|² = n photons:
 * signal-to-noise ratio mean²/variance of one quadrature. Homodyne: mean
 * √2|α|, variance ½, SNR 4n. Heterodyne: both quadratures, each with one
 * extra unit of vacuum, variance 1, SNR 2n: the 3 dB price of reading both.
 */
export function quadratureSnr(n) {
  const alpha = Math.sqrt(n)
  const hom = homodyne({ kind: 'coherent', alpha, phase: 0 }, 0)
  const het = heterodyne({ kind: 'coherent', alpha, phase: 0 })
  return {
    homodyne: hom.mean ** 2 / hom.variance,
    heterodyne: het.x.mean ** 2 / het.x.variance,
    homodyneVar: hom.variance,
    heterodyneVar: het.x.variance,
  }
}

export const dB = (r) => 10 * Math.log10(r)

// ── photon counting detectors ───────────────────────────────────────────────

/**
 * Typical photon counters. eta: detection efficiency at the wavelength
 * named; dark: dark count rate per second; gate: the detection window in
 * seconds; ap: afterpulse probability per detection; dead: dead time in
 * seconds; jitter: timing jitter (standard deviation) in seconds. Orders of
 * magnitude for each technology, not one datasheet.
 */
export const DETECTORS = {
  pmt: { name: 'Photomultiplier', band: '400 to 600 nm', eta: 0.25, dark: 100, gate: 1e-9, ap: 0.01, dead: 20e-9, jitter: 300e-12 },
  si: { name: 'Si SPAD', band: '600 to 800 nm', eta: 0.65, dark: 100, gate: 1e-9, ap: 0.01, dead: 50e-9, jitter: 350e-12 },
  ingaas: { name: 'InGaAs SPAD', band: '1550 nm, gated', eta: 0.10, dark: 1000, gate: 1e-9, ap: 0.05, dead: 10e-6, jitter: 200e-12 },
  snspd: { name: 'SNSPD', band: '1550 nm, at 1 to 3 K', eta: 0.90, dark: 10, gate: 1e-9, ap: 0, dead: 40e-9, jitter: 30e-12 },
}
export const DETECTOR_KEYS = ['pmt', 'si', 'ingaas', 'snspd']

/** Dark click probability in one gate: rate × window. */
export const darkPerGate = (det) => det.dark * det.gate

/** Total transmittance: fibre loss in dB times detector efficiency. */
export const etaTotal = (lossDb, etaDet) => 10 ** (-lossDb / 10) * etaDet

/** Exact click probability for a coherent pulse: 1 − (1 − Y0) e^{−ημ}. */
export const clickProbability = (mu, eta, y0) => 1 - (1 - y0) * Math.exp(-eta * mu)

/**
 * BB84 gain and QBER from a click model. Signal clicks 1 − e^{−ημ} are wrong
 * with probability e_d; dark clicks Y0 and afterpulses (a fraction ap of
 * all clicks, landing in a random detector) are wrong half the time. With
 * ap = 0 this is the model of QKD in Practice (linkObservables).
 */
export function bb84Clicks({ mu, eta, y0, ed, ap = 0 }) {
  const signal = 1 - Math.exp(-eta * mu)
  const Q0 = y0 + signal
  const Q = Q0 * (1 + ap)
  const errors = 0.5 * y0 + ed * signal + 0.5 * ap * Q0
  return { signal, Q, E: errors / Q }
}

/** The loss (dB) where dark clicks equal signal clicks, ημ = Y0. */
export const darkCrossoverDb = (mu, etaDet, y0) => 10 * Math.log10((mu * etaDet) / y0)

/** The loss (dB) where the QBER reaches eMax, by bisection on 0 to 120 dB. */
export function lossForQber(det, { mu = 0.5, ed = 0.01, eMax = 0.11 } = {}) {
  const y0 = darkPerGate(det)
  const E = (L) => bb84Clicks({ mu, eta: etaTotal(L, det.eta), y0, ed, ap: det.ap }).E
  if (E(0) >= eMax) return 0
  let lo = 0
  let hi = 120
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    if (E(mid) < eMax) lo = mid
    else hi = mid
  }
  return lo
}

/** The fraction of detections falling outside a slot of width w for Gaussian jitter σ. */
export const jitterSpill = (sigma, w) => erfc(w / (2 * Math.SQRT2 * sigma))

/** The extra QBER from afterpulses alone: ap/(2(1 + ap)). */
export const afterpulseError = (ap) => ap / (2 * (1 + ap))
