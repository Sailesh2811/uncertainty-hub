/**
 * Receivers and Noise: the module behind the third lesson of the Optical
 * Communication elective.
 *
 * The physics of the photodiode and its noise is already taught in Classical
 * Sensing and Noise (lib/sensing/classicalNoise.js), and this module imports
 * it: responsivity, photon energy and the shot-noise current. What is new here
 * is the communication receiver: how those noise currents turn into a bit
 * error rate, how much power a receiver needs, and how an avalanche gain, a
 * coherent local oscillator or a perfect photon counter changes the answer.
 *
 * Conventions (shared across the elective):
 *  - power in dBm, 0 dBm = 1 mW;
 *  - on-off keying (OOK) with no light in a 0 and an average power P̄, so a 1
 *    carries 2P̄;
 *  - the decision Q factor Q = (I1 − I0)/(σ1 + σ0) and BER = ½ erfc(Q/√2);
 *  - receiver noise bandwidth Δf = B/2 for a bit rate B (Agrawal's rule);
 *  - APD excess noise F(M) = kA M + (1 − kA)(2 − 1/M).
 *
 * Every number the chapter, the figures and the lab quote comes from here,
 * and ReceiversChapter.test.jsx and ReceiverLab.test.jsx pin them.
 */
import {
  E, KB, H, C, responsivity, photonEnergy,
} from '../sensing/classicalNoise.js'
import { seededRng } from '../quantum/densityMatrix.js'
import { gaussian } from '../toolkit/statisticsNoise.js'

export { E, KB, H, C, responsivity, photonEnergy, seededRng }

// ── decibels ────────────────────────────────────────────────────────────────

/** Power in watts from dBm. */
export const dbmToW = (dbm) => 1e-3 * 10 ** (dbm / 10)

/** Power in dBm from watts. */
export const wToDbm = (w) => 10 * Math.log10(w / 1e-3)

// ── Q and the bit error rate ────────────────────────────────────────────────

/**
 * The complementary error function, by the Numerical Recipes rational
 * Chebyshev form (fractional error below 1.2 × 10⁻⁷ everywhere). A bit error
 * rate of 10⁻⁹ sits far out in the tail, where 1 − erf(x) built from an
 * absolute-error erf would be all rounding, so erfc is computed directly.
 */
export function erfc(x) {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418
    + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587
    + t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}

/** BER = ½ erfc(Q/√2): the chance the noise carries a bit across the threshold. */
export const berFromQ = (q) => 0.5 * erfc(q / Math.SQRT2)

/** The Q factor that gives a bit error rate, by bisection on berFromQ. */
export function qFromBer(ber) {
  let lo = 0
  let hi = 40
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (berFromQ(mid) > ber) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Q from the two levels and their noise: (I1 − I0)/(σ1 + σ0). */
export const qFactor = (i1, i0, s1, s0) => (i1 - i0) / (s1 + s0)

/**
 * The best threshold for Gaussian noise with unequal widths sits where the
 * two tails are equal in units of their own σ: I_D = (σ0 I1 + σ1 I0)/(σ0 + σ1).
 */
export const bestThreshold = (i1, i0, s1, s0) => (s0 * i1 + s1 * i0) / (s0 + s1)

// ── the PIN receiver ────────────────────────────────────────────────────────

/**
 * The default receiver, used across the chapter and the lab: 1550 nm, a PIN
 * photodiode with quantum efficiency 0.8 (responsivity 1.00 A/W), 10 nA of
 * dark current, a transimpedance amplifier with feedback resistor 500 Ω and
 * noise figure 2 (3 dB), at 300 K, receiving 10 Gb/s. Illustrative values of
 * the kind found in textbook examples, not one product's datasheet.
 */
export const PIN_DEFAULT = {
  lambdaNm: 1550,
  eta: 0.8,
  darkA: 10e-9,
  rfOhm: 500,
  noiseFigure: 2,
  tK: 300,
  bitRate: 10e9,
}

/** Receiver noise bandwidth for a bit rate: Δf = B/2. */
export const noiseBandwidth = (bitRate) => bitRate / 2

/** Thermal noise current of the front end, with the amplifier noise figure: σT² = 4kT Fn Δf / R_F. */
export const thermalSigma = ({ tK, rfOhm, noiseFigure }, df) => Math.sqrt((4 * KB * tK * noiseFigure * df) / rfOhm)

/**
 * The noise budget for one OOK bit pattern at average power pAvgW. Returns
 * the currents of a 1 and a 0, every noise term (as rms currents), σ1, σ0,
 * the Q factor and the bit error rate. `gain` and `excess` make the same
 * formulas cover an avalanche photodiode: the signal is multiplied by M and
 * the shot noise by M² F(M); with gain 1 and excess 1 it is a PIN.
 */
export function budget(rx, pAvgW, { gain = 1, excess = 1 } = {}) {
  const R = responsivity(rx.eta, rx.lambdaNm)
  const df = noiseBandwidth(rx.bitRate)
  const i1 = gain * R * 2 * pAvgW
  const i0 = 0
  const shotVar = (iPrimary) => 2 * E * gain * gain * excess * iPrimary * df
  const shot1 = Math.sqrt(shotVar(R * 2 * pAvgW))
  const dark = Math.sqrt(shotVar(rx.darkA))
  const thermal = thermalSigma(rx, df)
  const s1 = Math.sqrt(shot1 ** 2 + dark ** 2 + thermal ** 2)
  const s0 = Math.sqrt(dark ** 2 + thermal ** 2)
  const q = qFactor(i1, i0, s1, s0)
  return { R, df, i1, i0, shot1, dark, thermal, s1, s0, q, ber: berFromQ(q) }
}

/** The largest term in σ1: 'thermal', 'shot' or 'dark'. */
export function dominantNoise(b) {
  const terms = [['thermal', b.thermal], ['shot', b.shot1], ['dark', b.dark]]
  return terms.reduce((m, t) => (t[1] > m[1] ? t : m))[0]
}

/**
 * Receiver sensitivity: the smallest average power, in watts, that reaches
 * the target Q (Q = 6 for BER 10⁻⁹, about 7 for 10⁻¹²). Bisection in dBm.
 */
export function sensitivity(rx, qTarget, opts) {
  let lo = -90
  let hi = 20
  for (let i = 0; i < 200; i += 1) {
    const mid = (lo + hi) / 2
    if (budget(rx, dbmToW(mid), opts).q < qTarget) lo = mid
    else hi = mid
  }
  return dbmToW((lo + hi) / 2)
}

/** Thermal-limited sensitivity in closed form: P̄ = Q σT / R (shot and dark noise ignored). */
export function thermalLimitedSensitivity(rx, qTarget) {
  const R = responsivity(rx.eta, rx.lambdaNm)
  return (qTarget * thermalSigma(rx, noiseBandwidth(rx.bitRate))) / R
}

/** Noise equivalent power of the front end, W/√Hz: thermal current density over responsivity. */
export function frontEndNep(rx) {
  const R = responsivity(rx.eta, rx.lambdaNm)
  return Math.sqrt((4 * KB * rx.tK * rx.noiseFigure) / rx.rfOhm) / R
}

// ── photodiode speed ────────────────────────────────────────────────────────

/** Permittivity of free space, F/m. */
export const EPS0 = 8.8541878128e-12

/**
 * A PIN photodiode's bandwidth from its transit time and its RC time, by
 * Agrawal's estimate Δf = 1/(2π(τtr + τRC)), with τtr = W/vd and
 * τRC = R ε A / W for a depletion layer of width W.
 */
export function pinBandwidth({ widthM, areaM2, epsR = 12.9, vdMs = 1e5, loadOhm = 50 }) {
  const tTr = widthM / vdMs
  const cap = (epsR * EPS0 * areaM2) / widthM
  const tRc = loadOhm * cap
  return { tTr, cap, tRc, f3: 1 / (2 * Math.PI * (tTr + tRc)) }
}

/** The depletion width that balances the two times and so gives the most bandwidth: √(R ε A vd). */
export const bestWidth = ({ areaM2, epsR = 12.9, vdMs = 1e5, loadOhm = 50 }) => Math.sqrt(loadOhm * epsR * EPS0 * areaM2 * vdMs)

// ── avalanche photodiodes ───────────────────────────────────────────────────

/** McIntyre's excess noise factor F(M) = kA M + (1 − kA)(2 − 1/M). */
export const excessNoise = (m, kA) => kA * m + (1 - kA) * (2 - 1 / m)

/** An APD at gain M: the budget with the gain and excess noise applied. */
export const apdBudget = (rx, pAvgW, m, kA) => budget(rx, pAvgW, { gain: m, excess: excessNoise(m, kA) })

/** The gain that maximises Q at a received power, by a fine search over M from 1 to 200. */
export function optimumGain(rx, pAvgW, kA) {
  let best = { m: 1, q: apdBudget(rx, pAvgW, 1, kA).q }
  for (let m = 1; m <= 200; m += 0.1) {
    const q = apdBudget(rx, pAvgW, m, kA).q
    if (q > best.q) best = { m, q }
  }
  return best
}

/**
 * An APD's sensitivity at its best gain: for each trial power the gain is
 * re-optimised, because the best M depends on the power.
 */
export function apdSensitivity(rx, qTarget, kA) {
  let lo = -90
  let hi = 20
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2
    if (optimumGain(rx, dbmToW(mid), kA).q < qTarget) lo = mid
    else hi = mid
  }
  const p = dbmToW((lo + hi) / 2)
  return { p, m: optimumGain(rx, p, kA).m }
}

// ── the quantum limit ───────────────────────────────────────────────────────

/**
 * The quantum limit of OOK with a perfect photon counter. A 0 carries no
 * light and never clicks; a 1 carries Np photons on average and is missed
 * only when it gives zero counts, which has Poisson probability e^(−Np).
 * Half the bits are 1s, so BER = ½ e^(−Np), and the average per bit is Np/2.
 */
export const quantumLimitBer = (photonsInOne) => 0.5 * Math.exp(-photonsInOne)

/** Average photons per bit at the quantum limit for a target BER: ½ ln(1/(2 BER)). */
export const quantumLimitPhotons = (ber) => 0.5 * Math.log(1 / (2 * ber))

/** Average power for a number of photons per bit at a bit rate and wavelength: P̄ = N̄ hν B. */
export const powerForPhotons = (nPerBit, bitRate, lambdaNm) => nPerBit * photonEnergy(lambdaNm) * bitRate

/** Average photons per bit carried by an average power. */
export const photonsPerBit = (pAvgW, bitRate, lambdaNm) => pAvgW / (photonEnergy(lambdaNm) * bitRate)

// ── coherent detection ──────────────────────────────────────────────────────

/**
 * Homodyne detection with a local oscillator of power pLoW. The signal
 * current is 2R√(Ps PLO), its mean square 2R² Ps PLO for a sinusoidal beat;
 * the noise is the LO's shot noise 2eR PLO Δf plus the front end's thermal
 * noise. As PLO grows the thermal term stops mattering and the SNR tends to
 * the shot-noise limit R Ps/(e Δf) = η Ps/(hν Δf).
 */
export function coherentSnr(rx, psW, pLoW) {
  const R = responsivity(rx.eta, rx.lambdaNm)
  const df = noiseBandwidth(rx.bitRate)
  const signal = 2 * R * R * psW * pLoW
  const shot = 2 * E * R * (pLoW + psW) * df
  const thermal = thermalSigma(rx, df) ** 2
  return { snr: signal / (shot + thermal), limit: (R * psW) / (E * df), shot, thermal }
}

/** A power ratio in decibels. */
export const db = (ratio) => 10 * Math.log10(ratio)

// ── forward error correction ────────────────────────────────────────────────

/**
 * Pre-FEC bit error rate thresholds, as usually quoted: a hard-decision code
 * with 7% overhead clears about 3.8 × 10⁻³, a soft-decision code with about
 * 20% overhead about 2 × 10⁻². Quoted from memory of the literature (Agrawal;
 * ITU-T G.975.1); the chapter labels them typical.
 */
export const FEC = {
  hard: { overhead: 0.07, ber: 3.8e-3 },
  soft: { overhead: 0.2, ber: 2e-2 },
}

// ── the eye diagram ─────────────────────────────────────────────────────────

/**
 * A seeded NRZ bit stream through a single-pole receiver of bandwidth
 * fc (in units of the bit rate) with Gaussian noise of rms sigma (in units
 * of the 1 level). `spb` samples per bit. Returns the noiseless filtered
 * waveform, the noisy one, the bits and the decision samples taken at the
 * end of each bit, where a single-pole eye is most open.
 */
export function eyeStream({ bits = 64, spb = 16, fc = 0.7, sigma = 0.05, seed = 1 }) {
  const rng = seededRng(seed)
  const noiseRng = seededRng(seed + 1000)
  const b = Array.from({ length: bits }, () => (rng() < 0.5 ? 0 : 1))
  const dt = 1 / spb
  const alpha = 1 - Math.exp(-2 * Math.PI * fc * dt)
  const clean = []
  let y = 0
  for (let i = 0; i < bits; i += 1) {
    for (let j = 0; j < spb; j += 1) {
      y += alpha * (b[i] - y)
      clean.push(y)
    }
  }
  const noisy = clean.map((v) => v + sigma * gaussian(noiseRng))
  const at = (arr) => b.map((_, i) => arr[i * spb + spb - 1])
  return { bits: b, spb, clean, noisy, cleanSamples: at(clean), noisySamples: at(noisy) }
}

/**
 * The noiseless eye opening at the decision point: the lowest 1 minus the
 * highest 0, over the stream (ISI only). The first bit is skipped because it
 * starts from rest.
 */
export function eyeOpening(stream) {
  let low1 = Infinity
  let high0 = -Infinity
  stream.bits.forEach((bit, i) => {
    if (i === 0) return
    const v = stream.cleanSamples[i]
    if (bit) low1 = Math.min(low1, v)
    else high0 = Math.max(high0, v)
  })
  return { low1, high0, opening: low1 - high0 }
}

/**
 * Measured and predicted bit error rates for a long stream at a threshold of
 * one half. Measured: count the noisy decisions that are wrong. Predicted:
 * for Gaussian noise the chance each bit is wrong is ½ erfc(|v − ½|/(σ√2))
 * where v is its noiseless sample, so ISI is included exactly; the mean over
 * bits is the expected BER.
 */
export function eyeBer({ bits = 20000, fc = 0.7, sigma = 0.15, seed = 1 }) {
  const s = eyeStream({ bits, spb: 8, fc, sigma, seed })
  let errors = 0
  let expected = 0
  for (let i = 1; i < bits; i += 1) {
    const decided = s.noisySamples[i] > 0.5 ? 1 : 0
    if (decided !== s.bits[i]) errors += 1
    const v = s.cleanSamples[i]
    const wrongSide = s.bits[i] ? v < 0.5 : v > 0.5
    const p = 0.5 * erfc(Math.abs(v - 0.5) / (sigma * Math.SQRT2))
    expected += wrongSide ? 1 - p : p
  }
  const n = bits - 1
  return { errors, measured: errors / n, predicted: expected / n, n }
}
